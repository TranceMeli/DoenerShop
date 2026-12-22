<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Levels of the DoenerCrime score. The frontend translates the case names.
 */
enum CrimeLevel: string
{
    case INNOCENT = 'INNOCENT';
    case SUSPICIOUS = 'SUSPICIOUS';
    case PETTY_CRIMINAL = 'PETTY_CRIMINAL';
    case FELON = 'FELON';
    case GODFATHER = 'GODFATHER';

    public static function fromScore(int $score): self
    {
        return match (true) {
            $score <= 0 => self::INNOCENT,
            $score <= 3 => self::SUSPICIOUS,
            $score <= 7 => self::PETTY_CRIMINAL,
            $score <= 12 => self::FELON,
            default => self::GODFATHER,
        };
    }
}
