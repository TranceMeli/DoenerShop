<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Repository\UserRepository;
use App\Security\JwtService;
use OpenApi\Attributes as OA;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;

final readonly class AuthController
{
    public function __construct(
        private UserRepository $users,
        private UserPasswordHasherInterface $hasher,
        private JwtService $jwt,
        #[Autowire(service: 'limiter.login')]
        private RateLimiterFactory $loginLimiter,
    ) {
    }

    #[OA\Post(summary: 'Logs in a staff user and returns a bearer token. At most 5 attempts per minute.', tags: ['Auth'], requestBody: new OA\RequestBody(content: new OA\JsonContent(example: ['email' => 'kitchen@example.test', 'password' => '...'])), responses: [new OA\Response(response: 200, description: 'Token and roles'), new OA\Response(response: 401, description: 'Wrong credentials'), new OA\Response(response: 429, description: 'Too many attempts')])]
    #[Route('/api/auth/login', name: 'api_auth_login', methods: ['POST'])]
    public function login(Request $request): JsonResponse
    {
        $limiter = $this->loginLimiter->create($request->getClientIp() ?? 'unknown');
        $limit = $limiter->consume();
        if (!$limit->isAccepted()) {
            return new JsonResponse(
                ['code' => 'too_many_attempts', 'message' => 'Too many login attempts. Please wait a minute.'],
                Response::HTTP_TOO_MANY_REQUESTS,
                ['Retry-After' => (string) max(1, $limit->getRetryAfter()->getTimestamp() - time())],
            );
        }

        $data = json_decode($request->getContent(), true);
        $email = \is_array($data) && \is_string($data['email'] ?? null) ? $data['email'] : '';
        $password = \is_array($data) && \is_string($data['password'] ?? null) ? $data['password'] : '';

        $user = '' === $email ? null : $this->users->findOneBy(['email' => $email]);
        // One generic answer for unknown user and wrong password
        if (null === $user || '' === $password || !$this->hasher->isPasswordValid($user, $password)) {
            return new JsonResponse(
                ['code' => 'invalid_credentials', 'message' => 'Invalid credentials.'],
                Response::HTTP_UNAUTHORIZED,
            );
        }

        $limiter->reset();

        return new JsonResponse(['token' => $this->jwt->issue($user), 'roles' => $user->getRoles()]);
    }
}
