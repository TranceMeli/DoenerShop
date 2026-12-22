<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class MenuDto
{
    /**
     * @param list<MenuCategoryDto> $categories
     * @param list<MenuProductDto>  $products   preset doener products, bestsellers first
     * @param list<MenuProductDto>  $drinks
     */
    public function __construct(
        public array $categories,
        public array $products,
        public array $drinks,
    ) {
    }
}
