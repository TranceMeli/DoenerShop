<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\User;
use App\Security\JwtService;
use App\Tests\Support\DatabaseWebTestCase;
use Firebase\JWT\JWT;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Routing\RouterInterface;

/**
 * Authentication and authorization checks over every route, not only a hand picked few.
 */
final class SecurityTest extends DatabaseWebTestCase
{
    /** Routes that are open on purpose: the guest kiosk, login, the pickup display and the docs. */
    private const PUBLIC_PATHS = [
        '/api/health',
        '/api/menu',
        '/api/orders',
        '/api/auth/login',
        '/api/display',
        '/api/doc.json',
        '/api/doc',
    ];

    /**
     * @return list<array{string, string}> method and path of the routes behind a login
     */
    private function protectedRoutes(): array
    {
        /** @var RouterInterface $router */
        $router = static::getContainer()->get('router');
        $routes = [];
        foreach ($router->getRouteCollection() as $route) {
            $path = $route->getPath();
            if (!str_starts_with($path, '/api') || \in_array($path, self::PUBLIC_PATHS, true)) {
                continue;
            }
            $routes[] = [$route->getMethods()[0] ?? 'GET', (string) preg_replace('/\{[^}]+\}/', '1', $path)];
        }

        return $routes;
    }

    private function secret(): string
    {
        return (string) ($_SERVER['JWT_SECRET'] ?? $_ENV['JWT_SECRET'] ?? '');
    }

    private function userByEmail(string $email): User
    {
        $user = $this->entityManager()->getRepository(User::class)->findOneBy(['email' => $email]);
        self::assertInstanceOf(User::class, $user);

        return $user;
    }

    private function statusOf(string $method, string $uri, ?string $token): int
    {
        $server = null === $token ? [] : ['HTTP_AUTHORIZATION' => 'Bearer '.$token];
        $this->client->request($method, $uri, server: $server);

        return $this->client->getResponse()->getStatusCode();
    }

    public function testEveryApiRouteIsEitherPublicOnPurposeOrBehindALogin(): void
    {
        $unexpected = [];
        foreach ($this->protectedRoutes() as [, $path]) {
            if (!str_starts_with($path, '/api/kitchen') && !str_starts_with($path, '/api/admin')) {
                $unexpected[] = $path;
            }
        }

        // a new route outside the guarded areas must be added to PUBLIC_PATHS or placed behind access_control
        self::assertSame([], $unexpected);
        self::assertNotEmpty($this->protectedRoutes());
    }

    public function testEveryProtectedRouteRejectsRequestsWithoutAToken(): void
    {
        foreach ($this->protectedRoutes() as [$method, $path]) {
            self::assertSame(401, $this->statusOf($method, $path, null), "$method $path");
        }
    }

    public function testKitchenStaffIsKeptOutOfEveryAdminRoute(): void
    {
        $token = $this->loginAs('kitchen@example.test');
        $checked = 0;
        foreach ($this->protectedRoutes() as [$method, $path]) {
            if (!str_starts_with($path, '/api/admin')) {
                continue;
            }
            self::assertSame(403, $this->statusOf($method, $path, $token), "$method $path");
            ++$checked;
        }

        self::assertGreaterThan(5, $checked);
    }

