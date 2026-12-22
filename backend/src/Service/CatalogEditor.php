<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Entity\Product;
use App\Enum\Allergen;
use App\Enum\Diet;
use App\Enum\ProductType;
use App\Exception\CatalogConflictException;
use App\Exception\InvalidConfigurationException;
use App\Repository\IngredientRepository;
use App\Repository\ProductRepository;

/**
 * Validates and applies admin changes to the catalog. A patch is applied completely or not at all.
 */
final class CatalogEditor
{
    private const MAX_PRICE_CENTS = 100_000;
    private const MAX_CRIME_POINTS = 50;

    public function __construct(
        private IngredientRepository $ingredients,
        private ProductRepository $products,
    ) {
    }

    /**
     * Creates a new ingredient at the end of its category. Name, price and diet are required, the diet is never guessed.
     *
     * @param array<mixed> $data
     *
     * @throws InvalidConfigurationException
     */
    public function createIngredient(Category $category, array $data): Ingredient
    {
        $violations = [];
        $values = $this->validate($data, [
            'name' => 'name',
            'priceCents' => 'price',
            'crimePoints' => 'points',
            'classic' => 'bool',
            'diet' => 'diet',
            'allergens' => 'allergens',
        ], $violations);
        foreach (['name', 'priceCents', 'diet'] as $required) {
            if (!isset($values[$required]) && !isset($data[$required])) {
                $violations[] = ['code' => 'missing_field', 'field' => $required];
            }
        }
        $this->failOn($violations);

        $name = (string) $values['name'];
        $diet = $values['diet'];

        return new Ingredient(
            $this->uniqueCode($name),
            $name,
            $category,
            (int) $values['priceCents'],
            $this->allergenList($values['allergens'] ?? []),
            $this->ingredients->nextSortOrder($category),
            $diet instanceof Diet ? $diet : Diet::MEAT,
            (bool) ($values['classic'] ?? false),
            (int) ($values['crimePoints'] ?? 0),
        );
    }

    /**
     * Checks that an ingredient may be deleted. Past orders keep their own snapshot, so only live menu data matters.
     *
     * @throws CatalogConflictException
     */
    public function assertDeletable(Ingredient $ingredient): void
    {
        if ($this->products->usesIngredient($ingredient)) {
            throw new CatalogConflictException('used_by_preset');
        }
        $category = $ingredient->getCategory();
        if ($category->isRequired() && 1 === $category->getIngredients()->count()) {
            throw new CatalogConflictException('last_in_required_category');
        }
    }

    /**
     * @param array<mixed> $data
     *
     * @throws InvalidConfigurationException
     */
    public function updateIngredient(Ingredient $ingredient, array $data): void
    {
        $violations = [];
        $values = $this->validate($data, [
            'name' => 'name',
            'priceCents' => 'price',
            'crimePoints' => 'points',
            'active' => 'bool',
            'soldOut' => 'bool',
            'classic' => 'bool',
            'diet' => 'diet',
            'allergens' => 'allergens',
        ], $violations);
        $this->failOn($violations);

        foreach ($values as $field => $value) {
            match ($field) {
                'name' => $ingredient->setName((string) $value),
                'priceCents' => $ingredient->setPriceCents((int) $value),
                'crimePoints' => $ingredient->setCrimePoints((int) $value),
                'active' => $ingredient->setActive((bool) $value),
                'soldOut' => $ingredient->setSoldOut((bool) $value),
                'classic' => $ingredient->setClassic((bool) $value),
                'diet' => $ingredient->setDiet($value instanceof Diet ? $value : Diet::MEAT),
                'allergens' => $ingredient->setAllergens($this->allergenList($value)),
                default => null,
            };
        }
    }

    /**
     * @param array<mixed> $data
     *
     * @throws InvalidConfigurationException
     */
    public function updateProduct(Product $product, array $data): void
    {
        $violations = [];
        $values = $this->validate($data, [
            'name' => 'name',
            'basePriceCents' => 'price',
            'active' => 'bool',
            'soldOut' => 'bool',
            'bestseller' => 'bool',
        ], $violations);
        // The price of a doener is the sum of its ingredients, only drinks have a price of their own
        if (isset($values['basePriceCents']) && ProductType::DRINK !== $product->getType()) {
            $violations[] = ['code' => 'price_not_editable', 'field' => 'basePriceCents'];
        }
        $this->failOn($violations);

        foreach ($values as $field => $value) {
            match ($field) {
                'name' => $product->setName((string) $value),
                'basePriceCents' => $product->setBasePriceCents((int) $value),
                'active' => $product->setActive((bool) $value),
                'soldOut' => $product->setSoldOut((bool) $value),
                'bestseller' => $product->setBestseller((bool) $value),
                default => null,
            };
        }
    }

