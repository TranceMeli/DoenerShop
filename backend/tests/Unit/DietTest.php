<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Enum\Diet;
use PHPUnit\Framework\TestCase;

final class DietTest extends TestCase
{
    public function testAllVeganIsVegan(): void
    {
        self::assertSame(Diet::VEGAN, Diet::combine([Diet::VEGAN, Diet::VEGAN]));
    }

    public function testOneVegetarianPartMakesItVegetarian(): void
    {
        self::assertSame(Diet::VEGETARIAN, Diet::combine([Diet::VEGAN, Diet::VEGETARIAN]));
    }

    public function testOneMeatPartMakesItMeat(): void
    {
        self::assertSame(Diet::MEAT, Diet::combine([Diet::VEGETARIAN, Diet::MEAT, Diet::VEGAN]));
    }

    public function testNoPartsIsVegan(): void
    {
        self::assertSame(Diet::VEGAN, Diet::combine([]));
    }
}
