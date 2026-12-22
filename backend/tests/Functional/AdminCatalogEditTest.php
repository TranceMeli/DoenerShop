<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Ingredient;
use App\Entity\Product;
use App\Tests\Support\DatabaseWebTestCase;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Creating and deleting ingredients and handling images in the admin area.
 */
final class AdminCatalogEditTest extends DatabaseWebTestCase
{
    // A valid 1x1 PNG
    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

    private string $uploadDir;

    protected function setUp(): void
    {
        parent::setUp();
        $dir = static::getContainer()->getParameter('app.upload_dir');
        self::assertIsString($dir);
        $this->uploadDir = $dir;
        $this->clearUploads();
    }

    protected function tearDown(): void
    {
        $this->clearUploads();
        parent::tearDown();
    }

    private function clearUploads(): void
    {
        foreach (glob($this->uploadDir.'/*') ?: [] as $file) {
            @unlink($file);
        }
    }

    /**
     * @param array<string, mixed>|null $body
     *
     * @return array<mixed>
     */
    private function call(string $method, string $uri, ?string $token, ?array $body = null): array
    {
        $server = ['CONTENT_TYPE' => 'application/json'];
        if (null !== $token) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer '.$token;
        }
        $this->client->request($method, $uri, server: $server, content: null === $body ? null : json_encode($body, \JSON_THROW_ON_ERROR));
        $content = (string) $this->client->getResponse()->getContent();

        /** @var array<mixed> $data */
        $data = '' === $content ? [] : json_decode($content, true, 512, \JSON_THROW_ON_ERROR);

