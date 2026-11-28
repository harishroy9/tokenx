-- TokenX Database Schema
-- Run this file first to create the database and tables

CREATE DATABASE IF NOT EXISTS tokenx_db;
USE tokenx_db;

-- Users table: stores both customers and staff
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('CUSTOMER', 'STAFF') NOT NULL DEFAULT 'CUSTOMER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Services table: types of services offered (e.g., Cash Deposit)
CREATE TABLE IF NOT EXISTS services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    average_service_time INT NOT NULL DEFAULT 10,  -- in minutes
    is_active BOOLEAN DEFAULT TRUE
);

-- Counters table: physical counters linked to a service and a staff member
CREATE TABLE IF NOT EXISTS counters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    counter_number VARCHAR(20) NOT NULL,
    service_id INT NOT NULL,
    staff_id INT,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (service_id) REFERENCES services(id),
    FOREIGN KEY (staff_id) REFERENCES users(id)
);

-- Tokens table: queue tokens issued to customers
CREATE TABLE IF NOT EXISTS tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token_number VARCHAR(20) NOT NULL,
    user_id INT NOT NULL,
    service_id INT NOT NULL,
    counter_id INT,
    priority ENUM('NORMAL', 'HIGH') NOT NULL DEFAULT 'NORMAL',
    status ENUM('WAITING', 'SERVING', 'COMPLETED', 'SKIPPED') NOT NULL DEFAULT 'WAITING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    called_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (service_id) REFERENCES services(id),
    FOREIGN KEY (counter_id) REFERENCES counters(id)
);
