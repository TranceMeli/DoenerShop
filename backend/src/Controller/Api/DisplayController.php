<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Enum\OrderStatus;
use App\Repository\OrderRepository;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Public data for the pickup display. Only pickup numbers are exposed, nothing about the orders.
 */
final readonly class DisplayController
{
    public function __construct(private OrderRepository $orders)
    {
    }

    #[OA\Get(summary: 'Pickup numbers that are being prepared or ready. Public, numbers only.', tags: ['Display'], responses: [new OA\Response(response: 200, description: 'Numbers grouped by status')])]
    #[Route('/api/display', name: 'api_display', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        $preparing = [];
        $ready = [];
        foreach ($this->orders->findDisplayRows() as $row) {
            if (null === $row['pickupNumber']) {
                continue;
            }
            if (OrderStatus::READY === $row['status']) {
                $ready[] = $row['pickupNumber'];
            } else {
                $preparing[] = $row['pickupNumber'];
            }
        }

        return new JsonResponse(['preparing' => $preparing, 'ready' => $ready]);
    }
}