        return $data;
    }

    /**
     * @return array<mixed>
     */
    private function upload(string $uri, string $token, string $bytes, string $clientName = 'photo.png'): array
    {
        $path = tempnam(sys_get_temp_dir(), 'img');
        file_put_contents($path, $bytes);
        $file = new UploadedFile($path, $clientName, null, null, true);
        $this->client->request('POST', $uri, files: ['image' => $file], server: ['HTTP_AUTHORIZATION' => 'Bearer '.$token]);

        /** @var array<mixed> $data */
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);

        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    private function firstOptionalCategory(string $token): array
    {
        $catalog = $this->call('GET', '/api/admin/catalog', $token);
        /** @var list<array<string, mixed>> $categories */
        $categories = $catalog['categories'];

        return $categories[0];
    }

    /**
     * @return array<string, mixed>
     */
    private function create(string $token, int $categoryId, string $name = 'Rotkohl'): array
    {
        return $this->call('POST', "/api/admin/categories/$categoryId/ingredients", $token, [
            'name' => $name,
            'priceCents' => 50,
            'diet' => 'VEGAN',
            'crimePoints' => 2,
        ]);
    }

    public function testCreatingAnIngredientAppendsItToTheCategory(): void
    {
        $token = $this->loginAs('admin@example.test');
        $category = $this->firstOptionalCategory($token);
        /** @var list<mixed> $before */
        $before = $category['ingredients'];

        $created = $this->create($token, (int) $category['id'], 'Rotkohl Süß');
        self::assertResponseStatusCodeSame(201);
        self::assertSame('rotkohl-suess', $created['code']);
        self::assertSame(50, $created['priceCents']);
        self::assertSame('VEGAN', $created['diet']);
        self::assertFalse($created['classic']);
        self::assertNull($created['imagePath']);

        $after = $this->firstOptionalCategory($token);
        /** @var list<array<string, mixed>> $ingredients */
        $ingredients = $after['ingredients'];
        self::assertCount(\count($before) + 1, $ingredients);
        $last = end($ingredients);
        self::assertIsArray($last);
        self::assertSame($created['id'], $last['id']);

        // the new ingredient shows up in the public menu
        $menu = $this->getJson('/api/menu');
        self::assertStringContainsString('Rotkohl Süß', (string) json_encode($menu, \JSON_UNESCAPED_UNICODE));
    }

    public function testTheCodeStaysUniqueForEqualNames(): void
    {
        $token = $this->loginAs('admin@example.test');
        $categoryId = (int) $this->firstOptionalCategory($token)['id'];

        $first = $this->create($token, $categoryId, 'Zimtsauce');
        $second = $this->create($token, $categoryId, 'Zimtsauce');

        self::assertSame('zimtsauce', $first['code']);
        self::assertSame('zimtsauce-2', $second['code']);
    }

    public function testCreatingNeedsNamePriceAndDiet(): void
    {
        $token = $this->loginAs('admin@example.test');
        $categoryId = (int) $this->firstOptionalCategory($token)['id'];

        $data = $this->call('POST', "/api/admin/categories/$categoryId/ingredients", $token, ['name' => 'Ohne Diaet']);

        self::assertResponseStatusCodeSame(422);
        self::assertSame([['code' => 'missing_field', 'field' => 'priceCents'], ['code' => 'missing_field', 'field' => 'diet']], $data['violations']);
    }

    public function testCreatingRejectsInvalidValuesAndUnknownCategories(): void
    {
        $token = $this->loginAs('admin@example.test');
        $categoryId = (int) $this->firstOptionalCategory($token)['id'];

        $this->call('POST', "/api/admin/categories/$categoryId/ingredients", $token, ['name' => ' ', 'priceCents' => -1, 'diet' => 'FISH']);
        self::assertResponseStatusCodeSame(422);

        $this->create($token, 99999);
        self::assertResponseStatusCodeSame(404);
    }

    public function testStaffWithoutAdminRoleCannotEditTheCatalog(): void
    {
        $token = $this->loginAs('kitchen@example.test');

        $this->call('POST', '/api/admin/categories/1/ingredients', $token, ['name' => 'X', 'priceCents' => 1, 'diet' => 'VEGAN']);
        self::assertResponseStatusCodeSame(403);
        $this->call('DELETE', '/api/admin/ingredients/1', $token);
        self::assertResponseStatusCodeSame(403);
        $this->upload('/api/admin/ingredients/1/image', $token, (string) base64_decode(self::PNG, true));
        self::assertResponseStatusCodeSame(403);
    }

    public function testAnUnusedIngredientCanBeDeleted(): void
    {
        $token = $this->loginAs('admin@example.test');
        $created = $this->create($token, (int) $this->firstOptionalCategory($token)['id']);

        $this->call('DELETE', '/api/admin/ingredients/'.$created['id'], $token);
        self::assertResponseStatusCodeSame(204);

        $ids = array_column((array) $this->firstOptionalCategory($token)['ingredients'], 'id');
        self::assertNotContains($created['id'], $ids);
        $this->call('DELETE', '/api/admin/ingredients/'.$created['id'], $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testAnIngredientOfAPresetCannotBeDeleted(): void
    {
        $token = $this->loginAs('admin@example.test');
        $used = null;
        foreach ($this->entityManager()->getRepository(Product::class)->findAll() as $product) {
            $first = $product->getDefaultIngredients()->first();
            if ($first instanceof Ingredient) {
                $used = $first;
                break;
            }
        }
        self::assertInstanceOf(Ingredient::class, $used);

        $data = $this->call('DELETE', '/api/admin/ingredients/'.$used->getId(), $token);

        self::assertResponseStatusCodeSame(409);
        self::assertSame('conflict', $data['code']);
        self::assertSame('used_by_preset', $data['reason']);
    }

    public function testARequiredCategoryNeverEndsUpEmpty(): void
    {
        $token = $this->loginAs('admin@example.test');
        $catalog = $this->call('GET', '/api/admin/catalog', $token);
        $em = $this->entityManager();
        $ids = [];
        foreach ($em->getRepository(Ingredient::class)->findAll() as $ingredient) {
            if ($ingredient->getCategory()->isRequired()) {
                $ids[$ingredient->getCategory()->getId()][] = $ingredient->getId();
            }
        }
        self::assertNotEmpty($ids);
        self::assertNotEmpty($catalog['categories']);
        $categoryId = array_key_first($ids);

        $refused = 0;
        foreach ($ids[$categoryId] as $id) {
            $this->call('DELETE', '/api/admin/ingredients/'.$id, $token);
            if (409 === $this->client->getResponse()->getStatusCode()) {
                ++$refused;
            }
        }

        $left = $this->entityManager()->getRepository(Ingredient::class)->count(['category' => $categoryId]);
        self::assertGreaterThanOrEqual(1, $left);
        self::assertGreaterThanOrEqual(1, $refused);
    }

    public function testUploadStoresARandomlyNamedImageAndReplacingRemovesTheOldOne(): void
    {
        $token = $this->loginAs('admin@example.test');
        $created = $this->create($token, (int) $this->firstOptionalCategory($token)['id']);
        $uri = '/api/admin/ingredients/'.$created['id'].'/image';
        $png = (string) base64_decode(self::PNG, true);

        $first = $this->upload($uri, $token, $png, '../../evil.php');
        self::assertResponseIsSuccessful();
        self::assertMatchesRegularExpression('#^/uploads/[0-9a-f]{32}\.png$#', (string) $first['imagePath']);
        $firstFile = $this->uploadDir.'/'.basename((string) $first['imagePath']);
        self::assertFileExists($firstFile);

        $second = $this->upload($uri, $token, $png);
        self::assertNotSame($first['imagePath'], $second['imagePath']);
        self::assertFileDoesNotExist($firstFile);
        self::assertFileExists($this->uploadDir.'/'.basename((string) $second['imagePath']));

        $removed = $this->call('DELETE', $uri, $token);
        self::assertNull($removed['imagePath']);
        self::assertSame([], glob($this->uploadDir.'/*') ?: []);
    }

    public function testDeletingAnIngredientRemovesItsImageFile(): void
    {
        $token = $this->loginAs('admin@example.test');
        $created = $this->create($token, (int) $this->firstOptionalCategory($token)['id']);
        $this->upload('/api/admin/ingredients/'.$created['id'].'/image', $token, (string) base64_decode(self::PNG, true));
        self::assertCount(1, glob($this->uploadDir.'/*') ?: []);

        $this->call('DELETE', '/api/admin/ingredients/'.$created['id'], $token);

        self::assertResponseStatusCodeSame(204);
        self::assertSame([], glob($this->uploadDir.'/*') ?: []);
    }

    public function testProductImagesWork(): void
    {
        $token = $this->loginAs('admin@example.test');
        $catalog = $this->call('GET', '/api/admin/catalog', $token);
        /** @var list<array<string, mixed>> $products */
        $products = $catalog['products'];

        $data = $this->upload('/api/admin/products/'.$products[0]['id'].'/image', $token, (string) base64_decode(self::PNG, true));

        self::assertResponseIsSuccessful();
        self::assertMatchesRegularExpression('#^/uploads/[0-9a-f]{32}\.png$#', (string) $data['imagePath']);
        $menu = json_encode($this->getJson('/api/menu'), \JSON_THROW_ON_ERROR);
        self::assertStringContainsString(str_replace('/', '\/', (string) $data['imagePath']), $menu);
    }

    public function testOnlyRealImagesAreAccepted(): void
    {
        $token = $this->loginAs('admin@example.test');
        $created = $this->create($token, (int) $this->firstOptionalCategory($token)['id']);
        $uri = '/api/admin/ingredients/'.$created['id'].'/image';

        // a script and an svg with a script, both under an image name
        $data = $this->upload($uri, $token, '<?php echo 1;', 'shell.png');
        self::assertResponseStatusCodeSame(422);
        self::assertSame('image_type_not_allowed', $data['violations'][0]['code']);

        $this->upload($uri, $token, '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'x.png');
        self::assertResponseStatusCodeSame(422);

        // the PNG signature alone is not a valid image
        $this->upload($uri, $token, "\x89PNG\r\n\x1a\nnot really", 'fake.png');
        self::assertResponseStatusCodeSame(422);

        // too large
        $this->upload($uri, $token, (string) base64_decode(self::PNG, true).str_repeat('0', 1_048_577), 'big.png');
        self::assertResponseStatusCodeSame(422);

        // no file at all
        $this->client->request('POST', $uri, server: ['HTTP_AUTHORIZATION' => 'Bearer '.$token]);
        self::assertResponseStatusCodeSame(422);

        self::assertSame([], glob($this->uploadDir.'/*') ?: []);
    }

    public function testAllergensOfAnIngredientCanBeChanged(): void
    {
        $token = $this->loginAs('admin@example.test');
        $created = $this->create($token, (int) $this->firstOptionalCategory($token)['id']);
        $uri = '/api/admin/ingredients/'.$created['id'];

        $data = $this->call('PATCH', $uri, $token, ['allergens' => ['MILK', 'SESAME', 'MILK']]);
        self::assertResponseIsSuccessful();
        self::assertSame(['MILK', 'SESAME'], $data['allergens']);

        $menu = json_encode($this->getJson('/api/menu'), \JSON_THROW_ON_ERROR);
        self::assertStringContainsString('"allergens":["MILK","SESAME"]', $menu);

        $this->call('PATCH', $uri, $token, ['allergens' => ['PIXIE_DUST']]);
        self::assertResponseStatusCodeSame(422);

        $data = $this->call('PATCH', $uri, $token, ['allergens' => []]);
        self::assertSame([], $data['allergens']);
    }
}
