<?php

declare(strict_types=1);

namespace App\Exception;

/**
 * Thrown when a requested configuration violates the menu rules. Mapped to HTTP 422.
 */
final class InvalidConfigurationException extends \DomainException
{
    /**
     * @param list<array{code: string, category?: string, ingredientId?: int, field?: string}> $violations
     */
    public function __construct(private readonly array $violations)
    {
        parent::__construct('The configuration is invalid.');
    }

    /**
     * @return list<array{code: string, category?: string, ingredientId?: int, field?: string}>
     */
    public function getViolations(): array
    {
        return $this->violations;
    }
}
