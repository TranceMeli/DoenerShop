<?php

declare(strict_types=1);

namespace App\Exception;

/**
 * Thrown when a catalog change would break existing data, for example deleting a used ingredient. Mapped to HTTP 409.
 */
final class CatalogConflictException extends \DomainException
{
    public function __construct(private readonly string $reason)
    {
        parent::__construct('The change conflicts with existing data.');
    }

    public function getReason(): string
    {
        return $this->reason;
    }
}
