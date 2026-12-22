<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\Security\Core\Exception\BadCredentialsException;
use Symfony\Component\Security\Http\AccessToken\AccessTokenHandlerInterface;
use Symfony\Component\Security\Http\Authenticator\Passport\Badge\UserBadge;

final readonly class JwtAccessTokenHandler implements AccessTokenHandlerInterface
{
    public function __construct(private JwtService $jwt)
    {
    }

    public function getUserBadgeFrom(#[\SensitiveParameter] string $accessToken): UserBadge
    {
        try {
            return new UserBadge($this->jwt->subjectOf($accessToken));
        } catch (\UnexpectedValueException) {
            throw new BadCredentialsException('Invalid credentials.');
        }
    }
}
