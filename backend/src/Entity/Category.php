<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\CategoryType;
use App\Enum\SelectionMode;
use App\Repository\CategoryRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: CategoryRepository::class)]
class Category
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    /** @var Collection<int, Ingredient> */
    #[ORM\OneToMany(targetEntity: Ingredient::class, mappedBy: 'category')]
    #[ORM\OrderBy(['sortOrder' => 'ASC', 'id' => 'ASC'])]
    private Collection $ingredients;

    /**
     * @param string $code stable key, also used as translation key by the frontend
     */
    public function __construct(
        #[ORM\Column(length: 50, unique: true)]
        private string $code,
        #[ORM\Column(length: 100)]
        private string $name,
        #[ORM\Column(enumType: CategoryType::class)]
        private CategoryType $type,
        #[ORM\Column(enumType: SelectionMode::class)]
        private SelectionMode $selection,
        #[ORM\Column]
        private bool $required,
        #[ORM\Column]
        private int $sortOrder,
        #[ORM\Column(options: ['default' => 0])]
        private int $emptyCrimePoints = 0,
    ) {
        $this->ingredients = new ArrayCollection();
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

    public function getType(): CategoryType
    {
        return $this->type;
    }

    public function getSelection(): SelectionMode
    {
        return $this->selection;
    }

    public function setSelection(SelectionMode $selection): void
    {
        $this->selection = $selection;
    }

    public function isRequired(): bool
    {
        return $this->required;
    }

    public function setRequired(bool $required): void
    {
        $this->required = $required;
    }

    public function getSortOrder(): int
    {
        return $this->sortOrder;
    }

    public function setSortOrder(int $sortOrder): void
    {
        $this->sortOrder = $sortOrder;
    }

    /**
     * Crime points added when the guest chooses nothing from this category.
     */
    public function getEmptyCrimePoints(): int
    {
        return $this->emptyCrimePoints;
    }

    public function setEmptyCrimePoints(int $emptyCrimePoints): void
    {
        $this->emptyCrimePoints = $emptyCrimePoints;
    }

    /**
     * @return Collection<int, Ingredient>
     */
    public function getIngredients(): Collection
    {
        return $this->ingredients;
    }

    public function addIngredient(Ingredient $ingredient): void
    {
        if (!$this->ingredients->contains($ingredient)) {
            $this->ingredients->add($ingredient);
        }
    }
}
