<?php

declare(strict_types=1);

namespace App\Service;

/**
 * Hands out pickup numbers from A-01 to A-999 and starts again at A-01 after A-999.
 * Numbers below 100 have two digits, so the sequence is A-01 ... A-99, A-100 ... A-999.
 * A number that is still in use by an open order is skipped.
 */
final class PickupNumberGenerator
{
    public const MAX = 999;

    /**
     * @param string|null  $lastNumber the number handed out last, null for the very first order
     * @param list<string> $inUse      numbers of orders that are not finished yet
     */
    public function next(?string $lastNumber, array $inUse): string
    {
        $number = $this->parse($lastNumber) ?? 0;
        $taken = array_flip($inUse);

        for ($i = 0; $i < self::MAX; ++$i) {
            $number = $number >= self::MAX ? 1 : $number + 1;
            $candidate = $this->format($number);
            if (!isset($taken[$candidate])) {
                return $candidate;
            }
        }

        throw new \RuntimeException('All pickup numbers are in use.');
    }

    public function format(int $number): string
    {
        return \sprintf('A-%02d', $number);
    }

    private function parse(?string $pickupNumber): ?int
    {
        if (null === $pickupNumber || 1 !== preg_match('/^A-(\d{2,3})$/', $pickupNumber, $m)) {
            return null;
        }

        return (int) $m[1];
    }
}
