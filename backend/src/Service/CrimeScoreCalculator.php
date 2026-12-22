<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Category;
use App\Enum\CategoryType;

/**
 * Pure calculation of the DoenerCrime score. The score is a joke metric: the more unusual a doener is,
 * the higher it gets.
 *
 * - Leaving out a classic ingredient adds its crime points.
 * - Adding an ingredient that is not classic adds its crime points.
 * - Leaving a whole category empty adds the category's emptyCrimePoints.
 *
 * A classic doener scores 0. The score is calculated by the server and never sent by the client.
 * The offenses explain where the points come from, they always add up to the score.
 */
final class CrimeScoreCalculator
{
    /**
     * @param iterable<Category> $categories    the configurable categories with their ingredients
     * @param list<int>          $ingredientIds the chosen ingredient ids
     */
    public function calculate(iterable $categories, array $ingredientIds): int
    {
        return array_sum(array_column($this->offenses($categories, $ingredientIds), 'points'));
    }

    /**
     * @param iterable<Category> $categories    the configurable categories with their ingredients
     * @param list<int>          $ingredientIds the chosen ingredient ids
     *
     * @return list<array{type: string, name: string, points: int}> type is omitted, added or empty
     */
    public function offenses(iterable $categories, array $ingredientIds): array
    {
        $chosen = array_flip($ingredientIds);
        $offenses = [];

        foreach ($categories as $category) {
            if (CategoryType::DRINK === $category->getType()) {
                continue;
            }

            $anySelected = false;
            foreach ($category->getIngredients() as $ingredient) {
                $isChosen = isset($chosen[(int) $ingredient->getId()]);
                $anySelected = $anySelected || $isChosen;

                if ($ingredient->isClassic() && !$isChosen) {
                    $offenses = $this->add($offenses, 'omitted', $ingredient->getName(), $ingredient->getCrimePoints());
                } elseif (!$ingredient->isClassic() && $isChosen) {
                    $offenses = $this->add($offenses, 'added', $ingredient->getName(), $ingredient->getCrimePoints());
                }
            }

            if (!$anySelected) {
                $offenses = $this->add($offenses, 'empty', $category->getName(), $category->getEmptyCrimePoints());
            }
        }

        return $offenses;
    }

    /**
     * @param list<array{type: string, name: string, points: int}> $offenses
     *
     * @return list<array{type: string, name: string, points: int}>
     */
    private function add(array $offenses, string $type, string $name, int $points): array
    {
        if ($points > 0) {
            $offenses[] = ['type' => $type, 'name' => $name, 'points' => $points];
        }

        return $offenses;
    }
}
