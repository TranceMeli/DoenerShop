<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class MenuIngredientDto
{
    /**
     * @param list<string> $allergens
     */
    public function __construct(
        public int $id,
        public string $code,
        public string $name,
        public int $priceCents,
        public bool $soldOut,
        public array $allergens,
        public ?string $imagePath,
        public string $diet,
        public bool $classic,
        public int $crimePoints,
    ) {
    }
}
