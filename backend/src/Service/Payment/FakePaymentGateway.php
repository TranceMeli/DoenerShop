<?php

declare(strict_types=1);

namespace App\Service\Payment;

/**
 * Test mode gateway that behaves like the provider's test tokens: tok_visa succeeds, tok_decline
 * is declined. It talks to nothing and moves no money. A Stripe test mode adapter can replace it
 * behind the PaymentGateway interface.
 */
final class FakePaymentGateway implements PaymentGateway
{
    public const TOKEN_SUCCESS = 'tok_visa';
    public const TOKEN_DECLINE = 'tok_decline';

    public function charge(int $amountCents, string $token): PaymentResult
    {
        if ($amountCents <= 0) {
            return PaymentResult::declined('invalid_amount');
        }

        return match ($token) {
            self::TOKEN_SUCCESS => PaymentResult::success('fake_'.bin2hex(random_bytes(6))),
            self::TOKEN_DECLINE => PaymentResult::declined('card_declined'),
            default => PaymentResult::declined('invalid_token'),
        };
    }
}
