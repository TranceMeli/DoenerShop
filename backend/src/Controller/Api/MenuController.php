<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Service\MenuProvider;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

final readonly class MenuController
{
    public function __construct(private MenuProvider $menu)
    {
    }

    #[OA\Get(summary: 'Menu with categories, ingredients, presets and drinks. Prices in cents.', tags: ['Menu'], responses: [new OA\Response(response: 200, description: 'The current menu')])]
    #[Route('/api/menu', name: 'api_menu', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        return new JsonResponse($this->menu->getMenu());
    }
}
