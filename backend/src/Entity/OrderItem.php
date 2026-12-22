<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
class OrderItem
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    /**
     * @param array<string, mixed> $configuration JSON snapshot of the chosen ingredients at order time
     */
    public function __construct(
        #[ORM\ManyToOne(inversedBy: 'items')]
        #[ORM\JoinColumn(nullable: false)]
        private Order $order,
        #[ORM\Column(length: 150)]
        private string $nameSnapshot,
        #[ORM\Column]
        private int $quantity,
        #[ORM\Column]
        private int $unitPriceCents,
        #[ORM\Column(type: Types::JSON)]
        private array $configuration,
        #[ORM\Column(options: ['default' => 0])]
        private int $crimeScore = 0,
    ) {
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getOrder(): Order
    {
        return $this->order;
    }

    public function getNameSnapshot(): string
    {
        return $this->nameSnapshot;
    }

    public function getQuantity(): int
    {
        return $this->quantity;
    }

    public function getUnitPriceCents(): int
    {
        return $this->unitPriceCents;
    }

    /**
     * Snapshot of the DoenerCrime score at order time.
     */
    public function getCrimeScore(): int
    {
        return $this->crimeScore;
    }

    /**
     * The reasons for the score, as stored at order time. Orders from before this snapshot
     * existed have none.
     *
     * @return list<array{type: string, name: string, points: int}>
     */
    public function getOffenses(): array
    {
        $stored = $this->configuration['offenses'] ?? [];
        if (!\is_array($stored)) {
            return [];
        }

        $offenses = [];
        foreach ($stored as $offense) {
            if (\is_array($offense) && \is_string($offense['type'] ?? null) && \is_string($offense['name'] ?? null) && \is_int($offense['points'] ?? null)) {
                $offenses[] = ['type' => $offense['type'], 'name' => $offense['name'], 'points' => $offense['points']];
            }
        }

        return $offenses;
    }

    /**
     * @return array<string, mixed>
     */
    public function getConfiguration(): array
    {
        return $this->configuration;
    }
}
