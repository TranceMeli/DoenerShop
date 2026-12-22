<?php

declare(strict_types=1);

namespace App\Enum;

enum OrderStatus: string
{
    case NEW = 'NEW';
    case IN_PROGRESS = 'IN_PROGRESS';
    case READY = 'READY';
    case HANDED_OUT = 'HANDED_OUT';
    case CANCELLED = 'CANCELLED';
}
