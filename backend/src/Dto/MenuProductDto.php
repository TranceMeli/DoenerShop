<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class MenuProductDto
{
    /**
     * @param list<string> $allergens
     * @param list<int>    $defaultIngredientIds
     */
    public function __construct(
        public int $id,
        public string $code,
        public string $name,
        public string $type,
        public int $priceCents,
        public bool $bestseller,
        public bool $soldOut,
        public array $allergens,
        public ?string $imagePath,
        public array $defaultIngredientIds,
        public string $diet,
        public int $crimeScore,
        public string $crimeLevel,
    ) {
    }
}
