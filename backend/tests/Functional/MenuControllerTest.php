<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Ingredient;
use App\Tests\Support\DatabaseWebTestCase;

final class MenuControllerTest extends DatabaseWebTestCase
{
    public function testExamplePricesAreCalculatedByTheServer(): void
    {
        $menu = $this->getJson('/api/menu');
        self::assertResponseIsSuccessful();

        $prices = array_column($menu['products'], 'priceCents', 'code');
        self::assertSame(850, $prices['klassik']);
        self::assertSame(900, $prices['dueruem_haehnchen']);
        self::assertSame(850, $prices['falafel_vegetarisch']);
        self::assertSame(1050, $prices['teller']);
    }

    public function testDrinkPrices(): void
    {
        $menu = $this->getJson('/api/menu');

        $prices = array_column($menu['drinks'], 'priceCents', 'code');
        self::assertSame(
            ['ayran' => 220, 'cola' => 250, 'zitronenlimo' => 250, 'wasser' => 200, 'apfelschorle' => 250, 'tee' => 150,
                'cola_turka' => 300, 'salgam' => 250, 'ayran_pflanzlich' => 250, 'minz_limonade' => 280],
            $prices,
        );
        self::assertSame(1070, $prices['ayran'] + 850);
    }

    public function testBestsellersComeFirst(): void
    {
        $menu = $this->getJson('/api/menu');

        $flags = array_column($menu['products'], 'bestseller');
        self::assertSame([true, true, true, false, false, false, false, false], $flags);
    }

    public function testPresetsCarryDietAndCrimeScore(): void
    {
        $menu = $this->getJson('/api/menu');

        $products = array_column($menu['products'], null, 'code');
        self::assertSame('MEAT', $products['klassik']['diet']);
        self::assertSame('VEGETARIAN', $products['falafel_vegetarisch']['diet']);
        self::assertSame('VEGAN', $products['vegan_jackfruit']['diet']);
        self::assertSame('VEGAN', $products['tofu_dueruem']['diet']);
        self::assertSame(900, $products['vegan_jackfruit']['priceCents']);
        self::assertSame(950, $products['tofu_dueruem']['priceCents']);
        self::assertSame('VEGETARIAN', $products['halloumi_dueruem']['diet']);
        self::assertSame(950, $products['halloumi_dueruem']['priceCents']);
        foreach ($products as $product) {
            self::assertSame(0, $product['crimeScore'], $product['code']);
            self::assertSame('INNOCENT', $product['crimeLevel']);
        }
    }

    public function testEveryDemoProductHasAnIllustrationThatExists(): void
    {
        $menu = $this->getJson('/api/menu');
        /** @var list<array{code: string, imagePath: ?string}> $items */
        $items = [...$menu['products'], ...$menu['drinks']];

        self::assertCount(18, $items);
        foreach ($items as $item) {
            self::assertSame('/demo/'.$item['code'].'.svg', $item['imagePath']);
            self::assertFileExists(\dirname(__DIR__, 3).'/frontend/public'.$item['imagePath']);
        }
    }

    public function testDrinksCarryDiet(): void
    {
        $menu = $this->getJson('/api/menu');

        $diets = array_column($menu['drinks'], 'diet', 'code');
        self::assertSame('VEGETARIAN', $diets['ayran']);
        self::assertSame('VEGAN', $diets['cola']);
    }

    public function testCrimeRulesAreExposed(): void
    {
        $menu = $this->getJson('/api/menu');

        $categories = array_column($menu['categories'], null, 'code');
        self::assertSame(8, $categories['meat']['emptyCrimePoints']);
        self::assertFalse($categories['meat']['required']);
        $nutella = array_column($categories['extra']['ingredients'], null, 'code')['nutella'];
        self::assertSame(6, $nutella['crimePoints']);
        self::assertFalse($nutella['classic']);
        $salat = array_column($categories['vegetable']['ingredients'], null, 'code')['salat'];
        self::assertTrue($salat['classic']);
    }

    public function testCategoriesCarryRulesAndIngredients(): void
    {
        $menu = $this->getJson('/api/menu');

        $categories = array_column($menu['categories'], null, 'code');
        self::assertSame(['bread', 'meat', 'vegetable', 'sauce', 'extra'], array_keys($categories));
        self::assertTrue($categories['bread']['required']);
        self::assertSame('single', $categories['bread']['selection']);
        self::assertSame('multi', $categories['vegetable']['selection']);
        self::assertSame(['Tasche', 'Dürüm', 'Lahmacun', 'Teller'], array_column($categories['bread']['ingredients'], 'name'));
    }

    public function testSoldOutIngredientStaysVisibleAndMarked(): void
    {
        $this->markSoldOut('kalb');

        $menu = $this->getJson('/api/menu');
        $meat = array_column($menu['categories'], null, 'code')['meat'];
        $kalb = array_column($meat['ingredients'], null, 'code')['kalb'];
        self::assertTrue($kalb['soldOut']);

        $products = array_column($menu['products'], null, 'code');
        self::assertTrue($products['klassik']['soldOut']);
        self::assertFalse($products['dueruem_haehnchen']['soldOut']);
    }

    public function testInactiveIngredientIsHidden(): void
    {
        $em = $this->entityManager();
        $oliven = $em->getRepository(Ingredient::class)->findOneBy(['code' => 'oliven']);
        self::assertInstanceOf(Ingredient::class, $oliven);
        $oliven->setActive(false);
        $em->flush();

        $menu = $this->getJson('/api/menu');
        $extra = array_column($menu['categories'], null, 'code')['extra'];
        $codes = array_column($extra['ingredients'], 'code');
        self::assertNotContains('oliven', $codes);
        self::assertContains('nutella', $codes);
    }

    public function testPriceChangeShowsUpInMenu(): void
    {
        $em = $this->entityManager();
        $kalb = $em->getRepository(Ingredient::class)->findOneBy(['code' => 'kalb']);
        self::assertInstanceOf(Ingredient::class, $kalb);
        $kalb->setPriceCents(200);
        $em->flush();

        $menu = $this->getJson('/api/menu');
        self::assertSame(900, array_column($menu['products'], 'priceCents', 'code')['klassik']);
    }

    private function markSoldOut(string $code): void
    {
        $em = $this->entityManager();
        $ingredient = $em->getRepository(Ingredient::class)->findOneBy(['code' => $code]);
        self::assertInstanceOf(Ingredient::class, $ingredient);
        $ingredient->setSoldOut(true);
        $em->flush();
    }
}
