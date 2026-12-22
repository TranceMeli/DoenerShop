<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Ingredient;
use App\Entity\Order;
use App\Entity\Product;
use App\Tests\Support\DatabaseWebTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Edge cases and hostile input for placing an order. A refused order must never leave anything behind.
 */
final class OrderValidationTest extends DatabaseWebTestCase
{
    /**
     * @param array<mixed> $body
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

    private function orderCount(): int
    {
        return $this->entityManager()->getRepository(Order::class)->count([]);
    }

    /**
     * @return list<int> the default ingredient ids of the Klassik preset
     */
    private function klassikIds(): array
    {
        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $products */
        $products = $menu['products'];
        foreach ($products as $product) {
            if ('klassik' === $product['code']) {
                /** @var list<int> $ids */
                $ids = $product['defaultIngredientIds'];

                return $ids;
            }
        }
        self::fail('Klassik is missing');
    }

    private function klassik(): Product
    {
        $product = $this->entityManager()->getRepository(Product::class)->findOneBy(['code' => 'klassik']);
        self::assertInstanceOf(Product::class, $product);

        return $product;
    }

    /**
     * @param list<int> $ids
     *
     * @return array<string, mixed>
     */
    private function placeDoener(array $ids, string $payment = 'CASH'): array
    {
        return $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => $payment,
            'items' => [['type' => 'doener', 'productId' => $this->klassik()->getId(), 'ingredientIds' => $ids]],
        ]);
    }

    public function testASoldOutIngredientCannotBeOrdered(): void
    {
        $ids = $this->klassikIds();
        $em = $this->entityManager();
        $ingredient = $em->getRepository(Ingredient::class)->find($ids[0]);
        self::assertInstanceOf(Ingredient::class, $ingredient);
        $ingredient->setSoldOut(true);
        $em->flush();

        $data = $this->placeDoener($ids);

        self::assertResponseStatusCodeSame(422);
        self::assertContains('ingredient_sold_out', array_column($data['violations'], 'code'));
        self::assertSame(0, $this->orderCount());
    }

    public function testAnInactiveIngredientCannotBeOrdered(): void
    {
        $ids = $this->klassikIds();
        $em = $this->entityManager();
        $ingredient = $em->getRepository(Ingredient::class)->find($ids[0]);
        self::assertInstanceOf(Ingredient::class, $ingredient);
        $ingredient->setActive(false);
        $em->flush();

        $data = $this->placeDoener($ids);

        self::assertResponseStatusCodeSame(422);
        self::assertContains('ingredient_inactive', array_column($data['violations'], 'code'));
        self::assertSame(0, $this->orderCount());
    }

    public function testAnUnknownIngredientIsRefused(): void
    {
        $data = $this->placeDoener([...$this->klassikIds(), 999999]);

        self::assertResponseStatusCodeSame(422);
        self::assertContains('unknown_ingredient', array_column($data['violations'], 'code'));
        self::assertSame(0, $this->orderCount());
    }

    public function testTwoChoicesInASingleChoiceCategoryAreRefused(): void
    {
        $menu = $this->getJson('/api/menu');
        $ids = $this->klassikIds();
        // the second bread on top of the preset bread
        /** @var list<array<string, mixed>> $categories */
        $categories = $menu['categories'];
        $bread = array_values(array_filter($categories, static fn (array $c): bool => 'bread' === $c['code']))[0];
        $otherBread = array_values(array_filter($bread['ingredients'], static fn (array $i): bool => !\in_array($i['id'], $ids, true)))[0];

        $this->placeDoener([...$ids, $otherBread['id']]);

        self::assertResponseStatusCodeSame(422);
        self::assertSame(0, $this->orderCount());
    }

    public function testDuplicateIdsDoNotCountTwice(): void
    {
        $ids = $this->klassikIds();
        $once = $this->placeDoener($ids);
        $twice = $this->placeDoener([...$ids, ...$ids]);

        self::assertSame($once['totalCents'], $twice['totalCents']);
        self::assertSame($once['items'][0]['crimeScore'], $twice['items'][0]['crimeScore']);
    }

    public function testMoreItemsThanAllowedAreRefused(): void
    {
        $item = ['type' => 'doener', 'productId' => $this->klassik()->getId(), 'ingredientIds' => $this->klassikIds()];

        $this->post(['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => array_fill(0, 21, $item)]);

        self::assertResponseStatusCodeSame(422);
        self::assertSame(0, $this->orderCount());
    }

    public function testTheLimitOfItemsItselfIsAccepted(): void
    {
        $item = ['type' => 'doener', 'productId' => $this->klassik()->getId(), 'ingredientIds' => $this->klassikIds()];

        $data = $this->post(['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => array_fill(0, 20, $item)]);

        self::assertResponseStatusCodeSame(201);
        self::assertCount(20, $data['items']);
    }

    /**
     * @return iterable<string, array{array<mixed>}>
     */
    public static function brokenBodies(): iterable
    {
        yield 'items is a string' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => 'doener']];
        yield 'item is a number' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => [5]]];
        yield 'unknown item type' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => [['type' => 'pizza']]]];
        yield 'ingredient ids as strings' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => [['type' => 'doener', 'ingredientIds' => ['1', '2']]]]];
        yield 'negative ingredient id' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => [['type' => 'doener', 'ingredientIds' => [-1]]]]];
        yield 'drink without product' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => [['type' => 'drink']]]];
        yield 'unknown drink' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CASH', 'items' => [['type' => 'drink', 'productId' => 999999]]]];
        yield 'unknown service type' => [['serviceType' => 'DELIVERY', 'paymentMethod' => 'CASH', 'items' => [['type' => 'drink', 'productId' => 1]]]];
        yield 'unknown payment method' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CRYPTO', 'items' => [['type' => 'drink', 'productId' => 1]]]];
        yield 'payment token is a number' => [['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CARD', 'paymentToken' => 42, 'items' => [['type' => 'drink', 'productId' => 1]]]];
        yield 'missing everything' => [[]];
    }

    /**
     * @param array<mixed> $body
     */
    #[DataProvider('brokenBodies')]
    public function testBrokenBodiesAreRefusedAndLeaveNoOrder(array $body): void
    {
        $data = $this->post($body);

        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_configuration', $data['code']);
        self::assertSame(0, $this->orderCount());
    }

    public function testADrinkIdCannotBeUsedAsADoenerProduct(): void
    {
        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $drinks */
        $drinks = $menu['drinks'];
        $this->client->request('POST', '/api/orders', server: ['CONTENT_TYPE' => 'application/json'], content: (string) json_encode([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'doener', 'productId' => $drinks[0]['id'], 'ingredientIds' => $this->klassikIds()]],
        ]));

        // the product only labels the order, the price and score come from the ingredients
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);
        self::assertSame('Custom doener', $data['items'][0]['name']);
    }

    public function testWrongHttpMethodsAreRefusedInTheUnifiedFormat(): void
    {
        foreach (['GET', 'PUT', 'DELETE'] as $method) {
            $this->client->request($method, '/api/orders');
            self::assertResponseStatusCodeSame(405, $method);
            /** @var array<string, mixed> $data */
            $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);
            self::assertSame('http_405', $data['code']);
        }
    }

    public function testTheTextOfAnItemCannotInjectMarkupIntoTheKitchenBoard(): void
    {
        // names come from the catalog snapshot only, a client cannot send one
        $data = $this->post([
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CASH',
            'items' => [['type' => 'drink', 'productId' => $this->getJson('/api/menu')['drinks'][0]['id'], 'name' => '<script>alert(1)</script>']],
        ]);

        self::assertResponseStatusCodeSame(201);
        self::assertStringNotContainsString('<script>', (string) json_encode($data));
    }
}
