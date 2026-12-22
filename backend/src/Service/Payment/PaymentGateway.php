<?php

declare(strict_types=1);

namespace App\Service\Payment;

/**
 * Port to a payment provider. The application never sees card data: the client hands over a token
 * that the provider created, so only the token and the amount reach this interface.
 *
 * Only test mode implementations exist. No real money is ever moved.
 */
interface PaymentGateway
{
    /**
     * @param int    $amountCents amount in integer cents
     * @param string $token       provider token created on the client, never a card number
     */
    public function charge(int $amountCents, string $token): PaymentResult;
}
