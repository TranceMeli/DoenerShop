<?php

declare(strict_types=1);

namespace App\Service\Payment;

final readonly class PaymentResult
{
    private function __construct(
        public bool $success,
        public ?string $reference,
        public ?string $failureCode,
    ) {
    }

    public static function success(string $reference): self
    {
        return new self(true, $reference, null);
    }

    public static function declined(string $failureCode): self
    {
        return new self(false, null, $failureCode);
    }
}
