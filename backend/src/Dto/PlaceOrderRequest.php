<?php

declare(strict_types=1);

namespace App\Dto;

use App\Enum\PaymentMethod;
use App\Enum\ServiceType;
use App\Exception\InvalidConfigurationException;

/**
 * Validated body of POST /api/orders. Prices and scores are never part of the request, the server
 * calculates them.
 */
final readonly class PlaceOrderRequest
{
    public const MAX_ITEMS = 20;

    /**
     * @param list<PlaceOrderItem> $items
     */
    public function __construct(
        public ServiceType $serviceType,
        public PaymentMethod $paymentMethod,
        public ?string $paymentToken,
        public array $items,
    ) {
    }

    /**
     * @param array<mixed> $data decoded JSON body
     *
     * @throws InvalidConfigurationException
     */
    public static function fromArray(array $data): self
    {
        $violations = [];

        $serviceType = self::parseServiceType($data['serviceType'] ?? null);
        if (null === $serviceType) {
            $violations[] = ['code' => 'invalid_service_type', 'field' => 'serviceType'];
        }

        $paymentMethod = self::parsePaymentMethod($data['paymentMethod'] ?? null);
        if (null === $paymentMethod) {
            $violations[] = ['code' => 'invalid_payment_method', 'field' => 'paymentMethod'];
        }

        $token = $data['paymentToken'] ?? null;
        if (null !== $token && !\is_string($token)) {
            $violations[] = ['code' => 'invalid_payment_token', 'field' => 'paymentToken'];
            $token = null;
        }
        if (PaymentMethod::CARD === $paymentMethod && (null === $token || '' === $token)) {
            $violations[] = ['code' => 'payment_token_required', 'field' => 'paymentToken'];
        }

        $items = [];
        $rawItems = $data['items'] ?? null;
        if (!\is_array($rawItems) || [] === $rawItems || \count($rawItems) > self::MAX_ITEMS) {
            $violations[] = ['code' => 'invalid_items', 'field' => 'items'];
        } else {
            foreach ($rawItems as $raw) {
                $item = \is_array($raw) ? self::parseItem($raw) : null;
                if (null === $item) {
                    $violations[] = ['code' => 'invalid_item', 'field' => 'items'];
                    continue;
                }
                $items[] = $item;
            }
        }

        if (null === $serviceType || null === $paymentMethod || [] !== $violations) {
            throw new InvalidConfigurationException($violations);
        }

        return new self($serviceType, $paymentMethod, $token, $items);
    }

    private static function parseServiceType(mixed $value): ?ServiceType
    {
        return \is_string($value) ? ServiceType::tryFrom($value) : null;
    }

    private static function parsePaymentMethod(mixed $value): ?PaymentMethod
    {
        return \is_string($value) ? PaymentMethod::tryFrom($value) : null;
    }

    /**
     * @param array<mixed> $raw
     */
    private static function parseItem(array $raw): ?PlaceOrderItem
    {
        $type = $raw['type'] ?? null;
        $productId = $raw['productId'] ?? null;
        if (null !== $productId && !\is_int($productId)) {
            return null;
        }

        if ('drink' === $type) {
            return null === $productId ? null : new PlaceOrderItem('drink', $productId, []);
        }

        if ('doener' !== $type || !\is_array($raw['ingredientIds'] ?? null)) {
            return null;
        }

        $ids = [];
        foreach ($raw['ingredientIds'] as $id) {
            if (!\is_int($id)) {
                return null;
            }
            $ids[] = $id;
        }

        return new PlaceOrderItem('doener', $productId, array_values(array_unique($ids)));
    }
}
