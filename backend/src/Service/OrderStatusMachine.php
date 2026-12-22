<?php

declare(strict_types=1);

namespace App\Service;

use App\Enum\OrderStatus;

/**
 * Allowed status changes of an order. The kitchen moves an order one step forward
 * (NEW, IN_PROGRESS, READY, HANDED_OUT) or one step back, also after HANDED_OUT. An order that was
 * not handed out yet can be cancelled.
 */
final class OrderStatusMachine
{
    private const FLOW = [
        OrderStatus::NEW,
        OrderStatus::IN_PROGRESS,
        OrderStatus::READY,
        OrderStatus::HANDED_OUT,
    ];

    public function canTransition(OrderStatus $from, OrderStatus $to): bool
    {
        if ($from === $to || OrderStatus::CANCELLED === $from) {
            return false;
        }
        if (OrderStatus::CANCELLED === $to) {
            return OrderStatus::HANDED_OUT !== $from;
        }

        $fromIndex = array_search($from, self::FLOW, true);
        $toIndex = array_search($to, self::FLOW, true);

        return false !== $fromIndex && false !== $toIndex && 1 === abs($fromIndex - $toIndex);
    }
}
