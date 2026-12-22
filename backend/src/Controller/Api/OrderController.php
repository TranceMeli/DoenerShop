<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Dto\OrderDto;
use App\Dto\PlaceOrderRequest;
use App\Exception\InvalidConfigurationException;
use App\Service\OrderService;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final readonly class OrderController
{
    public function __construct(private OrderService $orders)
    {
    }

    #[OA\Post(summary: 'Places an order. The server calculates prices, crime scores and the pickup number. Card payments need a test token.', tags: ['Orders'], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['serviceType' => 'TAKEAWAY', 'paymentMethod' => 'CARD', 'paymentToken' => 'tok_visa', 'items' => [['type' => 'drink', 'productId' => 19], ['type' => 'doener', 'productId' => 12, 'ingredientIds' => [1, 2, 3]]]])), responses: [new OA\Response(response: 201, description: 'The order was accepted'), new OA\Response(response: 402, description: 'The card was declined, nothing was stored'), new OA\Response(response: 422, description: 'The order is invalid')])]
    #[Route('/api/orders', name: 'api_orders_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        try {
            $data = json_decode($request->getContent(), true, 16, \JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new InvalidConfigurationException([['code' => 'invalid_json']]);
        }
        if (!\is_array($data)) {
            throw new InvalidConfigurationException([['code' => 'invalid_json']]);
        }

        $order = $this->orders->place(PlaceOrderRequest::fromArray($data));

        return new JsonResponse(OrderDto::fromOrder($order), Response::HTTP_CREATED);
    }
}
