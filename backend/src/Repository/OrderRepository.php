<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Order;
use App\Entity\OrderItem;
use App\Enum\OrderStatus;
use App\Enum\PaymentStatus;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Order>
 */
class OrderRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Order::class);
    }

    /**
     * The pickup number that was handed out last.
     */
    public function findLatestPickupNumber(): ?string
    {
        $result = $this->createQueryBuilder('o')
            ->select('o.pickupNumber')
            ->orderBy('o.id', 'DESC')
            ->setMaxResults(1)
            ->getQuery()
            ->getOneOrNullResult();

        return \is_array($result) && \is_string($result['pickupNumber']) ? $result['pickupNumber'] : null;
    }

    /**
     * Pickup numbers of orders that are not handed out or cancelled yet.
     *
     * @return list<string>
     */
    public function findOpenPickupNumbers(): array
    {
        /** @var list<array{pickupNumber: string|null}> $rows */
        $rows = $this->createQueryBuilder('o')
            ->select('o.pickupNumber')
            ->where('o.status NOT IN (:finished)')
            ->setParameter('finished', [OrderStatus::HANDED_OUT, OrderStatus::CANCELLED])
            ->getQuery()
            ->getArrayResult();

        $numbers = [];
        foreach ($rows as $row) {
            if (null !== $row['pickupNumber']) {
                $numbers[] = $row['pickupNumber'];
            }
        }

        return $numbers;
    }

    /**
     * Orders for the kitchen board: all open ones plus the ones handed out since $handedOutSince,
     * so a wrong hand out can still be undone.
     *
     * @return list<Order>
     */
    public function findForKitchen(\DateTimeImmutable $handedOutSince): array
    {
        /** @var list<Order> $orders */
        $orders = $this->createQueryBuilder('o')
            ->where('o.status IN (:open) OR (o.status = :handedOut AND o.updatedAt >= :since)')
            ->setParameter('open', [OrderStatus::NEW, OrderStatus::IN_PROGRESS, OrderStatus::READY])
            ->setParameter('handedOut', OrderStatus::HANDED_OUT)
            ->setParameter('since', $handedOutSince)
            ->orderBy('o.createdAt', 'ASC')
            ->addOrderBy('o.id', 'ASC')
            ->getQuery()
            ->getResult();

        return $orders;
    }

    /**
     * Pickup numbers per status for the public display.
     *
     * @return list<array{pickupNumber: string|null, status: OrderStatus}>
     */
    public function findDisplayRows(): array
    {
        /** @var list<array{pickupNumber: string|null, status: OrderStatus}> $rows */
        $rows = $this->createQueryBuilder('o')
            ->select('o.pickupNumber', 'o.status')
            ->where('o.status IN (:shown)')
            ->setParameter('shown', [OrderStatus::NEW, OrderStatus::IN_PROGRESS, OrderStatus::READY])
            ->orderBy('o.updatedAt', 'ASC')
            ->addOrderBy('o.id', 'ASC')
            ->getQuery()
            ->getArrayResult();

        return $rows;
    }

    /**
     * Order counts per status.
     *
     * @return array<string, int>
     */
    public function countByStatus(): array
    {
        /** @var list<array{status: OrderStatus, total: int|string}> $rows */
        $rows = $this->createQueryBuilder('o')
            ->select('o.status AS status', 'COUNT(o.id) AS total')
            ->groupBy('o.status')
            ->getQuery()
            ->getArrayResult();

        $counts = [];
        foreach ($rows as $row) {
            $counts[$row['status']->value] = (int) $row['total'];
        }

        return $counts;
    }

    /**
     * Revenue in cents of paid orders that were not cancelled.
     */
    public function paidRevenueCents(): int
    {
        $sum = $this->createQueryBuilder('o')
            ->select('COALESCE(SUM(o.totalCents), 0)')
            ->where('o.paymentStatus = :paid')
            ->andWhere('o.status != :cancelled')
            ->setParameter('paid', PaymentStatus::PAID)
            ->setParameter('cancelled', OrderStatus::CANCELLED)
            ->getQuery()
            ->getSingleScalarResult();

        return (int) (\is_scalar($sum) ? $sum : 0);
    }

    /**
     * The best selling items by name, cancelled orders not counted.
     *
     * @return list<array{name: string, count: int}>
     */
    public function topItems(int $limit): array
    {
        /** @var list<array{name: string, total: int|string}> $rows */
        $rows = $this->getEntityManager()->createQueryBuilder()
            ->select('i.nameSnapshot AS name', 'SUM(i.quantity) AS total')
            ->from(OrderItem::class, 'i')
            ->join('i.order', 'o')
            ->where('o.status != :cancelled')
            ->setParameter('cancelled', OrderStatus::CANCELLED)
            ->groupBy('i.nameSnapshot')
            ->orderBy('total', 'DESC')
            ->addOrderBy('i.nameSnapshot', 'ASC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getArrayResult();

        return array_map(static fn (array $r): array => ['name' => $r['name'], 'count' => (int) $r['total']], $rows);
    }

    /**
     * The highest DoenerCrime score of any item in a not cancelled order.
     */
    public function maxCrimeScore(): int
    {
        $max = $this->getEntityManager()->createQueryBuilder()
            ->select('COALESCE(MAX(i.crimeScore), 0)')
            ->from(OrderItem::class, 'i')
            ->join('i.order', 'o')
            ->where('o.status != :cancelled')
            ->setParameter('cancelled', OrderStatus::CANCELLED)
            ->getQuery()
            ->getSingleScalarResult();

        return (int) (\is_scalar($max) ? $max : 0);
    }
}
