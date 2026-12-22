<?php

declare(strict_types=1);

namespace App\Enum;

enum SelectionMode: string
{
    case SINGLE = 'single';
    case MULTI = 'multi';
}
