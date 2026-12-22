<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Enum\CategoryType;
use App\Enum\SelectionMode;

/**
 * Builds in-memory entities with fixed ids for unit tests.
 */
final class EntityFactory
{
    private static int $nextId = 1;

    public static function category(
        string $code,
        CategoryType $type,
        SelectionMode $selection,
        bool $required,
    ): Category {
        $category = new Category($code, $code, $type, $selection, $required, 0);
        self::assignId($category);

        return $category;
    }

    public static function ingredient(Category $category, string $code, int $priceCents): Ingredient
    {
        $ingredient = new Ingredient($code, $code, $category, $priceCents);
        self::assignId($ingredient);

        return $ingredient;
    }

    public static function assignId(object $entity): void
    {
        (new \ReflectionProperty($entity, 'id'))->setValue($entity, self::$nextId++);
    }
}
