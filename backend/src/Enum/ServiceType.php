<?php

declare(strict_types=1);

namespace App\Enum;

enum ServiceType: string
{
    case DINE_IN = 'DINE_IN';
    case TAKEAWAY = 'TAKEAWAY';
}
