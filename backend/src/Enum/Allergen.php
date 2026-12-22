<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * The 14 main allergens listed in EU regulation 1169/2011.
 */
enum Allergen: string
{
    case GLUTEN = 'GLUTEN';
    case CRUSTACEANS = 'CRUSTACEANS';
    case EGGS = 'EGGS';
    case FISH = 'FISH';
    case PEANUTS = 'PEANUTS';
    case SOY = 'SOY';
    case MILK = 'MILK';
    case NUTS = 'NUTS';
    case CELERY = 'CELERY';
    case MUSTARD = 'MUSTARD';
    case SESAME = 'SESAME';
    case SULPHITES = 'SULPHITES';
    case LUPIN = 'LUPIN';
    case MOLLUSCS = 'MOLLUSCS';
}
