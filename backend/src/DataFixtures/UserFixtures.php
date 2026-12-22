<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\User;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Demo users for local development only. The passwords are public demo values and must never be
 * used outside a local database.
 */
final class UserFixtures extends Fixture
{
    public const DEMO_PASSWORD = 'demo-password';

    public function __construct(private readonly UserPasswordHasherInterface $hasher)
    {
    }

    public function load(ObjectManager $manager): void
    {
        $users = [
            ['kitchen@example.test', ['ROLE_KITCHEN']],
            ['admin@example.test', ['ROLE_ADMIN']],
        ];
        foreach ($users as [$email, $roles]) {
            $user = new User($email, '', $roles);
            $user->setPasswordHash($this->hasher->hashPassword($user, self::DEMO_PASSWORD));
            $manager->persist($user);
        }
        $manager->flush();
    }
}
