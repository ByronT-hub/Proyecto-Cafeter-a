CREATE DATABASE IF NOT EXISTS payments_ms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE payments_ms;

CREATE TABLE IF NOT EXISTS cards (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    holder_name VARCHAR(255) NOT NULL,
    pan_hash CHAR(64) NOT NULL UNIQUE,
    last4 CHAR(4) NOT NULL,
    exp_mm CHAR(2) NOT NULL,
    exp_yy CHAR(2) NOT NULL,
    balance_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
    status ENUM('active','blocked') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS authorizations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    merchant_ref VARCHAR(100),
    amount_cents BIGINT UNSIGNED,
    currency CHAR(3),
    pan_hash CHAR(64),
    last4 CHAR(4),
    result ENUM('approved','declined'),
    auth_code VARCHAR(12),
    reason VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
