<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class ApiErrorFormatTest extends WebTestCase
{
    public function testUnknownApiRouteUsesUnifiedErrorFormat(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/does-not-exist');

        self::assertResponseStatusCodeSame(404);
        /** @var array<string, mixed> $data */
        $data = json_decode((string) $client->getResponse()->getContent(), true, 512, \JSON_THROW_ON_ERROR);
        self::assertSame('http_404', $data['code']);
        self::assertArrayHasKey('message', $data);
    }
}