    public function testAdminMayUseTheKitchenRoutes(): void
    {
        self::assertSame(200, $this->statusOf('GET', '/api/kitchen/orders', $this->loginAs('admin@example.test')));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function badTokens(): iterable
    {
        yield 'empty' => [''];
        yield 'garbage' => ['not-a-token'];
        yield 'three parts of nonsense' => ['a.b.c'];
    }

    #[DataProvider('badTokens')]
    public function testMalformedTokensAreRejected(string $token): void
    {
        self::assertSame(401, $this->statusOf('GET', '/api/kitchen/orders', $token));
    }

    public function testAnExpiredTokenIsRejected(): void
    {
        $expired = (new JwtService($this->secret(), -60))->issue($this->userByEmail('admin@example.test'));

        self::assertSame(401, $this->statusOf('GET', '/api/admin/catalog', $expired));
    }

    public function testATokenSignedWithAnotherSecretIsRejected(): void
    {
        $forged = (new JwtService(str_repeat('x', 40)))->issue($this->userByEmail('admin@example.test'));

        self::assertSame(401, $this->statusOf('GET', '/api/admin/catalog', $forged));
    }

    public function testATamperedSignatureIsRejected(): void
    {
        $token = $this->loginAs('kitchen@example.test');
        $tampered = substr($token, 0, -3).('AAA' === substr($token, -3) ? 'BBB' : 'AAA');

        self::assertSame(401, $this->statusOf('GET', '/api/kitchen/orders', $tampered));
    }

    public function testATokenCannotBeUpgradedByEditingTheRoles(): void
    {
        // the payload of a kitchen token is replaced by an admin payload, the signature stays
        [$header, , $signature] = explode('.', $this->loginAs('kitchen@example.test'));
        $payload = rtrim(strtr(base64_encode((string) json_encode(['sub' => 'kitchen@example.test', 'roles' => ['ROLE_ADMIN'], 'exp' => time() + 600])), '+/', '-_'), '=');

        self::assertSame(401, $this->statusOf('GET', '/api/admin/catalog', "$header.$payload.$signature"));
    }

    public function testATokenWithoutSignatureAlgorithmNoneIsRejected(): void
    {
        $encode = static fn (array $data): string => rtrim(strtr(base64_encode((string) json_encode($data)), '+/', '-_'), '=');
        $token = $encode(['alg' => 'none', 'typ' => 'JWT']).'.'.$encode(['sub' => 'admin@example.test', 'exp' => time() + 600]).'.';

        self::assertSame(401, $this->statusOf('GET', '/api/admin/catalog', $token));
    }

    public function testATokenOfAnUnknownUserIsRejected(): void
    {
        $token = JWT::encode(['sub' => 'ghost@example.test', 'roles' => ['ROLE_ADMIN'], 'exp' => time() + 600], $this->secret(), 'HS256');

        self::assertSame(401, $this->statusOf('GET', '/api/admin/catalog', $token));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function oddLoginBodies(): iterable
    {
        yield 'sql injection in the email' => [(string) json_encode(['email' => "' OR '1'='1' --", 'password' => 'x'])];
        yield 'sql injection in the password' => [(string) json_encode(['email' => 'admin@example.test', 'password' => "' OR '1'='1"])];
        yield 'arrays instead of strings' => [(string) json_encode(['email' => ['admin@example.test'], 'password' => ['x']])];
        yield 'null values' => [(string) json_encode(['email' => null, 'password' => null])];
        yield 'a huge password' => [(string) json_encode(['email' => 'admin@example.test', 'password' => str_repeat('a', 20000)])];
        yield 'no json at all' => ['email=admin@example.test&password=x'];
        yield 'empty body' => [''];
    }

    #[DataProvider('oddLoginBodies')]
    public function testOddLoginBodiesAreRefusedWithoutAnError(string $body): void
    {
        $this->client->request('POST', '/api/auth/login', server: ['CONTENT_TYPE' => 'application/json'], content: $body);

        self::assertResponseStatusCodeSame(401);
        self::assertStringNotContainsString('token', (string) $this->client->getResponse()->getContent());
    }

    public function testErrorAnswersNeverShowInternalDetails(): void
    {
        $this->client->request('GET', '/api/does-not-exist');
        $answers = [$this->client->getResponse()];
        $this->client->request('GET', '/api/orders');
        $answers[] = $this->client->getResponse();
        $this->client->request('GET', '/api/admin/catalog');
        $answers[] = $this->client->getResponse();
        $this->client->request('GET', '/api/admin/catalog', server: ['HTTP_AUTHORIZATION' => 'Bearer '.$this->loginAs('kitchen@example.test')]);
        $answers[] = $this->client->getResponse();
        $this->client->request('POST', '/api/auth/login', server: ['CONTENT_TYPE' => 'application/json'], content: (string) json_encode(['email' => 'admin@example.test', 'password' => 'wrong']));
        $answers[] = $this->client->getResponse();

        $statuses = [];
        foreach ($answers as $response) {
            $statuses[] = $response->getStatusCode();
            $body = (string) $response->getContent();
            self::assertJson($body);
            self::assertDoesNotMatchRegularExpression('/vendor|\.php|Exception|stack|trace|\$2y\$|secret|sqlite/i', $body, $body);
        }
        self::assertSame([404, 405, 401, 403, 401], $statuses);
    }

    public function testNoAnswerContainsAPasswordHash(): void
    {
        $token = $this->loginAs('admin@example.test');
        foreach (['/api/admin/catalog', '/api/admin/stats', '/api/kitchen/orders', '/api/menu', '/api/display'] as $uri) {
            $this->client->request('GET', $uri, server: ['HTTP_AUTHORIZATION' => 'Bearer '.$token]);
            self::assertStringNotContainsString('$2y$', (string) $this->client->getResponse()->getContent(), $uri);
            self::assertStringNotContainsStringIgnoringCase('password', (string) $this->client->getResponse()->getContent(), $uri);
        }
    }
}
