<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Enum\CategoryType;
use App\Enum\CrimeLevel;
use App\Enum\Diet;
use App\Enum\SelectionMode;
use App\Service\CrimeScoreCalculator;
use App\Tests\Support\EntityFactory;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class CrimeScoreCalculatorTest extends TestCase
{
    private CrimeScoreCalculator $calculator;

    /** @var list<Category> */
    private array $categories;

    /** @var array<string, Ingredient> */
    private array $ing;

    protected function setUp(): void
    {
        $this->calculator = new CrimeScoreCalculator();

        $bread = EntityFactory::category('bread', CategoryType::BREAD, SelectionMode::SINGLE, true);
        $meat = EntityFactory::category('meat', CategoryType::MEAT, SelectionMode::SINGLE, false);
        $meat->setEmptyCrimePoints(8);
        $veg = EntityFactory::category('vegetable', CategoryType::VEGETABLE, SelectionMode::MULTI, false);
        $sauce = EntityFactory::category('sauce', CategoryType::SAUCE, SelectionMode::MULTI, false);
        $sauce->setEmptyCrimePoints(3);
        $extra = EntityFactory::category('extra', CategoryType::EXTRA, SelectionMode::MULTI, false);
        $this->categories = [$bread, $meat, $veg, $sauce, $extra];

        $this->ing = [
            'tasche' => EntityFactory::ingredient($bread, 'tasche', 650),
            'kalb' => EntityFactory::ingredient($meat, 'kalb', 150),
            'jackfruit' => EntityFactory::ingredient($meat, 'jackfruit', 100),
            'salat' => EntityFactory::ingredient($veg, 'salat', 0),
            'tomaten' => EntityFactory::ingredient($veg, 'tomaten', 0),
            'rotkohl' => EntityFactory::ingredient($veg, 'rotkohl', 0),
            'knoblauch' => EntityFactory::ingredient($sauce, 'knoblauch', 0),
            'ketchup' => EntityFactory::ingredient($sauce, 'ketchup', 0),
            'nutella' => EntityFactory::ingredient($extra, 'nutella', 80),
        ];
        foreach (['salat', 'tomaten'] as $classic) {
            $this->ing[$classic]->setClassic(true);
            $this->ing[$classic]->setCrimePoints(2);
        }
        $this->ing['ketchup']->setCrimePoints(3);
        $this->ing['nutella']->setCrimePoints(6);
        $this->ing['jackfruit']->setDiet(Diet::VEGAN);
    }

    /**
     * @param list<string> $names
     */
    private function score(array $names): int
    {
        $ids = array_map(fn (string $n): int => (int) $this->ing[$n]->getId(), $names);

        return $this->calculator->calculate($this->categories, $ids);
    }

    /**
     * @return iterable<string, array{list<string>, int}>
     */
    public static function scenarios(): iterable
    {
        yield 'classic doener is innocent' => [['tasche', 'kalb', 'salat', 'tomaten', 'knoblauch'], 0];
        yield 'red cabbage is neutral' => [['tasche', 'kalb', 'salat', 'tomaten', 'rotkohl', 'knoblauch'], 0];
        yield 'omit one classic ingredient' => [['tasche', 'kalb', 'salat', 'knoblauch'], 2];
        yield 'omit all vegetables' => [['tasche', 'kalb', 'knoblauch'], 4];
        yield 'omit sauce' => [['tasche', 'kalb', 'salat', 'tomaten'], 3];
        yield 'add ketchup' => [['tasche', 'kalb', 'salat', 'tomaten', 'knoblauch', 'ketchup'], 3];
        yield 'add nutella' => [['tasche', 'kalb', 'salat', 'tomaten', 'knoblauch', 'nutella'], 6];
        yield 'meat alternative costs no points' => [['tasche', 'jackfruit', 'salat', 'tomaten', 'knoblauch'], 0];
        yield 'omit meat' => [['tasche', 'salat', 'tomaten', 'knoblauch'], 8];
        yield 'plain bread only' => [['tasche'], 8 + 4 + 3];
        yield 'worst case' => [['tasche', 'ketchup', 'nutella'], 8 + 4 + 3 + 6];
    }

    /**
     * @param list<string> $names
     */
    #[DataProvider('scenarios')]
    public function testScore(array $names, int $expected): void
    {
        self::assertSame($expected, $this->score($names));
    }

    public function testOffensesExplainTheScore(): void
    {
        $ids = array_map(fn (string $n): int => (int) $this->ing[$n]->getId(), ['tasche', 'salat', 'ketchup', 'nutella']);

        $offenses = $this->calculator->offenses($this->categories, $ids);

        self::assertSame(
            [
                ['type' => 'empty', 'name' => 'meat', 'points' => 8],
                ['type' => 'omitted', 'name' => $this->ing['tomaten']->getName(), 'points' => 2],
                ['type' => 'added', 'name' => $this->ing['ketchup']->getName(), 'points' => 3],
                ['type' => 'added', 'name' => $this->ing['nutella']->getName(), 'points' => 6],
            ],
            $offenses,
        );
        self::assertSame($this->calculator->calculate($this->categories, $ids), array_sum(array_column($offenses, 'points')));
    }

    public function testClassicDoenerHasNoOffenses(): void
    {
        $ids = array_map(fn (string $n): int => (int) $this->ing[$n]->getId(), ['tasche', 'kalb', 'salat', 'tomaten', 'knoblauch']);

        self::assertSame([], $this->calculator->offenses($this->categories, $ids));
    }

    /**
     * @return iterable<int, array{int, CrimeLevel}>
     */
    public static function levels(): iterable
    {
        yield [0, CrimeLevel::INNOCENT];
        yield [1, CrimeLevel::SUSPICIOUS];
        yield [3, CrimeLevel::SUSPICIOUS];
        yield [4, CrimeLevel::PETTY_CRIMINAL];
        yield [7, CrimeLevel::PETTY_CRIMINAL];
        yield [8, CrimeLevel::FELON];
        yield [12, CrimeLevel::FELON];
        yield [13, CrimeLevel::GODFATHER];
        yield [99, CrimeLevel::GODFATHER];
    }

    #[DataProvider('levels')]
    public function testLevelThresholds(int $score, CrimeLevel $expected): void
    {
        self::assertSame($expected, CrimeLevel::fromScore($score));
    }
}
