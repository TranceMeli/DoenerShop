<?php

declare(strict_types=1);

namespace App\Dto;

use App\Entity\Order;

final readonly class OrderDto
{
    /**
     * @param list<array{name: string, priceCents: int, crimeScore: int, offenses: list<array{type: string, name: string, points: int}>}> $items
     */
    public function __construct(
        public ?int $id,
        public ?string $pickupNumber,
        public string $status,
        public string $serviceType,
        public ?string $paymentMethod,
        public string $paymentStatus,
        public int $totalCents,
        public array $items,
    ) {
    }

    public static function fromOrder(Order $order): self
    {
        $items = [];
        foreach ($order->getItems() as $item) {
            $items[] = [
                'name' => $item->getNameSnapshot(),
                'priceCents' => $item->getUnitPriceCents(),
                'crimeScore' => $item->getCrimeScore(),
                'offenses' => $item->getOffenses(),
            ];
        }

        return new self(
            $order->getId(),
            $order->getPickupNumber(),
            $order->getStatus()->value,
            $order->getServiceType()->value,
            $order->getPaymentMethod()?->value,
            $order->getPaymentStatus()->value,
            $order->getTotalCents(),
            $items,
        );
    }
}
