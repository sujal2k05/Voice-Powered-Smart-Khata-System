-- ==============================================================================
-- BOLI: MULTILINGUAL VOICE-POWERED SMART KHATA & SHOP MANAGEMENT SYSTEM
-- MySQL Database Schema & Initial Seed Data
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS boli_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE boli_db;

-- 1. Shops Table
CREATE TABLE IF NOT EXISTS shops (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    shop_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(100),
    mobile VARCHAR(20),
    preferred_language VARCHAR(10) DEFAULT 'en',
    created_at DATETIME NOT NULL,
    updated_at DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    shop_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    mobile VARCHAR(20),
    address VARCHAR(255),
    balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL,
    updated_at DATETIME,
    INDEX idx_customer_shop_name (shop_id, name),
    INDEX idx_customer_mobile (mobile)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Products Table
CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    shop_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'General',
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    unit VARCHAR(20) NOT NULL,
    barcode VARCHAR(50),
    description VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL,
    updated_at DATETIME,
    INDEX idx_product_shop_name (shop_id, name),
    INDEX idx_product_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Product Aliases Table (Multilingual Voice Recognition)
CREATE TABLE IF NOT EXISTS product_aliases (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    alias VARCHAR(120) NOT NULL,
    language VARCHAR(20) DEFAULT 'en',
    created_at DATETIME NOT NULL,
    INDEX idx_alias_text (alias),
    CONSTRAINT fk_alias_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Ledger Transactions Table
CREATE TABLE IF NOT EXISTS ledger_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    shop_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,
    transaction_type VARCHAR(20) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    description VARCHAR(500),
    balance_after DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    created_at DATETIME NOT NULL,
    INDEX idx_tx_shop_created (shop_id, created_at),
    INDEX idx_tx_customer (customer_id),
    CONSTRAINT fk_tx_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Transaction Items Table (Snapshot of Price & Name at Purchase Time)
CREATE TABLE IF NOT EXISTS transaction_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_id BIGINT NOT NULL,
    product_id BIGINT,
    product_name_snapshot VARCHAR(120) NOT NULL,
    quantity DECIMAL(10, 3) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    price_snapshot DECIMAL(10, 2) NOT NULL,
    line_total DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_item_tx FOREIGN KEY (transaction_id) REFERENCES ledger_transactions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- Sample Initial Seed Data
-- ==============================================================================

INSERT INTO shops (id, shop_name, owner_name, mobile, preferred_language, created_at)
VALUES (1, 'Boli Kirana & General Store', 'Sujal', '9876543210', 'en', NOW())
ON DUPLICATE KEY UPDATE shop_name = VALUES(shop_name);

INSERT INTO customers (id, shop_id, name, mobile, address, balance, active, created_at)
VALUES 
(1, 1, 'Rahul', '9876543210', 'Main Market, Shop 4', 200.00, TRUE, NOW()),
(2, 1, 'Amit', '9823456789', 'Station Road', 150.00, TRUE, NOW()),
(3, 1, 'Priya', '9812345678', 'Gandhi Chowk', 0.00, TRUE, NOW())
ON DUPLICATE KEY UPDATE name = VALUES(name);
