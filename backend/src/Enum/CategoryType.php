<?php

declare(strict_types=1);

namespace App\Enum;

enum CategoryType: string
{
    case BREAD = 'bread';
    case MEAT = 'meat';
    case VEGETABLE = 'vegetable';
    case SAUCE = 'sauce';
    case EXTRA = 'extra';
    case DRINK = 'drink';
}
