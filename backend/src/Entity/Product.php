<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\Allergen;
use App\Enum\Diet;
use App\Enum\ProductType;
use App\Repository\ProductRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ProductRepository::class)]
class Product
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column]
    private bool $bestseller = false;

    #[ORM\Column]
    private bool $active = true;

    #[ORM\Column]
    private bool $soldOut = false;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $imagePath = null;

    /** @var Collection<int, Ingredient> */
    #[ORM\ManyToMany(targetEntity: Ingredient::class)]
    #[ORM\JoinTable(name: 'product_default_ingredient')]
    private Collection $defaultIngredients;

    /**
     * @param int            $basePriceCents fixed price for drinks. Doener products are priced from their ingredients, so this stays 0
     * @param list<Allergen> $allergens      allergens of a drink. Doener allergens come from the ingredients
     */
    public function __construct(
        #[ORM\Column(length: 50, unique: true)]
        private string $code,
        #[ORM\Column(length: 100)]
        private string $name,
        #[ORM\Column(enumType: ProductType::class)]
        private ProductType $type,
        #[ORM\Column]
        private int $basePriceCents = 0,
        #[ORM\Column(type: Types::JSON, enumType: Allergen::class)]
        private array $allergens = [],
        #[ORM\Column]
        private int $sortOrder = 0,
        #[ORM\Column(enumType: Diet::class, options: ['default' => 'VEGAN'])]
        private Diet $diet = Diet::VEGAN,
    ) {
        $this->defaultIngredients = new ArrayCollection();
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

    public function getType(): ProductType
    {
        return $this->type;
    }

    public function getBasePriceCents(): int
    {
        return $this->basePriceCents;
    }

    public function setBasePriceCents(int $basePriceCents): void
    {
        $this->basePriceCents = $basePriceCents;
    }

    /**
     * Dietary class of a drink. Doener products derive theirs from the ingredients.
     */
    public function getDiet(): Diet
    {
        return $this->diet;
    }

    public function isBestseller(): bool
    {
        return $this->bestseller;
    }

    public function setBestseller(bool $bestseller): void
    {
        $this->bestseller = $bestseller;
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

    /**
     * @return Collection<int, Ingredient>
     */
    public function getDefaultIngredients(): Collection
    {
        return $this->defaultIngredients;
    }

    public function addDefaultIngredient(Ingredient $ingredient): void
    {
        if (!$this->defaultIngredients->contains($ingredient)) {
            $this->defaultIngredients->add($ingredient);
        }
    }

    public function isAvailable(): bool
    {
        return $this->active && !$this->soldOut;
    }
}
