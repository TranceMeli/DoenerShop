<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Entity\Product;
use App\Enum\CategoryType;
use App\Enum\ProductType;
use App\Enum\SelectionMode;
use App\Exception\InvalidConfigurationException;

/**
 * Pure price calculation without side effects. All amounts are integer cents.
 *
 * A doener costs the sum of its ingredient prices: bread base price, meat surcharge and extras.
 * Vegetables and sauces carry a price of zero and are therefore included.
 */
final class PriceCalculator
{
    /**
     * @param iterable<Category> $categories         the configurable categories with their ingredients
     * @param list<int>          $ingredientIds      the chosen ingredient ids
     * @param bool               $ignoreAvailability skip the sold out and inactive checks, used to show prices of presets
     *
     * @throws InvalidConfigurationException
     */
    public function calculateDoener(iterable $categories, array $ingredientIds, bool $ignoreAvailability = false): int
    {
        $chosen = array_flip(array_unique($ingredientIds));
        $violations = [];
        $total = 0;
        $known = [];

        foreach ($categories as $category) {
            if (CategoryType::DRINK === $category->getType()) {
                continue;
            }

            $selected = [];
            foreach ($category->getIngredients() as $ingredient) {
                $id = $ingredient->getId();
                if (null === $id) {
                    continue;
                }
                $known[$id] = true;
                if (isset($chosen[$id])) {
                    $selected[] = $ingredient;
                }
            }

            $violations = [...$violations, ...$this->checkCategory($category, $selected, $ignoreAvailability)];
            foreach ($selected as $ingredient) {
                $total += $ingredient->getPriceCents();
            }
        }

        foreach (array_keys($chosen) as $id) {
            if (!isset($known[$id])) {
                $violations[] = ['code' => 'unknown_ingredient', 'ingredientId' => $id];
            }
        }

        if ([] !== $violations) {
            throw new InvalidConfigurationException($violations);
        }

        return $total;
    }

    /**
     * @throws InvalidConfigurationException
     */
    public function calculateDrink(Product $drink): int
    {
        if (ProductType::DRINK !== $drink->getType()) {
            throw new InvalidConfigurationException([['code' => 'not_a_drink']]);
        }
        if (!$drink->isAvailable()) {
            throw new InvalidConfigurationException([['code' => 'product_unavailable']]);
        }

        return $drink->getBasePriceCents();
    }

    /**
     * Price of a preset doener product, based on its default ingredients.
     * Availability is ignored, so a sold out preset still shows its price.
     *
     * @param iterable<Category> $categories
     *
     * @throws InvalidConfigurationException
     */
    public function calculatePreset(iterable $categories, Product $product): int
    {
        if (ProductType::DOENER !== $product->getType()) {
            throw new InvalidConfigurationException([['code' => 'not_a_doener']]);
        }

        $ids = [];
        foreach ($product->getDefaultIngredients() as $ingredient) {
            if (null !== $ingredient->getId()) {
                $ids[] = $ingredient->getId();
            }
        }

        return $this->calculateDoener($categories, $ids, true);
    }

    /**
     * @param list<Ingredient> $selected
     *
     * @return list<array{code: string, category?: string, ingredientId?: int}>
     */
    private function checkCategory(Category $category, array $selected, bool $ignoreAvailability): array
    {
        $violations = [];
        $code = $category->getCode();

        if ($category->isRequired() && [] === $selected) {
            $violations[] = ['code' => 'category_required', 'category' => $code];
        }
        if (SelectionMode::SINGLE === $category->getSelection() && count($selected) > 1) {
            $violations[] = ['code' => 'single_selection_only', 'category' => $code];
        }
        foreach ($ignoreAvailability ? [] : $selected as $ingredient) {
            if (!$ingredient->isActive()) {
                $violations[] = ['code' => 'ingredient_inactive', 'category' => $code, 'ingredientId' => (int) $ingredient->getId()];
            } elseif ($ingredient->isSoldOut()) {
                $violations[] = ['code' => 'ingredient_sold_out', 'category' => $code, 'ingredientId' => (int) $ingredient->getId()];
            }
        }

        return $violations;
    }
}
