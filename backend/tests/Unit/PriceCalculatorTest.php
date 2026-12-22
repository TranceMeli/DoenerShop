<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Entity\Product;
use App\Enum\CategoryType;
use App\Enum\ProductType;
use App\Enum\SelectionMode;
use App\Exception\InvalidConfigurationException;
use App\Service\PriceCalculator;
use App\Tests\Support\EntityFactory;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class PriceCalculatorTest extends TestCase
{
    private PriceCalculator $calculator;

    /** @var list<Category> */
    private array $categories;

    /** @var array<string, Ingredient> */
    private array $ing;

    protected function setUp(): void
    {
        $this->calculator = new PriceCalculator();

        $bread = EntityFactory::category('bread', CategoryType::BREAD, SelectionMode::SINGLE, true);
        $meat = EntityFactory::category('meat', CategoryType::MEAT, SelectionMode::SINGLE, true);
        $veg = EntityFactory::category('vegetable', CategoryType::VEGETABLE, SelectionMode::MULTI, false);
        $sauce = EntityFactory::category('sauce', CategoryType::SAUCE, SelectionMode::MULTI, false);
        $extra = EntityFactory::category('extra', CategoryType::EXTRA, SelectionMode::MULTI, false);
        $this->categories = [$bread, $meat, $veg, $sauce, $extra];

        $this->ing = [
            'tasche' => EntityFactory::ingredient($bread, 'tasche', 650),
            'dueruem' => EntityFactory::ingredient($bread, 'dueruem', 700),
            'lahmacun' => EntityFactory::ingredient($bread, 'lahmacun', 750),
            'teller' => EntityFactory::ingredient($bread, 'teller', 900),
            'kalb' => EntityFactory::ingredient($meat, 'kalb', 150),
            'haehnchen' => EntityFactory::ingredient($meat, 'haehnchen', 150),
            'falafel' => EntityFactory::ingredient($meat, 'falafel', 100),
            'salat' => EntityFactory::ingredient($veg, 'salat', 0),
            'tomaten' => EntityFactory::ingredient($veg, 'tomaten', 0),
            'knoblauch' => EntityFactory::ingredient($sauce, 'knoblauch', 0),
            'oliven' => EntityFactory::ingredient($extra, 'oliven', 50),
        ];
    }

    /**
     * @param list<string> $names
     *
     * @return list<int>
     */
    private function ids(array $names): array
    {
        return array_map(fn (string $n): int => (int) $this->ing[$n]->getId(), $names);
    }

    /**
     * @return iterable<string, array{list<string>, int}>
     */
    public static function examplePrices(): iterable
    {
        yield 'Doener Klassik' => [['tasche', 'kalb', 'salat', 'knoblauch'], 800];
        yield 'Dueruem Haehnchen' => [['dueruem', 'haehnchen', 'salat', 'knoblauch'], 850];
        yield 'Falafel vegetarisch' => [['tasche', 'falafel', 'salat', 'tomaten'], 750];
        yield 'Doener Teller' => [['teller', 'kalb', 'salat', 'knoblauch'], 1050];
        yield 'Klassik with olives' => [['tasche', 'kalb', 'oliven'], 850];
        yield 'Lahmacun without vegetables' => [['lahmacun', 'kalb'], 900];
    }

    /**
     * @param list<string> $names
     */
    #[DataProvider('examplePrices')]
    public function testExamplePrices(array $names, int $expectedCents): void
    {
        self::assertSame($expectedCents, $this->calculator->calculateDoener($this->categories, $this->ids($names)));
    }

    public function testDoenerWithDrinkAddsUp(): void
    {
        $ayran = new Product('ayran', 'Ayran', ProductType::DRINK, 180);
        $doener = $this->calculator->calculateDoener($this->categories, $this->ids(['tasche', 'kalb', 'salat']));

        self::assertSame(980, $doener + $this->calculator->calculateDrink($ayran));
    }

    public function testDuplicateIdsCountOnce(): void
    {
        $ids = $this->ids(['tasche', 'kalb', 'oliven', 'oliven']);

        self::assertSame(850, $this->calculator->calculateDoener($this->categories, $ids));
    }

    public function testPresetPriceUsesDefaultIngredients(): void
    {
        $product = new Product('klassik', 'Doener Klassik', ProductType::DOENER);
        EntityFactory::assignId($product);
        foreach (['tasche', 'kalb', 'salat', 'knoblauch'] as $name) {
            $product->addDefaultIngredient($this->ing[$name]);
        }

        self::assertSame(800, $this->calculator->calculatePreset($this->categories, $product));
    }

    public function testPresetWithSoldOutIngredientStillHasAPrice(): void
    {
        $product = new Product('klassik', 'Doener Klassik', ProductType::DOENER);
        foreach (['tasche', 'kalb'] as $name) {
            $product->addDefaultIngredient($this->ing[$name]);
        }
        $this->ing['kalb']->setSoldOut(true);

        self::assertSame(800, $this->calculator->calculatePreset($this->categories, $product));
    }

    public function testMissingRequiredCategoryIsRejected(): void
    {
        $this->assertViolations(['tasche', 'salat'], ['category_required']);
    }

    public function testEmptyConfigurationReportsAllRequiredCategories(): void
    {
        $this->assertViolations([], ['category_required', 'category_required']);
    }

    public function testSingleSelectionRejectsTwoChoices(): void
    {
        $this->assertViolations(['tasche', 'dueruem', 'kalb'], ['single_selection_only']);
    }

    public function testMultiSelectionAllowsSeveralChoices(): void
    {
        self::assertSame(
            650 + 150,
            $this->calculator->calculateDoener($this->categories, $this->ids(['tasche', 'kalb', 'salat', 'tomaten'])),
        );
    }

    public function testSoldOutIngredientIsRejected(): void
    {
        $this->ing['kalb']->setSoldOut(true);

        $this->assertViolations(['tasche', 'kalb'], ['ingredient_sold_out']);
    }

    public function testInactiveIngredientIsRejected(): void
    {
        $this->ing['oliven']->setActive(false);

        $this->assertViolations(['tasche', 'kalb', 'oliven'], ['ingredient_inactive']);
    }

    public function testUnknownIngredientIsRejected(): void
    {
        try {
            $this->calculator->calculateDoener($this->categories, [...$this->ids(['tasche', 'kalb']), 99999]);
            self::fail('Expected an InvalidConfigurationException.');
        } catch (InvalidConfigurationException $e) {
            self::assertSame([['code' => 'unknown_ingredient', 'ingredientId' => 99999]], $e->getViolations());
        }
    }

    public function testSoldOutDrinkIsRejected(): void
    {
        $drink = new Product('cola', 'Cola', ProductType::DRINK, 250);
        $drink->setSoldOut(true);

        $this->expectException(InvalidConfigurationException::class);
        $this->calculator->calculateDrink($drink);
    }

    public function testDoenerProductIsNotADrink(): void
    {
        $this->expectException(InvalidConfigurationException::class);
        $this->calculator->calculateDrink(new Product('klassik', 'Klassik', ProductType::DOENER));
    }

    /**
     * @param list<string> $names
     * @param list<string> $expectedCodes
     */
    private function assertViolations(array $names, array $expectedCodes): void
    {
        try {
            $this->calculator->calculateDoener($this->categories, $this->ids($names));
            self::fail('Expected an InvalidConfigurationException.');
        } catch (InvalidConfigurationException $e) {
            self::assertSame($expectedCodes, array_column($e->getViolations(), 'code'));
        }
    }
}
