<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class PlaceOrderItem
{
    /**
     * @param list<int> $ingredientIds chosen ingredients of a doener, empty for a drink
     */
    public function __construct(
        public string $type,
        public ?int $productId,
        public array $ingredientIds,
    ) {
    }
}
