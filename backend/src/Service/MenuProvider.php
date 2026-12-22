<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\MenuCategoryDto;
use App\Dto\MenuDto;
use App\Dto\MenuIngredientDto;
use App\Dto\MenuProductDto;
use App\Entity\Category;
use App\Entity\Ingredient;
use App\Entity\Product;
use App\Enum\Allergen;
use App\Enum\CrimeLevel;
use App\Enum\Diet;
use App\Enum\ProductType;
use App\Repository\CategoryRepository;
use App\Repository\ProductRepository;

/**
 * Assembles the public menu with server side prices.
 */
final readonly class MenuProvider
{
    public function __construct(
        private CategoryRepository $categories,
        private ProductRepository $products,
        private PriceCalculator $calculator,
        private CrimeScoreCalculator $crimeCalculator,
    ) {
    }

    public function getMenu(): MenuDto
    {
        $categories = $this->categories->findAllWithIngredients();
        $products = $this->products->findActive();

        $doeners = [];
        $drinks = [];
        foreach ($products as $product) {
            if (ProductType::DRINK === $product->getType()) {
                $drinks[] = $this->mapDrink($product);
            } else {
                $doeners[] = $this->mapPreset($categories, $product);
            }
        }

        usort($doeners, static fn (MenuProductDto $a, MenuProductDto $b): int => $b->bestseller <=> $a->bestseller);

        return new MenuDto(
            array_map($this->mapCategory(...), $categories),
            $doeners,
            $drinks,
        );
    }

    private function mapCategory(Category $category): MenuCategoryDto
    {
        $ingredients = [];
        foreach ($category->getIngredients() as $ingredient) {
            if ($ingredient->isActive()) {
                $ingredients[] = $this->mapIngredient($ingredient);
            }
        }

        return new MenuCategoryDto(
            (int) $category->getId(),
            $category->getCode(),
            $category->getName(),
            $category->getType()->value,
            $category->getSelection()->value,
            $category->isRequired(),
            $category->getSortOrder(),
            $category->getEmptyCrimePoints(),
            $ingredients,
        );
    }

    private function mapIngredient(Ingredient $ingredient): MenuIngredientDto
    {
        return new MenuIngredientDto(
            (int) $ingredient->getId(),
            $ingredient->getCode(),
            $ingredient->getName(),
            $ingredient->getPriceCents(),
            $ingredient->isSoldOut(),
            array_map(static fn (Allergen $a): string => $a->value, $ingredient->getAllergens()),
            $ingredient->getImagePath(),
            $ingredient->getDiet()->value,
            $ingredient->isClassic(),
            $ingredient->getCrimePoints(),
        );
    }

    /**
     * @param list<Category> $categories
     */
    private function mapPreset(array $categories, Product $product): MenuProductDto
    {
        $ids = [];
        $diets = [];
        $allergens = [];
        $available = $product->isAvailable();
        foreach ($product->getDefaultIngredients() as $ingredient) {
            $ids[] = (int) $ingredient->getId();
            $diets[] = $ingredient->getDiet();
            $available = $available && $ingredient->isAvailable();
            foreach ($ingredient->getAllergens() as $allergen) {
                $allergens[$allergen->value] = $allergen->value;
            }
        }

        $crimeScore = $this->crimeCalculator->calculate($categories, $ids);

        return new MenuProductDto(
            (int) $product->getId(),
            $product->getCode(),
            $product->getName(),
            $product->getType()->value,
            $this->calculator->calculatePreset($categories, $product),
            $product->isBestseller(),
            !$available,
            array_values($allergens),
            $product->getImagePath(),
            $ids,
            Diet::combine($diets)->value,
            $crimeScore,
            CrimeLevel::fromScore($crimeScore)->value,
        );
    }

    private function mapDrink(Product $product): MenuProductDto
    {
        return new MenuProductDto(
            (int) $product->getId(),
            $product->getCode(),
            $product->getName(),
            $product->getType()->value,
            $product->getBasePriceCents(),
            $product->isBestseller(),
            $product->isSoldOut(),
            array_map(static fn (Allergen $a): string => $a->value, $product->getAllergens()),
            $product->getImagePath(),
            [],
            $product->getDiet()->value,
            0,
            CrimeLevel::INNOCENT->value,
        );
    }
}
