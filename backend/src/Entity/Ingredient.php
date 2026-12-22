<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\Allergen;
use App\Enum\Diet;
use App\Repository\IngredientRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: IngredientRepository::class)]
class Ingredient
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column]
    private bool $active = true;

    #[ORM\Column]
    private bool $soldOut = false;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $imagePath = null;

    /**
     * @param int            $priceCents price in cents. For bread this is the base price, for meat the surcharge
     * @param list<Allergen> $allergens
     */
    public function __construct(
        #[ORM\Column(length: 50, unique: true)]
        private string $code,
        #[ORM\Column(length: 100)]
        private string $name,
        #[ORM\ManyToOne(inversedBy: 'ingredients')]
        #[ORM\JoinColumn(nullable: false)]
        private Category $category,
        #[ORM\Column]
        private int $priceCents,
        #[ORM\Column(type: Types::JSON, enumType: Allergen::class)]
        private array $allergens = [],
        #[ORM\Column]
        private int $sortOrder = 0,
        #[ORM\Column(enumType: Diet::class, options: ['default' => 'VEGAN'])]
        private Diet $diet = Diet::VEGAN,
        #[ORM\Column(options: ['default' => false])]
        private bool $classic = false,
        #[ORM\Column(options: ['default' => 0])]
        private int $crimePoints = 0,
    ) {
        $category->addIngredient($this);
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCode(): string
    {
        return $this->code;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function setName(string $name): void
    {
        $this->name = $name;
    }

    public function getCategory(): Category
    {
        return $this->category;
    }

    public function getPriceCents(): int
    {
        return $this->priceCents;
    }

    public function setPriceCents(int $priceCents): void
    {
        $this->priceCents = $priceCents;
    }

    public function isActive(): bool
    {
        return $this->active;
    }

    public function setActive(bool $active): void
    {
        $this->active = $active;
    }

    public function isSoldOut(): bool
    {
        return $this->soldOut;
    }

    public function setSoldOut(bool $soldOut): void
    {
        $this->soldOut = $soldOut;
    }

    /**
     * @return list<Allergen>
     */
    public function getAllergens(): array
    {
        return $this->allergens;
    }

    /**
     * @param list<Allergen> $allergens
     */
    public function setAllergens(array $allergens): void
    {
        $this->allergens = $allergens;
    }

    public function getImagePath(): ?string
    {
        return $this->imagePath;
    }

    public function setImagePath(?string $imagePath): void
    {
        $this->imagePath = $imagePath;
    }

    public function getSortOrder(): int
    {
        return $this->sortOrder;
    }

    public function getDiet(): Diet
    {
        return $this->diet;
    }

    public function setDiet(Diet $diet): void
    {
        $this->diet = $diet;
    }

    /**
     * A classic ingredient belongs in a classic doener. Leaving it out adds crime points.
     */
    public function isClassic(): bool
    {
        return $this->classic;
    }

    public function setClassic(bool $classic): void
    {
        $this->classic = $classic;
    }

    public function getCrimePoints(): int
    {
        return $this->crimePoints;
    }

    public function setCrimePoints(int $crimePoints): void
    {
        $this->crimePoints = $crimePoints;
    }

    public function isAvailable(): bool
    {
        return $this->active && !$this->soldOut;
    }
}
