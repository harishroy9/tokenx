-- TokenX Seed Data
-- Run this AFTER schema.sql to populate the database with initial data

USE tokenx_db;

-- Insert services
INSERT INTO services (name, description, average_service_time, is_active) VALUES
('Cash Deposit', 'Deposit cash into your bank account', 8, TRUE),
('Cash Withdrawal', 'Withdraw cash from your bank account', 10, TRUE),
('Account Opening', 'Open a new bank account', 20, TRUE),
('Document Verification', 'Verify and submit documents', 15, TRUE);

-- Insert staff users (password = "staff123" hashed with bcrypt)
-- NOTE: Run register API or use bcrypt tool to generate real hashes
-- For testing, use POST /api/auth/register with role: STAFF
-- These are placeholder rows - replace password hash after running bcrypt

-- We will just leave staff creation to the register endpoint for simplicity
-- But here are sample counter entries (they need staff_id after staff registers)

-- Insert counters (staff_id will be NULL initially, set via DB after staff registers)
INSERT INTO counters (counter_number, service_id, staff_id, is_active) VALUES
('C1', 1, NULL, TRUE),
('C2', 2, NULL, TRUE),
('C3', 3, NULL, TRUE),
('C4', 4, NULL, TRUE);
