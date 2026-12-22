<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261215193309 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // SQLite cannot add a NOT NULL column without a default, so the table is rebuilt.
        // Existing rows start with their creation time as last change.
        $this->addSql('CREATE TEMPORARY TABLE __temp__orders AS SELECT id, pickup_number, status, payment_method, payment_status, total_cents, created_at, service_type FROM orders');
        $this->addSql('DROP TABLE orders');
        $this->addSql('CREATE TABLE orders (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, pickup_number VARCHAR(10) DEFAULT NULL, status VARCHAR(255) NOT NULL, payment_method VARCHAR(255) DEFAULT NULL, payment_status VARCHAR(255) NOT NULL, total_cents INTEGER NOT NULL, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL, service_type VARCHAR(255) NOT NULL)');
        $this->addSql('INSERT INTO orders (id, pickup_number, status, payment_method, payment_status, total_cents, created_at, updated_at, service_type) SELECT id, pickup_number, status, payment_method, payment_status, total_cents, created_at, created_at, service_type FROM __temp__orders');
        $this->addSql('DROP TABLE __temp__orders');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('CREATE TEMPORARY TABLE __temp__orders AS SELECT id, pickup_number, status, payment_method, payment_status, total_cents, created_at, service_type FROM orders');
        $this->addSql('DROP TABLE orders');
        $this->addSql('CREATE TABLE orders (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, pickup_number VARCHAR(10) DEFAULT NULL, status VARCHAR(255) NOT NULL, payment_method VARCHAR(255) DEFAULT NULL, payment_status VARCHAR(255) NOT NULL, total_cents INTEGER NOT NULL, created_at DATETIME NOT NULL, service_type VARCHAR(255) NOT NULL)');
        $this->addSql('INSERT INTO orders (id, pickup_number, status, payment_method, payment_status, total_cents, created_at, service_type) SELECT id, pickup_number, status, payment_method, payment_status, total_cents, created_at, service_type FROM __temp__orders');
        $this->addSql('DROP TABLE __temp__orders');
    }
}
