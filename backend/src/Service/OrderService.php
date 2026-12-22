<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\PlaceOrderItem;
use App\Dto\PlaceOrderRequest;
use App\Entity\Category;
use App\Entity\Order;
use App\Entity\OrderItem;
use App\Enum\PaymentMethod;
use App\Enum\PaymentStatus;
use App\Exception\InvalidConfigurationException;
use App\Exception\PaymentFailedException;
use App\Repository\CategoryRepository;
use App\Repository\OrderRepository;
use App\Repository\ProductRepository;
use App\Service\Payment\PaymentGateway;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Places an order. Prices, crime scores and the pickup number are always calculated here, never
 * taken from the client. A declined card payment leaves nothing behind in the database.
 */
final readonly class OrderService
{
    public function __construct(
        private CategoryRepository $categories,
        private ProductRepository $products,
        private OrderRepository $orders,
        private PriceCalculator $prices,
        private CrimeScoreCalculator $crime,
        private PickupNumberGenerator $pickupNumbers,
        private PaymentGateway $gateway,
        private EntityManagerInterface $em,
    ) {
    }

    /**
     * @throws InvalidConfigurationException
     * @throws PaymentFailedException
     */
    public function place(PlaceOrderRequest $request): Order
    {
        $categories = $this->categories->findAllWithIngredients();
        $order = new Order($request->serviceType);
        $order->setPaymentMethod($request->paymentMethod);

        foreach ($request->items as $item) {
            $order->addItem($this->buildItem($order, $item, $categories));
        }

        if (PaymentMethod::CARD === $request->paymentMethod) {
            $result = $this->gateway->charge($order->getTotalCents(), (string) $request->paymentToken);
            if (!$result->success) {
                throw new PaymentFailedException($result->failureCode ?? 'payment_failed');
            }
            $order->setPaymentStatus(PaymentStatus::PAID);
        }

        $order->setPickupNumber(
            $this->pickupNumbers->next($this->orders->findLatestPickupNumber(), $this->orders->findOpenPickupNumbers()),
        );

        $this->em->persist($order);
        $this->em->flush();

        return $order;
    }

    /**
     * @param list<Category> $categories
     */
    private function buildItem(Order $order, PlaceOrderItem $item, array $categories): OrderItem
    {
        if ('drink' === $item->type) {
            $drink = null === $item->productId ? null : $this->products->find($item->productId);
            if (null === $drink) {
                throw new InvalidConfigurationException([['code' => 'unknown_product']]);
            }

            return new OrderItem($order, $drink->getName(), 1, $this->prices->calculateDrink($drink), [
                'productId' => $drink->getId(),
            ]);
        }

        $price = $this->prices->calculateDoener($categories, $item->ingredientIds);
        $offenses = $this->crime->offenses($categories, $item->ingredientIds);

        return new OrderItem($order, $this->doenerName($item), 1, $price, [
            'productId' => $item->productId,
            'ingredients' => $this->ingredientSnapshot($categories, $item->ingredientIds),
            // a snapshot like the ingredients, so later changes of the points do not rewrite old orders
            'offenses' => $offenses,
        ], array_sum(array_column($offenses, 'points')));
    }

    private function doenerName(PlaceOrderItem $item): string
    {
        $product = null === $item->productId ? null : $this->products->find($item->productId);
        if (null === $product) {
            return 'Custom doener';
        }

        $defaults = [];
        foreach ($product->getDefaultIngredients() as $ingredient) {
            $defaults[] = (int) $ingredient->getId();
        }
        $chosen = $item->ingredientIds;
        sort($defaults);
        sort($chosen);

        return $defaults === $chosen ? $product->getName() : 'Custom doener';
    }

    /**
     * @param list<Category> $categories
     * @param list<int>      $ingredientIds
     *
     * @return list<array{id: int, code: string, name: string, priceCents: int}>
     */
    private function ingredientSnapshot(array $categories, array $ingredientIds): array
    {
        $snapshot = [];
        foreach ($categories as $category) {
            foreach ($category->getIngredients() as $ingredient) {
                if (\in_array($ingredient->getId(), $ingredientIds, true)) {
                    $snapshot[] = [
                        'id' => (int) $ingredient->getId(),
                        'code' => $ingredient->getCode(),
                        'name' => $ingredient->getName(),
                        'priceCents' => $ingredient->getPriceCents(),
                    ];
                }
            }
        }

        return $snapshot;
    }
}
