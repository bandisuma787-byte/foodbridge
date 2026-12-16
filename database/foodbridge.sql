-- ============================================================================
-- FoodBridge - AI-Based Food Donation Management System
-- MySQL 8 Database Schema & Sample Initial Data
-- ============================================================================

CREATE DATABASE IF NOT EXISTS foodbridge
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE foodbridge;

-- Drop tables in reverse dependency order for clean re-initialization
DROP TABLE IF EXISTS donation_status_history;
DROP TABLE IF EXISTS donation_requests;
DROP TABLE IF EXISTS donations;
DROP TABLE IF EXISTS ngos;
DROP TABLE IF EXISTS donors;
DROP TABLE IF EXISTS users;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    role ENUM('DONOR', 'NGO', 'ADMIN') NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role),
    INDEX idx_users_city (city)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. DONORS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE donors (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    organization_name VARCHAR(150) NOT NULL,
    donor_type ENUM('RESTAURANT', 'HOTEL', 'HOSTEL', 'INDIVIDUAL', 'CATERER', 'OTHER') NOT NULL DEFAULT 'RESTAURANT',
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    latitude DOUBLE NULL,
    longitude DOUBLE NULL,
    location_updated_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_donors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_donors_city (city)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. NGOS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE ngos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    organization_name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(100) NOT NULL UNIQUE,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    capacity_per_day INT NOT NULL DEFAULT 100,
    service_areas VARCHAR(255),
    preferred_categories VARCHAR(255),
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    verification_notes VARCHAR(255),
    verified_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ngos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_ngos_city (city),
    INDEX idx_ngos_verified (verified)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. DONATIONS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE donations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    donor_id BIGINT NOT NULL,
    food_name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    quantity INT NOT NULL,
    unit VARCHAR(40) NOT NULL DEFAULT 'meals',
    description TEXT NOT NULL,
    location VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    latitude DOUBLE NULL,
    longitude DOUBLE NULL,
    expiry_date DATETIME NOT NULL,
    pickup_time VARCHAR(100) NOT NULL,
    image_url VARCHAR(255),
    status ENUM('AVAILABLE', 'REQUESTED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'AVAILABLE',
    ai_priority VARCHAR(30),
    ai_priority_reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_donations_donor FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    CONSTRAINT chk_donations_quantity CHECK (quantity > 0),
    INDEX idx_donations_status (status),
    INDEX idx_donations_category (category),
    INDEX idx_donations_city (city),
    INDEX idx_donations_expiry (expiry_date)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. DONATION_REQUESTS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE donation_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    donation_id BIGINT NOT NULL,
    ngo_id BIGINT NOT NULL,
    status ENUM('PENDING', 'ACCEPTED', 'REJECTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    pickup_notes TEXT,
    requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_requests_donation FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE CASCADE,
    CONSTRAINT fk_requests_ngo FOREIGN KEY (ngo_id) REFERENCES ngos(id) ON DELETE CASCADE,
    INDEX idx_requests_status (status),
    INDEX idx_requests_ngo (ngo_id),
    INDEX idx_requests_donation (donation_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. DONATION_STATUS_HISTORY TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE donation_status_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    donation_id BIGINT NOT NULL,
    old_status VARCHAR(40),
    new_status VARCHAR(40) NOT NULL,
    changed_by_user_id BIGINT,
    remarks VARCHAR(255),
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_donation FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_history_donation (donation_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- SAMPLE INITIAL DATA (Demonstration Accounts & Donations)
-- Passwords (BCrypt encoded):
--   admin@foodbridge.org  -> Admin@123
--   donor@foodbridge.org  -> Donor@123
--   hotel@foodbridge.org  -> Donor@123
--   ngo@foodbridge.org    -> Ngo@123
--   care@foodbridge.org   -> Ngo@123
--   hope@foodbridge.org   -> Ngo@123
-- ----------------------------------------------------------------------------

INSERT INTO users (id, full_name, email, password, phone, address, city, role, enabled) VALUES
(1, 'System Administrator', 'admin@foodbridge.org', '$2a$10$CHNRmV7GmXXgZKhOVHqQze.oIJWXeepXSblTnnkY9bxxyBJmg/0RK', '+91-9800000001', '100 Civic Center, MG Road', 'Bengaluru', 'ADMIN', TRUE),
(2, 'Green Spice Restaurant', 'donor@foodbridge.org', '$2a$10$0ClE1AasR6I.T5SSmajp0OjYSWHJ/pEMfrZP9rQpItpCoq5jgxp0O', '+91-9800000002', '42 Indiranagar 100ft Road', 'Bengaluru', 'DONOR', TRUE),
(3, 'Grand Palace Hotel', 'hotel@foodbridge.org', '$2a$10$0ClE1AasR6I.T5SSmajp0OjYSWHJ/pEMfrZP9rQpItpCoq5jgxp0O', '+91-9800000003', '18 Residency Road', 'Bengaluru', 'DONOR', TRUE),
(4, 'Feeding Hands Foundation', 'ngo@foodbridge.org', '$2a$10$N9kAX/iuFBIHVjHd5HsDN.D5ibA2Xz42YiMkTy/hOctBtQT8LgyT.', '+91-9800000004', '75 Koramangala 4th Block', 'Bengaluru', 'NGO', TRUE),
(5, 'Care & Share Trust', 'care@foodbridge.org', '$2a$10$N9kAX/iuFBIHVjHd5HsDN.D5ibA2Xz42YiMkTy/hOctBtQT8LgyT.', '+91-9800000005', '12 Jayanagar 3rd Block', 'Bengaluru', 'NGO', TRUE),
(6, 'Hope Kitchen Collective', 'hope@foodbridge.org', '$2a$10$N9kAX/iuFBIHVjHd5HsDN.D5ibA2Xz42YiMkTy/hOctBtQT8LgyT.', '+91-9800000006', '9 Whitefield Main Road', 'Bengaluru', 'NGO', TRUE);

INSERT INTO donors (id, user_id, organization_name, donor_type, address, city) VALUES
(1, 2, 'Green Spice Restaurant', 'RESTAURANT', '42 Indiranagar 100ft Road', 'Bengaluru'),
(2, 3, 'Grand Palace Hotel', 'HOTEL', '18 Residency Road', 'Bengaluru');

INSERT INTO ngos (id, user_id, organization_name, registration_number, address, city, capacity_per_day, service_areas, preferred_categories, verified, verification_notes, verified_at) VALUES
(1, 4, 'Feeding Hands Foundation', 'NGO-BLR-2021-001', '75 Koramangala 4th Block', 'Bengaluru', 350, 'Indiranagar, Koramangala, HSR Layout', 'Cooked Meals, Bakery, Fruits & Vegetables', TRUE, 'Verified registration and cold-chain transport.', NOW()),
(2, 5, 'Care & Share Trust', 'NGO-BLR-2022-045', '12 Jayanagar 3rd Block', 'Bengaluru', 250, 'Jayanagar, Residency Road, MG Road', 'Cooked Meals, Packaged Food, Grains & Staples', TRUE, 'Verified community kitchen partner.', NOW()),
(3, 6, 'Hope Kitchen Collective', 'NGO-BLR-2024-112', '9 Whitefield Main Road', 'Bengaluru', 150, 'Whitefield, Marathahalli, KR Puram', 'Cooked Meals, Dairy, Beverages', FALSE, 'Pending document verification.', NULL);

INSERT INTO donations (id, donor_id, food_name, category, quantity, unit, description, location, city, expiry_date, pickup_time, image_url, status, ai_priority, ai_priority_reason) VALUES
(1, 1, 'Fresh Vegetable Biryani & Raita', 'Cooked Meals', 80, 'meals', 'Hygienically prepared vegetable biryani packed in food-grade insulated containers with fresh cucumber raita.', '42 Indiranagar 100ft Road, Bengaluru', 'Bengaluru', DATE_ADD(NOW(), INTERVAL 6 HOUR), 'Today, 7:00 PM - 9:00 PM', NULL, 'AVAILABLE', 'HIGH', 'Prepared cooked meal expiring within 6 hours; high meal count requires prompt pickup.'),
(2, 2, 'Assorted Banquet Breads & Pastries', 'Bakery', 120, 'packs', 'Unused fresh dinner rolls, whole-wheat loaves, and croissants from corporate conference buffet.', '18 Residency Road, Bengaluru', 'Bengaluru', DATE_ADD(NOW(), INTERVAL 18 HOUR), 'Today, 8:30 PM - 10:00 PM', NULL, 'REQUESTED', 'MEDIUM', 'Bakery items retain freshness for 18 hours; suitable for evening or early morning distribution.'),
(3, 1, 'Seasonal Fresh Fruits & Salads', 'Fruits & Vegetables', 45, 'kg', 'Freshly washed apples, bananas, oranges, and unopened salad bowls stored at 4C.', '42 Indiranagar 100ft Road, Bengaluru', 'Bengaluru', DATE_ADD(NOW(), INTERVAL 24 HOUR), 'Tomorrow, 9:00 AM - 12:00 PM', NULL, 'AVAILABLE', 'MEDIUM', 'Chilled fresh produce with 24-hour shelf life.'),
(4, 2, 'Rice, Dal & Mixed Curry Trays', 'Cooked Meals', 100, 'meals', 'Surplus hot lunch buffet trays safely covered and kept in food warmers.', '18 Residency Road, Bengaluru', 'Bengaluru', DATE_ADD(NOW(), INTERVAL 12 HOUR), 'Yesterday, 4:00 PM - 5:30 PM', NULL, 'DELIVERED', 'HIGH', 'Completed delivery to community shelter.');

INSERT INTO donation_requests (id, donation_id, ngo_id, status, notes, pickup_notes) VALUES
(1, 2, 2, 'PENDING', 'Assigned for evening shelter distribution in Jayanagar.', NULL),
(2, 4, 1, 'DELIVERED', 'Confirmed 100 meal trays for Koramangala shelter.', 'Picked up at 4:25 PM and delivered safely by 5:10 PM.');

INSERT INTO donation_status_history (donation_id, old_status, new_status, changed_by_user_id, remarks) VALUES
(1, NULL, 'AVAILABLE', 2, 'Donation posted by Green Spice Restaurant'),
(2, NULL, 'AVAILABLE', 3, 'Donation posted by Grand Palace Hotel'),
(2, 'AVAILABLE', 'REQUESTED', 5, 'Requested by Care & Share Trust'),
(3, NULL, 'AVAILABLE', 2, 'Donation posted by Green Spice Restaurant'),
(4, NULL, 'AVAILABLE', 3, 'Donation posted by Grand Palace Hotel'),
(4, 'AVAILABLE', 'ACCEPTED', 4, 'Accepted by Feeding Hands Foundation'),
(4, 'ACCEPTED', 'PICKED_UP', 4, 'Food picked up by NGO volunteer van'),
(4, 'PICKED_UP', 'DELIVERED', 4, 'Delivered to shelter beneficiaries');
