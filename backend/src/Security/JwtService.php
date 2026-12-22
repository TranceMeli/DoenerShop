<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

/**
 * Issues and reads HS256 signed JSON web tokens. The signing secret comes from the environment
 * (JWT_SECRET in .env.local) and is never stored in the repository.
 */
final class JwtService
{
    public const MIN_SECRET_LENGTH = 32;
    private const ALGORITHM = 'HS256';

    public function __construct(
        private readonly string $secret,
        private readonly int $ttlSeconds = 28800,
    ) {
    }

    public function issue(User $user): string
    {
        $now = time();

        return JWT::encode([
            'sub' => $user->getUserIdentifier(),
            'roles' => $user->getRoles(),
            'iat' => $now,
            'exp' => $now + $this->ttlSeconds,
        ], $this->key(), self::ALGORITHM);
    }

    /**
     * @return string the user identifier from the token
     *
     * @throws \UnexpectedValueException when the token is invalid or expired
     */
    public function subjectOf(string $token): string
    {
        try {
            $payload = JWT::decode($token, new Key($this->key(), self::ALGORITHM));
        } catch (\Throwable $e) {
            throw new \UnexpectedValueException('Invalid token.', 0, $e);
        }

        if (!isset($payload->sub) || !\is_string($payload->sub) || '' === $payload->sub) {
            throw new \UnexpectedValueException('Invalid token.');
        }

        return $payload->sub;
    }

    private function key(): string
    {
        if (\strlen($this->secret) < self::MIN_SECRET_LENGTH) {
            throw new \LogicException('JWT_SECRET must be set to at least 32 characters, see .env.local.');
        }

        return $this->secret;
    }
}
