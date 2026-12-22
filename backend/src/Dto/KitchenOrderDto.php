<?php

declare(strict_types=1);

namespace App\Dto;

use App\Entity\Order;

final readonly class KitchenOrderDto
{
    /**
     * @param list<array{name: string, crimeScore: int, ingredients: list<string>}> $items
     */
    public function __construct(
        public int $id,
        public ?string $pickupNumber,
        public string $status,
        public string $serviceType,
        public ?string $paymentMethod,
        public string $paymentStatus,
        public int $totalCents,
        public string $createdAt,
        public array $items,
    ) {
    }

    public static function fromOrder(Order $order): self
    {
        $items = [];
        foreach ($order->getItems() as $item) {
            $ingredients = [];
            $configuration = $item->getConfiguration();
            $snapshot = $configuration['ingredients'] ?? [];
            if (\is_array($snapshot)) {
                foreach ($snapshot as $ingredient) {
                    if (\is_array($ingredient) && \is_string($ingredient['name'] ?? null)) {
                        $ingredients[] = $ingredient['name'];
                    }
                }
            }
            $items[] = [
                'name' => $item->getNameSnapshot(),
                'crimeScore' => $item->getCrimeScore(),
                'ingredients' => $ingredients,
            ];
        }

        return new self(
            (int) $order->getId(),
            $order->getPickupNumber(),
            $order->getStatus()->value,
            $order->getServiceType()->value,
            $order->getPaymentMethod()?->value,
            $order->getPaymentStatus()->value,
            $order->getTotalCents(),
            $order->getCreatedAt()->format(\DATE_ATOM),
            $items,
        );
    }
}
