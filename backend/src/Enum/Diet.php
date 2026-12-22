<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Dietary class of an ingredient or product. The order matters: MEAT is the most restrictive class for a
 * guest, VEGAN the least restrictive one for the kitchen.
 */
enum Diet: string
{
    case MEAT = 'MEAT';
    case VEGETARIAN = 'VEGETARIAN';
    case VEGAN = 'VEGAN';

    /**
     * The combined class of several parts. A meal is only as vegan as its least vegan part.
     *
     * @param iterable<self> $diets
     */
    public static function combine(iterable $diets): self
    {
        $result = self::VEGAN;
        foreach ($diets as $diet) {
            if (self::MEAT === $diet) {
                return self::MEAT;
            }
            if (self::VEGETARIAN === $diet) {
                $result = self::VEGETARIAN;
            }
        }

        return $result;
    }
}
