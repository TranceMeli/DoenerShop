<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Ingredient;
use App\Entity\Product;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Product>
 */
class ProductRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Product::class);
    }

    /**
     * @return list<Product>
     */
    public function findActive(): array
    {
        /** @var list<Product> $result */
        $result = $this->createQueryBuilder('p')
            ->addSelect('d')
            ->leftJoin('p.defaultIngredients', 'd')
            ->where('p.active = true')
            ->orderBy('p.sortOrder', 'ASC')
            ->addOrderBy('p.id', 'ASC')
            ->getQuery()
            ->getResult();

        return $result;
    }

    /**
     * Whether a preset contains the ingredient by default.
     */
    public function usesIngredient(Ingredient $ingredient): bool
    {
        $count = $this->createQueryBuilder('p')
            ->select('COUNT(p.id)')
            ->join('p.defaultIngredients', 'd')
            ->where('d = :ingredient')
            ->setParameter('ingredient', $ingredient)
            ->getQuery()
            ->getSingleScalarResult();

        return (int) $count > 0;
    }
}
