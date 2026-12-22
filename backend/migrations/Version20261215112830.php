<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261215112830 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE app_user (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, email VARCHAR(180) NOT NULL, password_hash VARCHAR(255) NOT NULL, roles CLOB NOT NULL)');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_88BDF3E9E7927C74 ON app_user (email)');
        $this->addSql('CREATE TABLE category (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, code VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, type VARCHAR(255) NOT NULL, selection VARCHAR(255) NOT NULL, required BOOLEAN NOT NULL, sort_order INTEGER NOT NULL)');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_64C19C177153098 ON category (code)');
        $this->addSql('CREATE TABLE ingredient (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, active BOOLEAN NOT NULL, sold_out BOOLEAN NOT NULL, image_path VARCHAR(255) DEFAULT NULL, code VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, price_cents INTEGER NOT NULL, allergens CLOB NOT NULL, sort_order INTEGER NOT NULL, category_id INTEGER NOT NULL, CONSTRAINT FK_6BAF787012469DE2 FOREIGN KEY (category_id) REFERENCES category (id) NOT DEFERRABLE INITIALLY IMMEDIATE)');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_6BAF787077153098 ON ingredient (code)');
        $this->addSql('CREATE INDEX IDX_6BAF787012469DE2 ON ingredient (category_id)');
        $this->addSql('CREATE TABLE order_item (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, name_snapshot VARCHAR(150) NOT NULL, quantity INTEGER NOT NULL, unit_price_cents INTEGER NOT NULL, configuration CLOB NOT NULL, order_id INTEGER NOT NULL, CONSTRAINT FK_52EA1F098D9F6D38 FOREIGN KEY (order_id) REFERENCES orders (id) NOT DEFERRABLE INITIALLY IMMEDIATE)');
        $this->addSql('CREATE INDEX IDX_52EA1F098D9F6D38 ON order_item (order_id)');
        $this->addSql('CREATE TABLE orders (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, pickup_number VARCHAR(10) DEFAULT NULL, status VARCHAR(255) NOT NULL, payment_method VARCHAR(255) DEFAULT NULL, payment_status VARCHAR(255) NOT NULL, total_cents INTEGER NOT NULL, created_at DATETIME NOT NULL, service_type VARCHAR(255) NOT NULL)');
        $this->addSql('CREATE TABLE product (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, bestseller BOOLEAN NOT NULL, active BOOLEAN NOT NULL, sold_out BOOLEAN NOT NULL, image_path VARCHAR(255) DEFAULT NULL, code VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, type VARCHAR(255) NOT NULL, base_price_cents INTEGER NOT NULL, allergens CLOB NOT NULL, sort_order INTEGER NOT NULL)');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_D34A04AD77153098 ON product (code)');
        $this->addSql('CREATE TABLE product_default_ingredient (product_id INTEGER NOT NULL, ingredient_id INTEGER NOT NULL, PRIMARY KEY (product_id, ingredient_id), CONSTRAINT FK_D15AA96F4584665A FOREIGN KEY (product_id) REFERENCES product (id) ON DELETE CASCADE NOT DEFERRABLE INITIALLY IMMEDIATE, CONSTRAINT FK_D15AA96F933FE08C FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE CASCADE NOT DEFERRABLE INITIALLY IMMEDIATE)');
        $this->addSql('CREATE INDEX IDX_D15AA96F4584665A ON product_default_ingredient (product_id)');
        $this->addSql('CREATE INDEX IDX_D15AA96F933FE08C ON product_default_ingredient (ingredient_id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('DROP TABLE app_user');
        $this->addSql('DROP TABLE category');
        $this->addSql('DROP TABLE ingredient');
        $this->addSql('DROP TABLE order_item');
        $this->addSql('DROP TABLE orders');
        $this->addSql('DROP TABLE product');
        $this->addSql('DROP TABLE product_default_ingredient');
    }
}
