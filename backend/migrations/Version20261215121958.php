<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261215121958 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE category ADD COLUMN empty_crime_points INTEGER DEFAULT 0 NOT NULL');
        $this->addSql('ALTER TABLE ingredient ADD COLUMN diet VARCHAR(255) DEFAULT \'VEGAN\' NOT NULL');
        $this->addSql('ALTER TABLE ingredient ADD COLUMN classic BOOLEAN DEFAULT 0 NOT NULL');
        $this->addSql('ALTER TABLE ingredient ADD COLUMN crime_points INTEGER DEFAULT 0 NOT NULL');
        $this->addSql('ALTER TABLE order_item ADD COLUMN crime_score INTEGER DEFAULT 0 NOT NULL');
        $this->addSql('ALTER TABLE product ADD COLUMN diet VARCHAR(255) DEFAULT \'VEGAN\' NOT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TEMPORARY TABLE __temp__category AS SELECT id, code, name, type, selection, required, sort_order FROM category');
        $this->addSql('DROP TABLE category');
        $this->addSql('CREATE TABLE category (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, code VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, type VARCHAR(255) NOT NULL, selection VARCHAR(255) NOT NULL, required BOOLEAN NOT NULL, sort_order INTEGER NOT NULL)');
        $this->addSql('INSERT INTO category (id, code, name, type, selection, required, sort_order) SELECT id, code, name, type, selection, required, sort_order FROM __temp__category');
        $this->addSql('DROP TABLE __temp__category');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_64C19C177153098 ON category (code)');
        $this->addSql('CREATE TEMPORARY TABLE __temp__ingredient AS SELECT id, active, sold_out, image_path, code, name, price_cents, allergens, sort_order, category_id FROM ingredient');
        $this->addSql('DROP TABLE ingredient');
        $this->addSql('CREATE TABLE ingredient (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, active BOOLEAN NOT NULL, sold_out BOOLEAN NOT NULL, image_path VARCHAR(255) DEFAULT NULL, code VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, price_cents INTEGER NOT NULL, allergens CLOB NOT NULL, sort_order INTEGER NOT NULL, category_id INTEGER NOT NULL, CONSTRAINT FK_6BAF787012469DE2 FOREIGN KEY (category_id) REFERENCES category (id) NOT DEFERRABLE INITIALLY IMMEDIATE)');
        $this->addSql('INSERT INTO ingredient (id, active, sold_out, image_path, code, name, price_cents, allergens, sort_order, category_id) SELECT id, active, sold_out, image_path, code, name, price_cents, allergens, sort_order, category_id FROM __temp__ingredient');
        $this->addSql('DROP TABLE __temp__ingredient');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_6BAF787077153098 ON ingredient (code)');
        $this->addSql('CREATE INDEX IDX_6BAF787012469DE2 ON ingredient (category_id)');
        $this->addSql('CREATE TEMPORARY TABLE __temp__order_item AS SELECT id, name_snapshot, quantity, unit_price_cents, configuration, order_id FROM order_item');
        $this->addSql('DROP TABLE order_item');
        $this->addSql('CREATE TABLE order_item (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, name_snapshot VARCHAR(150) NOT NULL, quantity INTEGER NOT NULL, unit_price_cents INTEGER NOT NULL, configuration CLOB NOT NULL, order_id INTEGER NOT NULL, CONSTRAINT FK_52EA1F098D9F6D38 FOREIGN KEY (order_id) REFERENCES orders (id) NOT DEFERRABLE INITIALLY IMMEDIATE)');
        $this->addSql('INSERT INTO order_item (id, name_snapshot, quantity, unit_price_cents, configuration, order_id) SELECT id, name_snapshot, quantity, unit_price_cents, configuration, order_id FROM __temp__order_item');
        $this->addSql('DROP TABLE __temp__order_item');
        $this->addSql('CREATE INDEX IDX_52EA1F098D9F6D38 ON order_item (order_id)');
        $this->addSql('CREATE TEMPORARY TABLE __temp__product AS SELECT id, bestseller, active, sold_out, image_path, code, name, type, base_price_cents, allergens, sort_order FROM product');
        $this->addSql('DROP TABLE product');
        $this->addSql('CREATE TABLE product (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, bestseller BOOLEAN NOT NULL, active BOOLEAN NOT NULL, sold_out BOOLEAN NOT NULL, image_path VARCHAR(255) DEFAULT NULL, code VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, type VARCHAR(255) NOT NULL, base_price_cents INTEGER NOT NULL, allergens CLOB NOT NULL, sort_order INTEGER NOT NULL)');
        $this->addSql('INSERT INTO product (id, bestseller, active, sold_out, image_path, code, name, type, base_price_cents, allergens, sort_order) SELECT id, bestseller, active, sold_out, image_path, code, name, type, base_price_cents, allergens, sort_order FROM __temp__product');
        $this->addSql('DROP TABLE __temp__product');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_D34A04AD77153098 ON product (code)');
    }
}
