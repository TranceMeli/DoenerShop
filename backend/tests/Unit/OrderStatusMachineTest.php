<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Enum\OrderStatus;
use App\Service\OrderStatusMachine;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class OrderStatusMachineTest extends TestCase
{
    /**
     * @return iterable<string, array{OrderStatus, OrderStatus, bool}>
     */
    public static function transitions(): iterable
    {
        yield 'start cooking' => [OrderStatus::NEW, OrderStatus::IN_PROGRESS, true];
        yield 'finish cooking' => [OrderStatus::IN_PROGRESS, OrderStatus::READY, true];
        yield 'hand out' => [OrderStatus::READY, OrderStatus::HANDED_OUT, true];
        yield 'undo hand out' => [OrderStatus::HANDED_OUT, OrderStatus::READY, true];
        yield 'undo ready' => [OrderStatus::READY, OrderStatus::IN_PROGRESS, true];
        yield 'undo in progress' => [OrderStatus::IN_PROGRESS, OrderStatus::NEW, true];
        yield 'cancel new' => [OrderStatus::NEW, OrderStatus::CANCELLED, true];
        yield 'cancel ready' => [OrderStatus::READY, OrderStatus::CANCELLED, true];
        yield 'cannot cancel handed out' => [OrderStatus::HANDED_OUT, OrderStatus::CANCELLED, false];
        yield 'cannot leave cancelled' => [OrderStatus::CANCELLED, OrderStatus::NEW, false];
        yield 'cannot skip a step' => [OrderStatus::NEW, OrderStatus::READY, false];
        yield 'cannot skip back' => [OrderStatus::HANDED_OUT, OrderStatus::NEW, false];
        yield 'same status' => [OrderStatus::NEW, OrderStatus::NEW, false];
    }

    #[DataProvider('transitions')]
    public function testTransition(OrderStatus $from, OrderStatus $to, bool $allowed): void
    {
        self::assertSame($allowed, (new OrderStatusMachine())->canTransition($from, $to));
    }
}
