<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Category;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Category>
 */
class CategoryRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Category::class);
    }

    /**
     * All categories with their ingredients in one query.
     *
     * @return list<Category>
     */
    public function findAllWithIngredients(): array
    {
        /** @var list<Category> $result */
        $result = $this->createQueryBuilder('c')
            ->addSelect('i')
            ->leftJoin('c.ingredients', 'i')
            ->orderBy('c.sortOrder', 'ASC')
            ->addOrderBy('i.sortOrder', 'ASC')
            ->addOrderBy('i.id', 'ASC')
            ->getQuery()
            ->getResult();

        return $result;
    }
}
