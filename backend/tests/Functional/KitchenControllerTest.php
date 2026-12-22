<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\DatabaseWebTestCase;

final class KitchenControllerTest extends DatabaseWebTestCase
{
    /**
     * @param array<string, mixed>|null $body
     *
     * @return array<mixed>
     */
    private function call(string $method, string $uri, ?string $token = null, ?array $body = null): array
    {
        $server = ['CONTENT_TYPE' => 'application/json'];
        if (null !== $token) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer '.$token;
        }
        $this->client->request($method, $uri, server: $server, content: null === $body ? null : json_encode($body, \JSON_THROW_ON_ERROR));
        /** @var array<mixed> $data */
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);

        return $data;
    }

    private function placeCashOrder(): int
    {
        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $drinks */
        $drinks = $menu['drinks'];
        $order = $this->call('POST', '/api/orders', null, [
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'drink', 'productId' => $drinks[0]['id']]],
        ]);

        return (int) $order['id'];
    }

    public function testLoginWithWrongPasswordIsRejected(): void
    {
        $data = $this->call('POST', '/api/auth/login', null, ['email' => 'kitchen@example.test', 'password' => 'nope']);
        self::assertResponseStatusCodeSame(401);
        self::assertSame('invalid_credentials', $data['code']);
    }

    public function testLoginIsLimitedAfterFiveFailedAttempts(): void
    {
        // the limiter lives in the array cache, so the kernel must not be rebooted between requests
        $this->client->disableReboot();
        for ($i = 0; $i < 5; ++$i) {
            $this->call('POST', '/api/auth/login', null, ['email' => 'kitchen@example.test', 'password' => 'nope']);
            self::assertResponseStatusCodeSame(401);
        }

        $data = $this->call('POST', '/api/auth/login', null, ['email' => 'kitchen@example.test', 'password' => 'nope']);
        self::assertResponseStatusCodeSame(429);
        self::assertSame('too_many_attempts', $data['code']);
        self::assertNotNull($this->client->getResponse()->headers->get('Retry-After'));
    }

    public function testSuccessfulLoginResetsTheCounter(): void
    {
        $this->client->disableReboot();
        for ($i = 0; $i < 4; ++$i) {
            $this->call('POST', '/api/auth/login', null, ['email' => 'kitchen@example.test', 'password' => 'nope']);
        }
        $this->loginAs('kitchen@example.test');
        self::assertResponseIsSuccessful();
        for ($i = 0; $i < 5; ++$i) {
            $this->call('POST', '/api/auth/login', null, ['email' => 'kitchen@example.test', 'password' => 'nope']);
            self::assertResponseStatusCodeSame(401);
        }
    }

    public function testLoginWithUnknownUserGivesTheSameAnswer(): void
    {
        $data = $this->call('POST', '/api/auth/login', null, ['email' => 'nobody@example.test', 'password' => 'nope']);
        self::assertResponseStatusCodeSame(401);
        self::assertSame('invalid_credentials', $data['code']);
    }

    public function testKitchenEndpointNeedsAToken(): void
    {
        $data = $this->call('GET', '/api/kitchen/orders');
        self::assertResponseStatusCodeSame(401);
        self::assertSame('unauthorized', $data['code']);
    }

    public function testGarbageTokenIsRejected(): void
    {
        $this->call('GET', '/api/kitchen/orders', 'not.a.token');
        self::assertResponseStatusCodeSame(401);
    }

    public function testKitchenAndAdminMayListOrders(): void
    {
        $this->placeCashOrder();
        foreach (['kitchen@example.test', 'admin@example.test'] as $email) {
            $orders = $this->call('GET', '/api/kitchen/orders', $this->loginAs($email));
            self::assertResponseIsSuccessful();
            self::assertCount(1, $orders);
            self::assertSame('A-01', $orders[0]['pickupNumber']);
        }
    }

    public function testStatusWalksForwardAndBackAndCashIsMarkedPaid(): void
    {
        $id = $this->placeCashOrder();
        $token = $this->loginAs('kitchen@example.test');

        foreach (['IN_PROGRESS', 'READY', 'HANDED_OUT'] as $status) {
            $order = $this->call('POST', "/api/kitchen/orders/$id/status", $token, ['status' => $status]);
            self::assertResponseIsSuccessful();
            self::assertSame($status, $order['status']);
        }
        self::assertSame('PAID', $order['paymentStatus']);

        // undo after HANDED_OUT
        $order = $this->call('POST', "/api/kitchen/orders/$id/status", $token, ['status' => 'READY']);
        self::assertResponseIsSuccessful();
        self::assertSame('READY', $order['status']);
        self::assertSame('PENDING', $order['paymentStatus']);
    }

    public function testSkippingAStepIsAConflict(): void
    {
        $id = $this->placeCashOrder();
        $data = $this->call('POST', "/api/kitchen/orders/$id/status", $this->loginAs('kitchen@example.test'), ['status' => 'READY']);
        self::assertResponseStatusCodeSame(409);
        self::assertSame('invalid_transition', $data['code']);
    }

    public function testUnknownOrderIs404(): void
    {
        $this->call('POST', '/api/kitchen/orders/9999/status', $this->loginAs('kitchen@example.test'), ['status' => 'IN_PROGRESS']);
        self::assertResponseStatusCodeSame(404);
    }

    public function testDisplayShowsOnlyNumbersGroupedByStatus(): void
    {
        $first = $this->placeCashOrder();
        $this->placeCashOrder();
        $token = $this->loginAs('kitchen@example.test');
        $this->call('POST', "/api/kitchen/orders/$first/status", $token, ['status' => 'IN_PROGRESS']);
        $this->call('POST', "/api/kitchen/orders/$first/status", $token, ['status' => 'READY']);

        $display = $this->call('GET', '/api/display');
        self::assertResponseIsSuccessful();
        self::assertSame(['A-01'], $display['ready']);
        self::assertSame(['A-02'], $display['preparing']);
        self::assertSame(['preparing', 'ready'], array_keys($display));
    }

    public function testHandedOutOrderLeavesTheDisplay(): void
    {
        $id = $this->placeCashOrder();
        $token = $this->loginAs('kitchen@example.test');
        foreach (['IN_PROGRESS', 'READY', 'HANDED_OUT'] as $status) {
            $this->call('POST', "/api/kitchen/orders/$id/status", $token, ['status' => $status]);
        }

        $display = $this->call('GET', '/api/display');
        self::assertSame([], $display['ready']);
        self::assertSame([], $display['preparing']);
    }
}
