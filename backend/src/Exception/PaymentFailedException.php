<?php

declare(strict_types=1);

namespace App\Exception;

/**
 * Thrown when the payment gateway declines a payment. Mapped to HTTP 402.
 */
final class PaymentFailedException extends \RuntimeException
{
    public function __construct(private readonly string $failureCode)
    {
        parent::__construct('The payment was declined.');
    }

    public function getFailureCode(): string
    {
        return $this->failureCode;
    }
}
