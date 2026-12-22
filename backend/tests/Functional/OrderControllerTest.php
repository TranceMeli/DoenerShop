<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Order;
use App\Tests\Support\DatabaseWebTestCase;

final class OrderControllerTest extends DatabaseWebTestCase
{
    /**
     * @param array<string, mixed> $body
     *
     * @return array<string, mixed>
     */
    private function post(array $body): array
    {
        $this->client->request('POST', '/api/orders', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode($body, \JSON_THROW_ON_ERROR));
        /** @var array<string, mixed> $data */
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);

        return $data;
    }

    /**
     * @return array{product: array<string, mixed>, drink: array<string, mixed>}
     */
    private function menuProducts(): array
    {
        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $products */
        $products = $menu['products'];
        /** @var list<array<string, mixed>> $drinks */
        $drinks = $menu['drinks'];
        $byCode = [];
        foreach ($products as $p) {
            $byCode[(string) $p['code']] = $p;
        }

        return ['product' => $byCode['klassik'], 'drink' => $drinks[0]];
    }

    public function testCardOrderIsPaidAndGetsPickupNumber(): void
    {
        $p = $this->menuProducts();
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CARD',
            'paymentToken' => 'tok_visa',
            'items' => [
                ['type' => 'doener', 'productId' => $p['product']['id'], 'ingredientIds' => $p['product']['defaultIngredientIds']],
                ['type' => 'drink', 'productId' => $p['drink']['id']],
            ],
        ]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame('A-01', $data['pickupNumber']);
        self::assertSame('PAID', $data['paymentStatus']);
        self::assertSame('NEW', $data['status']);
        self::assertSame($p['product']['priceCents'] + $p['drink']['priceCents'], $data['totalCents']);
        self::assertSame('Döner Klassik', $data['items'][0]['name']);
    }

    public function testSecondOrderGetsNextNumber(): void
    {
        $p = $this->menuProducts();
        $body = [
            'serviceType' => 'DINE_IN',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'drink', 'productId' => $p['drink']['id']]],
        ];
        $first = $this->post($body);
        $second = $this->post($body);

        self::assertSame('A-01', $first['pickupNumber']);
        self::assertSame('A-02', $second['pickupNumber']);
        self::assertSame('PENDING', $second['paymentStatus']);
    }

    public function testChangedPresetIsNamedCustomAndScored(): void
    {
        $p = $this->menuProducts();
        $ids = $p['product']['defaultIngredientIds'];
        // leave out the last default ingredient, which is a classic one in the fixtures
        array_pop($ids);
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'doener', 'productId' => $p['product']['id'], 'ingredientIds' => $ids]],
        ]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame('Custom doener', $data['items'][0]['name']);
        self::assertGreaterThan(0, $data['items'][0]['crimeScore']);
        // the offenses explain the score and add up to it
        $offenses = $data['items'][0]['offenses'];
        self::assertNotEmpty($offenses);
        self::assertSame($data['items'][0]['crimeScore'], array_sum(array_column($offenses, 'points')));
        self::assertContains($offenses[0]['type'], ['omitted', 'empty', 'added']);
    }

    public function testDrinkHasNoOffenses(): void
    {
        $menu = $this->getJson('/api/menu');
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'drink', 'productId' => $menu['drinks'][0]['id']]],
        ]);

        self::assertSame([], $data['items'][0]['offenses']);
    }

    public function testClientCannotSetThePrice(): void
    {
        $p = $this->menuProducts();
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'totalCents' => 1,
            'items' => [['type' => 'doener', 'priceCents' => 1, 'ingredientIds' => $p['product']['defaultIngredientIds']]],
        ]);

        self::assertSame($p['product']['priceCents'], $data['totalCents']);
    }

    public function testDeclinedCardLeavesNoOrderBehind(): void
    {
        $p = $this->menuProducts();
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CARD',
            'paymentToken' => 'tok_decline',
            'items' => [['type' => 'drink', 'productId' => $p['drink']['id']]],
        ]);

        self::assertResponseStatusCodeSame(402);
        self::assertSame('payment_failed', $data['code']);
        self::assertSame(0, $this->entityManager()->getRepository(Order::class)->count([]));
    }

    public function testCardWithoutTokenIsRejected(): void
    {
        $p = $this->menuProducts();
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CARD',
            'items' => [['type' => 'drink', 'productId' => $p['drink']['id']]],
        ]);

        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_configuration', $data['code']);
    }

    public function testInvalidDoenerIsRejected(): void
    {
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'doener', 'ingredientIds' => []]],
        ]);

        self::assertResponseStatusCodeSame(422);
        self::assertNotEmpty($data['violations']);
    }

    public function testEmptyOrderIsRejected(): void
    {
        $this->post(['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => []]);
        self::assertResponseStatusCodeSame(422);
    }

    public function testBrokenJsonIsRejected(): void
    {
        $this->client->request('POST', '/api/orders', server: ['CONTENT_TYPE' => 'application/json'], content: '{nope');
        self::assertResponseStatusCodeSame(422);
    }
}
