<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class MenuCategoryDto
{
    /**
     * @param list<MenuIngredientDto> $ingredients
     */
    public function __construct(
        public int $id,
        public string $code,
        public string $name,
        public string $type,
        public string $selection,
        public bool $required,
        public int $sortOrder,
        public int $emptyCrimePoints,
        public array $ingredients,
    ) {
    }
}
