<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Service\PickupNumberGenerator;
use PHPUnit\Framework\TestCase;

final class PickupNumberGeneratorTest extends TestCase
{
    private PickupNumberGenerator $generator;

    protected function setUp(): void
    {
        $this->generator = new PickupNumberGenerator();
    }

    public function testFirstNumberIsA01(): void
    {
        self::assertSame('A-01', $this->generator->next(null, []));
    }

    public function testCountsUpWithTwoDigitsThenThree(): void
    {
        self::assertSame('A-02', $this->generator->next('A-01', []));
        self::assertSame('A-09', $this->generator->next('A-08', []));
        self::assertSame('A-99', $this->generator->next('A-98', []));
        self::assertSame('A-100', $this->generator->next('A-99', []));
    }

    public function testWrapsAfter999(): void
    {
        self::assertSame('A-01', $this->generator->next('A-999', []));
    }

    public function testSkipsNumbersThatAreStillInUse(): void
    {
        self::assertSame('A-04', $this->generator->next('A-01', ['A-02', 'A-03']));
        self::assertSame('A-02', $this->generator->next('A-999', ['A-01']));
    }

    public function testIgnoresAnUnreadableLastNumber(): void
    {
        self::assertSame('A-01', $this->generator->next('garbage', []));
    }

    public function testThrowsWhenEveryNumberIsInUse(): void
    {
        $all = [];
        for ($i = 1; $i <= PickupNumberGenerator::MAX; ++$i) {
            $all[] = $this->generator->format($i);
        }

        $this->expectException(\RuntimeException::class);
        $this->generator->next('A-10', $all);
    }
}
