<?php

declare(strict_types=1);

namespace App\Service;

use App\Exception\InvalidConfigurationException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Stores uploaded product images below public/uploads. The file type is detected from the content,
 * never from the client supplied name, and the stored name is random.
 */
final readonly class ImageStorage
{
    public const MAX_BYTES = 1_048_576;
    public const PUBLIC_PREFIX = '/uploads/';

    private const TYPES = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];

    public function __construct(
        #[Autowire('%app.upload_dir%')]
        private string $directory,
    ) {
    }

    /**
     * @return string the public path of the stored image
     *
     * @throws InvalidConfigurationException
     */
    public function store(?UploadedFile $file): string
    {
        if (!$file instanceof UploadedFile || !$file->isValid()) {
            throw new InvalidConfigurationException([['code' => 'image_missing', 'field' => 'image']]);
        }
        $size = $file->getSize();
        if ($size > self::MAX_BYTES) {
            throw new InvalidConfigurationException([['code' => 'image_too_large', 'field' => 'image']]);
        }

        $type = (new \finfo(\FILEINFO_MIME_TYPE))->file($file->getPathname());
        $extension = \is_string($type) ? (self::TYPES[$type] ?? null) : null;
        // getimagesize rejects files that only pretend to be an image
        if (null === $extension || false === @getimagesize($file->getPathname())) {
            throw new InvalidConfigurationException([['code' => 'image_type_not_allowed', 'field' => 'image']]);
        }

        if (!is_dir($this->directory) && !@mkdir($this->directory, 0o775, true) && !is_dir($this->directory)) {
            throw new \RuntimeException('The upload directory cannot be created.');
        }
        $name = bin2hex(random_bytes(16)).'.'.$extension;
        $file->move($this->directory, $name);

        return self::PUBLIC_PREFIX.$name;
    }

    /**
     * Deletes a stored image. Paths that were not created by this class are ignored.
     */
    public function remove(?string $path): void
    {
        if (null === $path || 1 !== preg_match('#^/uploads/([0-9a-f]{32}\.(?:png|jpg|webp))$#', $path, $match)) {
            return;
        }
        $file = $this->directory.\DIRECTORY_SEPARATOR.$match[1];
        if (is_file($file)) {
            @unlink($file);
        }
    }
}