    /**
     * @param array<mixed> $data
     *
     * @throws InvalidConfigurationException
     */
    public function updateCategory(Category $category, array $data): void
    {
        $violations = [];
        $values = $this->validate($data, [
            'name' => 'name',
            'emptyCrimePoints' => 'points',
        ], $violations);
        $this->failOn($violations);

        foreach ($values as $field => $value) {
            match ($field) {
                'name' => $category->setName((string) $value),
                'emptyCrimePoints' => $category->setEmptyCrimePoints((int) $value),
                default => null,
            };
        }
    }

    /**
     * @param array<mixed>                                                                     $data
     * @param array<string, string>                                                            $rules      field name to rule
     * @param list<array{code: string, category?: string, ingredientId?: int, field?: string}> $violations
     *
     * @return array<string, mixed>
     */
    private function validate(array $data, array $rules, array &$violations): array
    {
        $values = [];
        if ([] === $data) {
            $violations[] = ['code' => 'empty_patch'];
        }

        foreach ($data as $field => $value) {
            $rule = \is_string($field) ? ($rules[$field] ?? null) : null;
            if (null === $rule) {
                $violations[] = ['code' => 'unknown_field', 'field' => (string) $field];
                continue;
            }

            $parsed = $this->parse($rule, $value);
            if (null === $parsed) {
                $violations[] = ['code' => 'invalid_value', 'field' => (string) $field];
                continue;
            }
            $values[(string) $field] = $parsed['value'];
        }

        return $values;
    }

    /**
     * @return array{value: mixed}|null null when the value is invalid
     */
    private function parse(string $rule, mixed $value): ?array
    {
        switch ($rule) {
            case 'name':
                $name = \is_string($value) ? trim($value) : '';

                return '' !== $name && mb_strlen($name) <= 100 ? ['value' => $name] : null;
            case 'price':
                return \is_int($value) && $value >= 0 && $value <= self::MAX_PRICE_CENTS ? ['value' => $value] : null;
            case 'points':
                return \is_int($value) && $value >= 0 && $value <= self::MAX_CRIME_POINTS ? ['value' => $value] : null;
            case 'bool':
                return \is_bool($value) ? ['value' => $value] : null;
            case 'diet':
                $diet = \is_string($value) ? Diet::tryFrom($value) : null;

                return null === $diet ? null : ['value' => $diet];
            case 'allergens':
                if (!\is_array($value)) {
                    return null;
                }
                $list = [];
                foreach ($value as $item) {
                    $allergen = \is_string($item) ? Allergen::tryFrom($item) : null;
                    if (null === $allergen) {
                        return null;
                    }
                    $list[$allergen->value] = $allergen;
                }

                return ['value' => array_values($list)];
        }

        return null;
    }

    private function uniqueCode(string $name): string
    {
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower(strtr($name, ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'Ä' => 'ae', 'Ö' => 'oe', 'Ü' => 'ue', 'ß' => 'ss']))), '-');
        $slug = '' === $slug ? 'item' : substr($slug, 0, 40);
        $code = $slug;
        for ($n = 2; $this->ingredients->codeExists($code); ++$n) {
            $code = $slug.'-'.$n;
        }

        return $code;
    }

    /**
     * @return list<Allergen>
     */
    private function allergenList(mixed $value): array
    {
        $list = [];
        if (\is_array($value)) {
            foreach ($value as $item) {
                if ($item instanceof Allergen) {
                    $list[] = $item;
                }
            }
        }

        return $list;
    }

    /**
     * @param list<array{code: string, category?: string, ingredientId?: int, field?: string}> $violations
     *
     * @throws InvalidConfigurationException
     */
    private function failOn(array $violations): void
    {
        if ([] !== $violations) {
            throw new InvalidConfigurationException($violations);
        }
    }
}
