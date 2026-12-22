<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Exception\CatalogConflictException;
use App\Exception\InvalidConfigurationException;
use App\Exception\PaymentFailedException;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Renders every error below /api in one format: code, message and optional violations.
 */
final class ApiExceptionSubscriber implements EventSubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::EXCEPTION => 'onException'];
    }

    public function onException(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }

        $exception = $event->getThrowable();

        if ($exception instanceof InvalidConfigurationException) {
            $event->setResponse(new JsonResponse([
                'code' => 'invalid_configuration',
                'message' => $exception->getMessage(),
                'violations' => $exception->getViolations(),
            ], Response::HTTP_UNPROCESSABLE_ENTITY));

            return;
        }

        if ($exception instanceof CatalogConflictException) {
            $event->setResponse(new JsonResponse([
                'code' => 'conflict',
                'message' => $exception->getMessage(),
                'reason' => $exception->getReason(),
            ], Response::HTTP_CONFLICT));

            return;
        }

        if ($exception instanceof PaymentFailedException) {
            $event->setResponse(new JsonResponse([
                'code' => 'payment_failed',
                'message' => $exception->getMessage(),
                'reason' => $exception->getFailureCode(),
            ], Response::HTTP_PAYMENT_REQUIRED));

            return;
        }

        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();
            $event->setResponse(new JsonResponse([
                'code' => 'http_'.$status,
                'message' => Response::$statusTexts[$status] ?? 'Error',
            ], $status, $exception->getHeaders()));
        }
    }
}
