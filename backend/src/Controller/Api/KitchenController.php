<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Dto\KitchenOrderDto;
use App\Entity\Order;
use App\Enum\OrderStatus;
use App\Enum\PaymentMethod;
use App\Enum\PaymentStatus;
use App\Repository\OrderRepository;
use App\Service\OrderStatusMachine;
use Doctrine\ORM\EntityManagerInterface;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Kitchen board. Access is limited to ROLE_KITCHEN (and ROLE_ADMIN) by the firewall.
 */
final readonly class KitchenController
{
    private const HANDED_OUT_WINDOW = '-2 hours';

    public function __construct(
        private OrderRepository $orders,
        private OrderStatusMachine $machine,
        private EntityManagerInterface $em,
    ) {
    }

    #[OA\Get(summary: 'Open orders and orders handed out in the last two hours. Needs ROLE_KITCHEN.', tags: ['Kitchen'], security: [['Bearer' => []]], responses: [new OA\Response(response: 200, description: 'The kitchen board'), new OA\Response(response: 401, description: 'Not logged in'), new OA\Response(response: 403, description: 'Role missing')])]
    #[Route('/api/kitchen/orders', name: 'api_kitchen_orders', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $orders = $this->orders->findForKitchen(new \DateTimeImmutable(self::HANDED_OUT_WINDOW));

        return new JsonResponse(array_map(KitchenOrderDto::fromOrder(...), $orders));
    }

    #[OA\Post(summary: 'Moves an order one step forward or back, or cancels it. Needs ROLE_KITCHEN.', tags: ['Kitchen'], security: [['Bearer' => []]], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['status' => 'IN_PROGRESS'])), responses: [new OA\Response(response: 200, description: 'The updated order'), new OA\Response(response: 404, description: 'Unknown order'), new OA\Response(response: 409, description: 'This status change is not allowed')])]
    #[Route('/api/kitchen/orders/{id}/status', name: 'api_kitchen_order_status', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function changeStatus(int $id, Request $request): JsonResponse
    {
        $order = $this->orders->find($id);
        if (!$order instanceof Order) {
            throw new NotFoundHttpException();
        }

        $data = json_decode($request->getContent(), true);
        $target = \is_array($data) && \is_string($data['status'] ?? null) ? OrderStatus::tryFrom($data['status']) : null;
        if (null === $target) {
            throw new BadRequestHttpException();
        }

        if (!$this->machine->canTransition($order->getStatus(), $target)) {
            return new JsonResponse(
                ['code' => 'invalid_transition', 'message' => 'This status change is not allowed.'],
                Response::HTTP_CONFLICT,
            );
        }

        $previous = $order->getStatus();
        $order->setStatus($target);
        // Cash is collected at the counter, so handing the order out marks it as paid. An undo reverts that.
        if (PaymentMethod::CASH === $order->getPaymentMethod()) {
            if (OrderStatus::HANDED_OUT === $target) {
                $order->setPaymentStatus(PaymentStatus::PAID);
            } elseif (OrderStatus::HANDED_OUT === $previous) {
                $order->setPaymentStatus(PaymentStatus::PENDING);
            }
        }
        $this->em->flush();

        return new JsonResponse(KitchenOrderDto::fromOrder($order));
    }
}
