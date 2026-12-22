<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class ApiDocTest extends WebTestCase
{
    public function testOpenApiDescriptionListsTheEndpoints(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/doc.json');

        self::assertResponseIsSuccessful();
        /** @var array{openapi: string, paths: array<string, mixed>} $spec */
        $spec = json_decode((string) $client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);
        self::assertStringStartsWith('3.', $spec['openapi']);
        foreach (['/api/menu', '/api/orders', '/api/auth/login', '/api/kitchen/orders', '/api/admin/catalog', '/api/display'] as $path) {
            self::assertArrayHasKey($path, $spec['paths']);
        }
        self::assertArrayNotHasKey('/api/doc.json', $spec['paths']);
    }
}
