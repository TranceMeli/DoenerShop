<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Category;
use App\Entity\Ingredient;
use App\Entity\Product;
use App\Exception\InvalidConfigurationException;
use App\Repository\CategoryRepository;
use App\Repository\IngredientRepository;
use App\Repository\OrderRepository;
use App\Repository\ProductRepository;
use App\Service\CatalogEditor;
use App\Service\ImageStorage;
use Doctrine\ORM\EntityManagerInterface;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Catalog management and statistics. Access is limited to ROLE_ADMIN by the firewall.
 */
final readonly class AdminController
{
    public function __construct(
        private CategoryRepository $categories,
        private IngredientRepository $ingredients,
        private ProductRepository $products,
        private OrderRepository $orders,
        private CatalogEditor $editor,
        private ImageStorage $images,
        private EntityManagerInterface $em,
    ) {
    }

    #[OA\Get(summary: 'All categories, ingredients and products including inactive ones. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The catalog'), new OA\Response(response: 401, description: 'Not logged in'), new OA\Response(response: 403, description: 'Role missing')])]
    #[Route('/api/admin/catalog', name: 'api_admin_catalog', methods: ['GET'])]
    public function catalog(): JsonResponse
    {
        $categories = [];
        foreach ($this->categories->findAllWithIngredients() as $category) {
            $categories[] = $this->categoryData($category, true);
        }

        return new JsonResponse([
            'categories' => $categories,
            'products' => array_map($this->productData(...), $this->products->findBy([], ['sortOrder' => 'ASC', 'id' => 'ASC'])),
        ]);
    }

    #[OA\Patch(summary: 'Changes fields of an ingredient. All fields are validated before anything is saved. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['priceCents' => 700, 'soldOut' => false])), responses: [new OA\Response(response: 200, description: 'The updated ingredient'), new OA\Response(response: 404, description: 'Unknown ingredient'), new OA\Response(response: 422, description: 'Invalid change')])]
    #[Route('/api/admin/ingredients/{id}', name: 'api_admin_ingredient_update', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateIngredient(int $id, Request $request): JsonResponse
    {
        $ingredient = $this->ingredients->find($id);
        if (!$ingredient instanceof Ingredient) {
            throw new NotFoundHttpException();
        }
        $this->editor->updateIngredient($ingredient, $this->body($request));
        $this->em->flush();

        return new JsonResponse($this->ingredientData($ingredient));
    }

    #[OA\Patch(summary: 'Changes fields of a product. The price of a doener cannot be changed. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['bestseller' => true])), responses: [new OA\Response(response: 200, description: 'The updated product'), new OA\Response(response: 404, description: 'Unknown product'), new OA\Response(response: 422, description: 'Invalid change')])]
    #[Route('/api/admin/products/{id}', name: 'api_admin_product_update', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateProduct(int $id, Request $request): JsonResponse
    {
        $product = $this->products->find($id);
        if (!$product instanceof Product) {
            throw new NotFoundHttpException();
        }
        $this->editor->updateProduct($product, $this->body($request));
        $this->em->flush();

        return new JsonResponse($this->productData($product));
    }

    #[OA\Patch(summary: 'Changes the name or the empty category crime points. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['emptyCrimePoints' => 8])), responses: [new OA\Response(response: 200, description: 'The updated category'), new OA\Response(response: 404, description: 'Unknown category'), new OA\Response(response: 422, description: 'Invalid change')])]
    #[Route('/api/admin/categories/{id}', name: 'api_admin_category_update', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateCategory(int $id, Request $request): JsonResponse
    {
        $category = $this->categories->find($id);
        if (!$category instanceof Category) {
            throw new NotFoundHttpException();
        }
        $this->editor->updateCategory($category, $this->body($request));
        $this->em->flush();

        return new JsonResponse($this->categoryData($category, false));
    }

    #[OA\Post(summary: 'Creates an ingredient at the end of a category. Name, priceCents and diet are required. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['name' => 'Rotkohl', 'priceCents' => 50, 'diet' => 'VEGAN', 'crimePoints' => 0])), responses: [new OA\Response(response: 201, description: 'The new ingredient'), new OA\Response(response: 404, description: 'Unknown category'), new OA\Response(response: 422, description: 'Invalid data')])]
    #[Route('/api/admin/categories/{id}/ingredients', name: 'api_admin_ingredient_create', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function createIngredient(int $id, Request $request): JsonResponse
    {
        $category = $this->categories->find($id);
        if (!$category instanceof Category) {
            throw new NotFoundHttpException();
        }
        $ingredient = $this->editor->createIngredient($category, $this->body($request));
        $this->em->persist($ingredient);
        $this->em->flush();

        return new JsonResponse($this->ingredientData($ingredient), Response::HTTP_CREATED);
    }

    #[OA\Delete(summary: 'Deletes an ingredient. Refused with 409 while a preset uses it or when it is the last one of a required category. Past orders are not affected. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 204, description: 'Deleted'), new OA\Response(response: 404, description: 'Unknown ingredient'), new OA\Response(response: 409, description: 'Still in use')])]
    #[Route('/api/admin/ingredients/{id}', name: 'api_admin_ingredient_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function deleteIngredient(int $id): Response
    {
        $ingredient = $this->ingredients->find($id);
        if (!$ingredient instanceof Ingredient) {
            throw new NotFoundHttpException();
        }
        $this->editor->assertDeletable($ingredient);
        $image = $ingredient->getImagePath();
        $this->em->remove($ingredient);
        $this->em->flush();
        $this->images->remove($image);

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    #[OA\Post(summary: 'Uploads or replaces the image of an ingredient as multipart field image. PNG, JPEG or WebP up to 1 MB. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The updated ingredient'), new OA\Response(response: 404, description: 'Unknown ingredient'), new OA\Response(response: 422, description: 'Invalid image')])]
    #[Route('/api/admin/ingredients/{id}/image', name: 'api_admin_ingredient_image', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function uploadIngredientImage(int $id, Request $request): JsonResponse
    {
        $ingredient = $this->ingredients->find($id);
        if (!$ingredient instanceof Ingredient) {
            throw new NotFoundHttpException();
        }
        $old = $ingredient->getImagePath();
        $ingredient->setImagePath($this->images->store($this->upload($request)));
        $this->em->flush();
        $this->images->remove($old);

        return new JsonResponse($this->ingredientData($ingredient));
    }

    #[OA\Delete(summary: 'Removes the image of an ingredient. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The updated ingredient'), new OA\Response(response: 404, description: 'Unknown ingredient')])]
    #[Route('/api/admin/ingredients/{id}/image', name: 'api_admin_ingredient_image_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function deleteIngredientImage(int $id): JsonResponse
    {
        $ingredient = $this->ingredients->find($id);
        if (!$ingredient instanceof Ingredient) {
            throw new NotFoundHttpException();
        }
        $old = $ingredient->getImagePath();
        $ingredient->setImagePath(null);
        $this->em->flush();
        $this->images->remove($old);

        return new JsonResponse($this->ingredientData($ingredient));
    }

    #[OA\Post(summary: 'Uploads or replaces the image of a product as multipart field image. PNG, JPEG or WebP up to 1 MB. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The updated product'), new OA\Response(response: 404, description: 'Unknown product'), new OA\Response(response: 422, description: 'Invalid image')])]
    #[Route('/api/admin/products/{id}/image', name: 'api_admin_product_image', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function uploadProductImage(int $id, Request $request): JsonResponse
    {
        $product = $this->products->find($id);
        if (!$product instanceof Product) {
            throw new NotFoundHttpException();
        }
        $old = $product->getImagePath();
        $product->setImagePath($this->images->store($this->upload($request)));
        $this->em->flush();
        $this->images->remove($old);

        return new JsonResponse($this->productData($product));
    }

    #[OA\Delete(summary: 'Removes the image of a product. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The updated product'), new OA\Response(response: 404, description: 'Unknown product')])]
    #[Route('/api/admin/products/{id}/image', name: 'api_admin_product_image_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function deleteProductImage(int $id): JsonResponse
    {
        $product = $this->products->find($id);
        if (!$product instanceof Product) {
            throw new NotFoundHttpException();
        }
        $old = $product->getImagePath();
        $product->setImagePath(null);
        $this->em->flush();
        $this->images->remove($old);

        return new JsonResponse($this->productData($product));
    }

    #[OA\Get(summary: 'Order counts, paid revenue, best sellers and the highest crime score. Needs ROLE_ADMIN.', tags: ['Admin'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The statistics')])]
    #[Route('/api/admin/stats', name: 'api_admin_stats', methods: ['GET'])]
    public function stats(): JsonResponse
    {
        return new JsonResponse([
            'ordersByStatus' => $this->orders->countByStatus(),
            'paidRevenueCents' => $this->orders->paidRevenueCents(),
            'topItems' => $this->orders->topItems(5),
            'maxCrimeScore' => $this->orders->maxCrimeScore(),
        ]);
    }

    private function upload(Request $request): ?UploadedFile
    {
        $file = $request->files->get('image');

        return $file instanceof UploadedFile ? $file : null;
    }

    /**
     * @return array<mixed>
     */
    private function body(Request $request): array
    {
        try {
            $data = json_decode($request->getContent(), true, 16, \JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new InvalidConfigurationException([['code' => 'invalid_json']]);
        }
        if (!\is_array($data)) {
            throw new InvalidConfigurationException([['code' => 'invalid_json']]);
        }

        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    private function categoryData(Category $category, bool $withIngredients): array
    {
        $data = [
            'id' => $category->getId(),
            'code' => $category->getCode(),
            'name' => $category->getName(),
            'emptyCrimePoints' => $category->getEmptyCrimePoints(),
        ];
        if ($withIngredients) {
            $data['ingredients'] = array_map($this->ingredientData(...), $category->getIngredients()->toArray());
        }

        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    private function ingredientData(Ingredient $ingredient): array
    {
        return [
            'id' => $ingredient->getId(),
            'code' => $ingredient->getCode(),
            'name' => $ingredient->getName(),
            'priceCents' => $ingredient->getPriceCents(),
            'active' => $ingredient->isActive(),
            'soldOut' => $ingredient->isSoldOut(),
            'classic' => $ingredient->isClassic(),
            'crimePoints' => $ingredient->getCrimePoints(),
            'diet' => $ingredient->getDiet()->value,
            'allergens' => array_map(static fn ($a): string => $a->value, $ingredient->getAllergens()),
            'imagePath' => $ingredient->getImagePath(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function productData(Product $product): array
    {
        return [
            'id' => $product->getId(),
            'code' => $product->getCode(),
            'name' => $product->getName(),
            'type' => $product->getType()->value,
            'basePriceCents' => $product->getBasePriceCents(),
            'active' => $product->isActive(),
            'soldOut' => $product->isSoldOut(),
            'bestseller' => $product->isBestseller(),
            'imagePath' => $product->getImagePath(),
        ];
    }
}
