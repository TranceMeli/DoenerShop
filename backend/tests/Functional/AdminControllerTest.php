<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\DatabaseWebTestCase;

final class AdminControllerTest extends DatabaseWebTestCase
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

    /**
     * @return array{token: string, ingredient: array<string, mixed>, drink: array<string, mixed>, doener: array<string, mixed>, category: array<string, mixed>}
     */
    private function setUpAdmin(): array
    {
        $token = $this->loginAs('admin@example.test');
        $catalog = $this->call('GET', '/api/admin/catalog', $token);
        /** @var list<array<string, mixed>> $categories */
        $categories = $catalog['categories'];
        /** @var list<array<string, mixed>> $products */
        $products = $catalog['products'];
        /** @var list<array<string, mixed>> $ingredients */
        $ingredients = $categories[0]['ingredients'];
        $drinks = array_values(array_filter($products, static fn (array $p): bool => 'drink' === $p['type']));
        $doeners = array_values(array_filter($products, static fn (array $p): bool => 'doener' === $p['type']));

        return ['token' => $token, 'ingredient' => $ingredients[0], 'drink' => $drinks[0], 'doener' => $doeners[0], 'category' => $categories[0]];
    }

    public function testAdminAreaNeedsAdminRole(): void
    {
        $this->call('GET', '/api/admin/catalog');
        self::assertResponseStatusCodeSame(401);

        $data = $this->call('GET', '/api/admin/catalog', $this->loginAs('kitchen@example.test'));
        self::assertResponseStatusCodeSame(403);
        self::assertSame('forbidden', $data['code']);

        $this->call('PATCH', '/api/admin/ingredients/1', $this->loginAs('kitchen@example.test'), ['priceCents' => 1]);
        self::assertResponseStatusCodeSame(403);
    }

    public function testPriceChangeShowsUpInMenu(): void
    {
        $a = $this->setUpAdmin();
        $updated = $this->call('PATCH', '/api/admin/ingredients/'.$a['ingredient']['id'], $a['token'], ['priceCents' => 777]);
        self::assertResponseIsSuccessful();
        self::assertSame(777, $updated['priceCents']);

        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $categories */
        $categories = $menu['categories'];
        self::assertSame(777, $categories[0]['ingredients'][0]['priceCents']);
    }

    public function testSoldOutAndInactiveAreReflectedInTheMenu(): void
    {
        $a = $this->setUpAdmin();
        $this->call('PATCH', '/api/admin/ingredients/'.$a['ingredient']['id'], $a['token'], ['soldOut' => true]);
        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $categories */
        $categories = $menu['categories'];
        self::assertTrue($categories[0]['ingredients'][0]['soldOut']);

        $this->call('PATCH', '/api/admin/ingredients/'.$a['ingredient']['id'], $a['token'], ['active' => false]);
        $menu = $this->getJson('/api/menu');
        /** @var list<array<string, mixed>> $categories */
        $categories = $menu['categories'];
        self::assertNotContains($a['ingredient']['code'], array_column($categories[0]['ingredients'], 'code'));
    }

    public function testInvalidPatchChangesNothing(): void
    {
        $a = $this->setUpAdmin();
        $id = $a['ingredient']['id'];
        $data = $this->call('PATCH', "/api/admin/ingredients/$id", $a['token'], ['priceCents' => 10, 'crimePoints' => -1]);
        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_value', $data['violations'][0]['code']);

        $catalog = $this->call('GET', '/api/admin/catalog', $a['token']);
        /** @var list<array<string, mixed>> $categories */
        $categories = $catalog['categories'];
        self::assertSame($a['ingredient']['priceCents'], $categories[0]['ingredients'][0]['priceCents']);
    }

    public function testUnknownFieldAndEmptyPatchAreRejected(): void
    {
        $a = $this->setUpAdmin();
        $id = $a['ingredient']['id'];
        $data = $this->call('PATCH', "/api/admin/ingredients/$id", $a['token'], ['code' => 'hacked']);
        self::assertResponseStatusCodeSame(422);
        self::assertSame('unknown_field', $data['violations'][0]['code']);

        $this->call('PATCH', "/api/admin/ingredients/$id", $a['token'], []);
        self::assertResponseStatusCodeSame(422);
    }

    public function testDoenerPriceIsNotEditableButDrinkPriceIs(): void
    {
        $a = $this->setUpAdmin();
        $data = $this->call('PATCH', '/api/admin/products/'.$a['doener']['id'], $a['token'], ['basePriceCents' => 1]);
        self::assertResponseStatusCodeSame(422);
        self::assertSame('price_not_editable', $data['violations'][0]['code']);

        $drink = $this->call('PATCH', '/api/admin/products/'.$a['drink']['id'], $a['token'], ['basePriceCents' => 333]);
        self::assertResponseIsSuccessful();
        self::assertSame(333, $drink['basePriceCents']);
    }

    public function testCategoryCrimePointsCanBeChanged(): void
    {
        $a = $this->setUpAdmin();
        $category = $this->call('PATCH', '/api/admin/categories/'.$a['category']['id'], $a['token'], ['emptyCrimePoints' => 9]);
        self::assertResponseIsSuccessful();
        self::assertSame(9, $category['emptyCrimePoints']);
    }

    public function testUnknownIngredientIs404(): void
    {
        $a = $this->setUpAdmin();
        $this->call('PATCH', '/api/admin/ingredients/99999', $a['token'], ['priceCents' => 1]);
        self::assertResponseStatusCodeSame(404);
    }

    public function testStatsCountOrdersAndTopItems(): void
    {
        $a = $this->setUpAdmin();
        $order = [
            'serviceType' => 'TAKEAWAY',
            'paymentMethod' => 'CARD',
            'paymentToken' => 'tok_visa',
            'items' => [['type' => 'drink', 'productId' => $a['drink']['id']]],
        ];
        $this->call('POST', '/api/orders', null, $order);
        $this->call('POST', '/api/orders', null, $order);

        $stats = $this->call('GET', '/api/admin/stats', $a['token']);
        self::assertResponseIsSuccessful();
        self::assertSame(['NEW' => 2], $stats['ordersByStatus']);
        self::assertSame(2 * $a['drink']['basePriceCents'], $stats['paidRevenueCents']);
        self::assertSame($a['drink']['name'], $stats['topItems'][0]['name']);
        self::assertSame(2, $stats['topItems'][0]['count']);
    }
}
