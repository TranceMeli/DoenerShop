<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Entity\Product;
use App\Enum\Allergen;
use App\Enum\CategoryType;
use App\Enum\Diet;
use App\Enum\ProductType;
use App\Enum\SelectionMode;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;

/**
 * Demo menu with the prices from the project brief. Allergen and diet data is a placeholder
 * and must be verified before any real use.
 */
final class AppFixtures extends Fixture
{
    /** @var array<string, int> */
    private array $sort = [];

    /**
     * The demo illustrations are static files of the frontend (frontend/public/demo). They are not
     * uploads, so replacing an image in the admin area never deletes them.
     */
    private static function demoImage(string $code): string
    {
        return '/demo/'.$code.'.svg';
    }

    /**
     * @param list<Allergen> $allergens
     */
    private function make(
        string $code,
        string $name,
        Category $category,
        int $price,
        Diet $diet,
        array $allergens = [],
        bool $classic = false,
        int $crimePoints = 0,
    ): Ingredient {
        $key = $category->getCode();
        $this->sort[$key] = ($this->sort[$key] ?? 0) + 1;

        return new Ingredient($code, $name, $category, $price, $allergens, $this->sort[$key], $diet, $classic, $crimePoints);
    }

    public function load(ObjectManager $manager): void
    {
        $bread = new Category('bread', 'Brot', CategoryType::BREAD, SelectionMode::SINGLE, true, 1);
        $meat = new Category('meat', 'Fleisch & Alternativen', CategoryType::MEAT, SelectionMode::SINGLE, false, 2, 8);
        $vegetable = new Category('vegetable', 'Gemüse', CategoryType::VEGETABLE, SelectionMode::MULTI, false, 3);
        $sauce = new Category('sauce', 'Soßen', CategoryType::SAUCE, SelectionMode::MULTI, false, 4, 3);
        $extra = new Category('extra', 'Extras', CategoryType::EXTRA, SelectionMode::MULTI, false, 5);

        $make = $this->make(...);

        $gluten = [Allergen::GLUTEN];
        $i = [];
        $i['tasche'] = $make('tasche', 'Tasche', $bread, 700, Diet::VEGAN, $gluten);
        $i['dueruem'] = $make('dueruem', 'Dürüm', $bread, 750, Diet::VEGAN, $gluten);
        $i['lahmacun'] = $make('lahmacun', 'Lahmacun', $bread, 800, Diet::MEAT, $gluten);
        $i['teller'] = $make('teller', 'Teller', $bread, 900, Diet::VEGAN, $gluten);

        $i['kalb'] = $make('kalb', 'Kalb', $meat, 150, Diet::MEAT);
        $i['haehnchen'] = $make('haehnchen', 'Hähnchen', $meat, 150, Diet::MEAT);
        $i['mix'] = $make('mix', 'Mix', $meat, 150, Diet::MEAT);
        $i['falafel'] = $make('falafel', 'Falafel', $meat, 150, Diet::VEGAN, [Allergen::SESAME]);
        $i['sojafleisch'] = $make('sojafleisch', 'Sojafleisch', $meat, 200, Diet::VEGAN, [Allergen::SOY]);
        $i['jackfruit'] = $make('jackfruit', 'Jackfruit', $meat, 200, Diet::VEGAN);
        $i['raeuchertofu'] = $make('raeuchertofu', 'Räuchertofu', $meat, 200, Diet::VEGAN, [Allergen::SOY]);
        $i['halloumi'] = $make('halloumi', 'Halloumi', $meat, 200, Diet::VEGETARIAN, [Allergen::MILK]);
        $i['pilze'] = $make('pilze', 'Pulled Mushrooms', $meat, 200, Diet::VEGAN);
        $i['seitan'] = $make('seitan', 'Seitan', $meat, 200, Diet::VEGAN, [Allergen::GLUTEN, Allergen::SOY]);

        $i['salat'] = $make('salat', 'Salat', $vegetable, 0, Diet::VEGAN, [], true, 2);
        $i['tomaten'] = $make('tomaten', 'Tomaten', $vegetable, 0, Diet::VEGAN, [], true, 2);
        $i['zwiebeln'] = $make('zwiebeln', 'Zwiebeln', $vegetable, 0, Diet::VEGAN, [], true, 2);
        $i['rotkohl'] = $make('rotkohl', 'Rotkohl', $vegetable, 0, Diet::VEGAN);
        $i['gurken'] = $make('gurken', 'Gurken', $vegetable, 0, Diet::VEGAN);
        $i['peperoni'] = $make('peperoni', 'Peperoni', $vegetable, 0, Diet::VEGAN);
        $i['gemuese'] = $make('gemuese', 'Gegrilltes Gemüse', $vegetable, 50, Diet::VEGAN);
        $i['kimchi'] = $make('kimchi', 'Kimchi', $vegetable, 50, Diet::VEGAN, [], false, 3);

        $i['knoblauch'] = $make('knoblauch', 'Knoblauchsoße', $sauce, 0, Diet::VEGETARIAN, [Allergen::MILK]);
        $i['kraeuter'] = $make('kraeuter', 'Kräutersoße', $sauce, 0, Diet::VEGETARIAN, [Allergen::MILK]);
        $i['knoblauch_vegan'] = $make('knoblauch_vegan', 'Vegane Knoblauchsoße', $sauce, 0, Diet::VEGAN);
        $i['scharf'] = $make('scharf', 'Scharfe Soße', $sauce, 0, Diet::VEGAN);
        $i['ketchup'] = $make('ketchup', 'Ketchup', $sauce, 0, Diet::VEGAN, [], false, 3);
        $i['cacik'] = $make('cacik', 'Cacık', $sauce, 0, Diet::VEGETARIAN, [Allergen::MILK]);
        $i['hummus'] = $make('hummus', 'Hummus', $sauce, 30, Diet::VEGAN, [Allergen::SESAME]);
        $i['ajvar'] = $make('ajvar', 'Ajvar', $sauce, 0, Diet::VEGAN, [], false, 1);
        $i['harissa'] = $make('harissa', 'Harissa', $sauce, 0, Diet::VEGAN, [], false, 1);
        $i['baba_ganoush'] = $make('baba_ganoush', 'Baba Ganoush', $sauce, 30, Diet::VEGAN, [Allergen::SESAME], false, 1);
        $i['granatapfel'] = $make('granatapfel', 'Granatapfelsoße', $sauce, 30, Diet::VEGAN, [], false, 2);

        $i['feta'] = $make('feta', 'Feta', $extra, 80, Diet::VEGETARIAN, [Allergen::MILK]);
        $i['pommes'] = $make('pommes', 'Pommes im Döner', $extra, 100, Diet::VEGAN, [], false, 1);
        $i['roestzwiebeln'] = $make('roestzwiebeln', 'Röstzwiebeln', $extra, 30, Diet::VEGAN, [Allergen::GLUTEN]);
        $i['suesskartoffel'] = $make('suesskartoffel', 'Gebackene Süßkartoffel', $extra, 80, Diet::VEGAN, [], false, 2);
        $i['halloumi_fries'] = $make('halloumi_fries', 'Halloumi-Fries', $extra, 100, Diet::VEGETARIAN, [Allergen::MILK], false, 2);
        $i['pistazien'] = $make('pistazien', 'Pistazien-Crunch', $extra, 70, Diet::VEGAN, [Allergen::NUTS], false, 3);
        $i['oliven'] = $make('oliven', 'Oliven', $extra, 50, Diet::VEGAN, [], false, 1);
        $i['ananas'] = $make('ananas', 'Ananas', $extra, 50, Diet::VEGAN, [], false, 3);
        $i['nutella'] = $make('nutella', 'Nutella', $extra, 80, Diet::VEGETARIAN, [Allergen::MILK, Allergen::NUTS, Allergen::SOY], false, 6);
        // Gummy bears usually contain gelatine, which is why they count as MEAT here.
        $i['gummibaerchen'] = $make('gummibaerchen', 'Gummibärchen', $extra, 80, Diet::MEAT, [], false, 8);

        foreach ([$bread, $meat, $vegetable, $sauce, $extra] as $category) {
            $manager->persist($category);
        }
        foreach ($i as $ingredient) {
            $manager->persist($ingredient);
        }

        $presets = [
            ['klassik', 'Döner Klassik', ['tasche', 'kalb', 'knoblauch'], true],
            ['dueruem_haehnchen', 'Dürüm Hähnchen', ['dueruem', 'haehnchen', 'knoblauch'], true],
            ['falafel_vegetarisch', 'Falafel vegetarisch', ['tasche', 'falafel', 'knoblauch'], true],
            ['teller', 'Döner Teller', ['teller', 'kalb', 'knoblauch'], false],
            ['halloumi_dueruem', 'Halloumi Dürüm', ['dueruem', 'halloumi', 'cacik'], false],
            ['lahmacun_mix', 'Lahmacun Mix', ['lahmacun', 'mix', 'knoblauch'], false],
            ['vegan_jackfruit', 'Vegan Jackfruit', ['tasche', 'jackfruit', 'knoblauch_vegan'], false],
            ['tofu_dueruem', 'Räuchertofu Dürüm', ['dueruem', 'raeuchertofu', 'knoblauch_vegan'], false],
        ];
        foreach ($presets as $position => [$code, $name, $core, $bestseller]) {
            $product = new Product($code, $name, ProductType::DOENER, 0, [], $position + 1);
            $product->setBestseller($bestseller);
            $product->setImagePath(self::demoImage($code));
            foreach ([...$core, 'salat', 'tomaten', 'zwiebeln'] as $ingredientCode) {
                $product->addDefaultIngredient($i[$ingredientCode]);
            }
            $manager->persist($product);
        }

        $drinks = [
            ['ayran', 'Ayran', 220, [Allergen::MILK], Diet::VEGETARIAN],
            ['cola', 'Cola', 250, [], Diet::VEGAN],
            ['zitronenlimo', 'Zitronenlimo', 250, [], Diet::VEGAN],
            ['wasser', 'Wasser', 200, [], Diet::VEGAN],
            ['apfelschorle', 'Apfelschorle', 250, [], Diet::VEGAN],
            ['tee', 'Türkischer Tee', 150, [], Diet::VEGAN],
            ['cola_turka', 'Cola Turka', 300, [], Diet::VEGAN],
            ['salgam', 'Şalgam', 250, [], Diet::VEGAN],
            ['ayran_pflanzlich', 'Ayran auf Pflanzenbasis', 250, [Allergen::SOY], Diet::VEGAN],
            ['minz_limonade', 'Minz-Limonade', 280, [], Diet::VEGAN],
        ];
        foreach ($drinks as $position => [$code, $name, $price, $allergens, $diet]) {
            $drink = new Product($code, $name, ProductType::DRINK, $price, $allergens, $position + 1, $diet);
            $drink->setImagePath(self::demoImage($code));
            $manager->persist($drink);
        }

        $manager->flush();
    }
}
