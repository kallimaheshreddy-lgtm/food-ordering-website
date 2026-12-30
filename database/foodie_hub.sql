-- =====================================================================
-- FOODIE HUB - Complete MySQL Database Schema & Initial Catalog Data
-- Compatible with MySQL 8.0+ / MariaDB 10.6+ / Aiven / TiDB / Railway
-- =====================================================================
-- Setup Instructions:
--   1. Run this script in MySQL Workbench, phpMyAdmin, or CLI:
--        mysql -u root -p < database/foodie_hub.sql
--   2. Then run the backend seed script to create hashed Admin & Demo User accounts:
--        cd backend && npm run seed
--      (Passphrases are never stored in plaintext inside SQL!)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS foodie_hub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE foodie_hub;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Drop tables in dependency-safe order if re-importing cleanly
-- (Comment these out if preserving existing production data)
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS wishlists;
DROP TABLE IF EXISTS order_otps;
DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS cart_items;
DROP TABLE IF EXISTS addresses;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS food_items;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- 1. USERS (Customer accounts)
-- =====================================================================
CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  clerk_user_id VARCHAR(128) DEFAULT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_clerk_id (clerk_user_id),
  KEY idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 2. ADMINS (Separate privileged accounts table)
-- =====================================================================
CREATE TABLE admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'admin', 'manager') NOT NULL DEFAULT 'admin',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 3. CATEGORIES (9 core categories + admin-manageable)
-- =====================================================================
CREATE TABLE categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  image_url VARCHAR(500) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug),
  UNIQUE KEY uq_categories_name (name),
  KEY idx_categories_active_order (is_active, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 4. FOOD ITEMS
-- =====================================================================
CREATE TABLE food_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(140) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  original_price DECIMAL(10, 2) DEFAULT NULL,
  image_url VARCHAR(500) NOT NULL,
  is_veg TINYINT(1) NOT NULL DEFAULT 1,
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  is_bestseller TINYINT(1) NOT NULL DEFAULT 0,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  rating_avg DECIMAL(3, 2) NOT NULL DEFAULT 4.50,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  prep_time_mins INT UNSIGNED NOT NULL DEFAULT 20,
  calories INT UNSIGNED DEFAULT NULL,
  serving_size VARCHAR(60) DEFAULT '1 Serving',
  spice_level ENUM('Mild', 'Medium', 'Hot', 'Sweet', 'None') NOT NULL DEFAULT 'Medium',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_food_items_slug (slug),
  KEY idx_food_category (category_id),
  KEY idx_food_veg (is_veg),
  KEY idx_food_popular (is_popular),
  KEY idx_food_bestseller (is_bestseller),
  KEY idx_food_available_price (is_available, price),
  FULLTEXT KEY ft_food_search (name, description),
  CONSTRAINT fk_food_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 5. CART ITEMS (Persistent server-side cart for authenticated users)
-- =====================================================================
CREATE TABLE cart_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  food_item_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cart_user_food (user_id, food_item_id),
  KEY idx_cart_user (user_id),
  CONSTRAINT fk_cart_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_cart_food_item
    FOREIGN KEY (food_item_id) REFERENCES food_items(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 6. ADDRESSES (Saved customer delivery addresses)
-- =====================================================================
CREATE TABLE addresses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  label VARCHAR(40) NOT NULL DEFAULT 'Home',
  recipient_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255) DEFAULT NULL,
  landmark VARCHAR(150) DEFAULT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL DEFAULT 'Karnataka',
  pincode VARCHAR(10) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_addresses_user (user_id),
  CONSTRAINT fk_addresses_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 7. COUPONS (Discounts & special offers)
-- =====================================================================
CREATE TABLE coupons (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  discount_type ENUM('percentage', 'flat') NOT NULL DEFAULT 'percentage',
  discount_value DECIMAL(10, 2) NOT NULL,
  min_order_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  max_discount_amount DECIMAL(10, 2) DEFAULT NULL,
  usage_limit INT UNSIGNED DEFAULT NULL,
  used_count INT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATETIME DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_coupons_code (code),
  KEY idx_coupons_active (is_active, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 8. ORDERS
-- =====================================================================
CREATE TABLE orders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_number VARCHAR(32) NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  address_id INT UNSIGNED DEFAULT NULL,
  coupon_id INT UNSIGNED DEFAULT NULL,
  coupon_code VARCHAR(40) DEFAULT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  delivery_address VARCHAR(500) NOT NULL,
  city VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  special_instructions VARCHAR(300) DEFAULT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  delivery_charge DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  grand_total DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('COD', 'UPI', 'ONLINE') NOT NULL DEFAULT 'COD',
  payment_status ENUM('Pending', 'Paid', 'Failed', 'Refunded') NOT NULL DEFAULT 'Pending',
  order_status ENUM(
    'Pending',
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ) NOT NULL DEFAULT 'Pending',
  cancellation_reason VARCHAR(255) DEFAULT NULL,
  cancelled_at DATETIME DEFAULT NULL,
  estimated_delivery_at DATETIME DEFAULT NULL,
  delivered_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_number (order_number),
  KEY idx_orders_user (user_id),
  KEY idx_orders_status (order_status),
  KEY idx_orders_created (created_at),
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_orders_address
    FOREIGN KEY (address_id) REFERENCES addresses(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_orders_coupon
    FOREIGN KEY (coupon_id) REFERENCES coupons(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 9. ORDER ITEMS (Snapshot of purchased dish prices/names)
-- =====================================================================
CREATE TABLE order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  food_item_id INT UNSIGNED DEFAULT NULL,
  item_name VARCHAR(140) NOT NULL,
  item_image VARCHAR(500) DEFAULT NULL,
  is_veg TINYINT(1) NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  line_total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_order_items_food
    FOREIGN KEY (food_item_id) REFERENCES food_items(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 10. PAYMENTS (Sandbox/test-mode metadata only — NEVER stores card data)
-- =====================================================================
CREATE TABLE payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  payment_method ENUM('COD', 'UPI', 'ONLINE') NOT NULL,
  gateway_name VARCHAR(60) NOT NULL DEFAULT 'FoodiePay Sandbox',
  transaction_ref VARCHAR(100) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  status ENUM('Pending', 'Success', 'Failed', 'Refunded') NOT NULL DEFAULT 'Pending',
  upi_handle_masked VARCHAR(80) DEFAULT NULL,
  payment_notes VARCHAR(255) DEFAULT NULL,
  paid_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_ref (transaction_ref),
  KEY idx_payments_order (order_id),
  KEY idx_payments_user (user_id),
  CONSTRAINT fk_payments_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_payments_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 11. WISHLISTS (Saved favorite dishes)
-- =====================================================================
CREATE TABLE wishlists (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  food_item_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_wishlist_user_food (user_id, food_item_id),
  KEY idx_wishlist_user (user_id),
  CONSTRAINT fk_wishlist_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_wishlist_food
    FOREIGN KEY (food_item_id) REFERENCES food_items(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 12. REVIEWS (Customer ratings & testimonials)
-- =====================================================================
CREATE TABLE reviews (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED DEFAULT NULL,
  food_item_id INT UNSIGNED DEFAULT NULL,
  reviewer_name VARCHAR(120) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT NOT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_approved TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_reviews_food (food_item_id),
  KEY idx_reviews_featured (is_featured, is_approved),
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_reviews_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_reviews_food
    FOREIGN KEY (food_item_id) REFERENCES food_items(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 13. PASSWORD RESET TOKENS (Hashed, single-use, expiring)
-- =====================================================================
CREATE TABLE password_reset_tokens (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reset_token_hash (token_hash),
  KEY idx_reset_user (user_id),
  CONSTRAINT fk_reset_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 14. ORDER OTPS (Email OTP verification via Resend before checkout)
-- =====================================================================
CREATE TABLE order_otps (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  email VARCHAR(160) NOT NULL,
  otp_hash CHAR(64) NOT NULL,
  verification_token_hash CHAR(64) DEFAULT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME DEFAULT NULL,
  used_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_order_otps_vtoken (verification_token_hash),
  KEY idx_order_otps_user (user_id),
  KEY idx_order_otps_email (email),
  CONSTRAINT fk_order_otps_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- SEED DATA: 9 CATEGORIES
-- =====================================================================
INSERT INTO categories (id, name, slug, description, image_url, display_order, is_active) VALUES
(1, 'Pizza', 'pizza', 'Stone-baked artisan crusts topped with rich San Marzano sauce and bubbling mozzarella.', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 1, 1),
(2, 'Burgers', 'burgers', 'Juicy flame-grilled patties layered in toasted brioche buns with signature sauces.', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80', 2, 1),
(3, 'Biryani', 'biryani', 'Slow-cooked dum biryanis fragrant with aged basmati rice, saffron, and whole spices.', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80', 3, 1),
(4, 'Chinese', 'chinese', 'Wok-tossed noodles, crisp starters, and bold Indo-Chinese gravies made fresh to order.', 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80', 4, 1),
(5, 'South Indian', 'south-indian', 'Crisp golden dosas, pillowy idlis, and aromatic filter coffee straight from the south.', 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80', 5, 1),
(6, 'North Indian', 'north-indian', 'Velvety curries, smoky tandoori breads, and royal Mughlai classics.', 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80', 6, 1),
(7, 'Desserts', 'desserts', 'Decadent warm brownies, traditional Indian mithai, and classic patisserie delights.', 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80', 7, 1),
(8, 'Beverages', 'beverages', 'Chilled cold coffees, freshly pressed juices, classic lassi, and craft mocktails.', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=80', 8, 1),
(9, 'Ice Cream', 'ice-cream', 'Small-batch creamy scoops, Belgian chocolate sundaes, and authentic malai kulfi.', 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=900&q=80', 9, 1);

-- =====================================================================
-- SEED DATA: 36 CURATED FOOD ITEMS (4 per category)
-- =====================================================================
INSERT INTO food_items (category_id, name, slug, description, price, original_price, image_url, is_veg, is_popular, is_bestseller, is_available, rating_avg, rating_count, prep_time_mins, calories, serving_size, spice_level) VALUES
-- PIZZA
(1, 'Classic Margherita Pizza', 'classic-margherita-pizza', 'Hand-stretched sourdough crust layered with crushed Italian tomatoes, fresh buffalo mozzarella, sweet basil leaves, and extra-virgin olive oil.', 299.00, 369.00, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.80, 312, 22, 680, 'Medium 10"', 'Mild'),
(1, 'Smoked Pepperoni Feast', 'smoked-pepperoni-feast', 'Wood-fired pizza generously topped with crispy smoked pepperoni, aged mozzarella, oregano, and a drizzle of hot chili honey.', 449.00, 529.00, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80', 0, 1, 1, 1, 4.90, 274, 24, 890, 'Medium 10"', 'Medium'),
(1, 'Tandoori Paneer Tikka Pizza', 'tandoori-paneer-tikka-pizza', 'Char-grilled spiced paneer cubes, roasted red onions, bell peppers, and mint mayo swirl on a crisp golden crust.', 389.00, 449.00, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.70, 198, 25, 760, 'Medium 10"', 'Hot'),
(1, 'Truffle Mushroom Quattro', 'truffle-mushroom-quattro', 'Wild cremini mushrooms, roasted garlic, four artisan cheeses, thyme, and delicate white truffle oil finish.', 429.00, 499.00, 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.65, 118, 24, 720, 'Medium 10"', 'Mild'),

-- BURGERS
(2, 'Classic Smash Cheeseburger', 'classic-smash-cheeseburger', 'Double seared tender patty with melted aged cheddar, caramelized onions, crisp pickles, and house smoky burger sauce on toasted brioche.', 249.00, 299.00, 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80', 0, 1, 1, 1, 4.85, 340, 15, 650, 'Single Burger', 'Medium'),
(2, 'Crispy Paneer Royale Burger', 'crispy-paneer-royale-burger', 'Golden panko-crusted cottage cheese slab topped with pickled jalapenos, crunchy slaw, and peri-peri aioli.', 219.00, 269.00, 'https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.60, 182, 16, 590, 'Single Burger', 'Medium'),
(2, 'Fiery Peri-Peri Chicken Burger', 'fiery-peri-peri-chicken-burger', 'Juicy flame-grilled chicken thigh glazed in smoky peri-peri sauce with iceberg lettuce, tomato, and garlic herb mayo.', 269.00, 319.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80', 0, 0, 1, 1, 4.75, 229, 16, 610, 'Single Burger', 'Hot'),
(2, 'Garden Avocado Crunch Burger', 'garden-avocado-crunch-burger', 'Herb-spiced chickpea and roasted corn patty paired with smashed avocado, arugula, and tangy citrus dressing.', 209.00, 249.00, 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.50, 96, 15, 510, 'Single Burger', 'Mild'),

-- BIRYANI
(3, 'Hyderabadi Chicken Dum Biryani', 'hyderabadi-chicken-dum-biryani', 'Authentic saffron-infused aged basmati rice sealed and slow-cooked with marinated chicken, crisp birista, fresh mint, and served with mirchi ka salan & raita.', 349.00, 399.00, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80', 0, 1, 1, 1, 4.95, 520, 25, 780, 'Serves 1-2', 'Hot'),
(3, 'Royal Subz Dum Biryani', 'royal-subz-dum-biryani', 'Fragrant long-grain basmati rice layered with spiced seasonal vegetables, paneer, roasted cashews, saffron milk, and caramelized shallots.', 279.00, 329.00, 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.70, 245, 22, 620, 'Serves 1-2', 'Medium'),
(3, 'Lucknowi Mutton Galouti Biryani', 'lucknowi-mutton-galouti-biryani', 'Tender slow-braised mutton cooked in aromatic kewra and whole garam masala layered beneath fluffy saffron rice.', 469.00, 549.00, 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=900&q=80', 0, 0, 1, 1, 4.90, 189, 30, 860, 'Serves 1-2', 'Medium'),
(3, 'Paneer Tikka Matka Biryani', 'paneer-tikka-matka-biryani', 'Smoky tandoor-roasted paneer chunks folded into spiced dum rice baked in a traditional clay pot with raita.', 319.00, 369.00, 'https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.75, 164, 25, 690, 'Serves 1-2', 'Medium'),

-- CHINESE
(4, 'Schezwan Hakka Noodles', 'schezwan-hakka-noodles', 'High-flame wok-tossed thin noodles with crunchy julienned vegetables, charred garlic, spring onions, and bold roasted Schezwan chili oil.', 229.00, 269.00, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.70, 268, 15, 540, 'Full Bowl', 'Hot'),
(4, 'Crispy Chili Chicken', 'crispy-chili-chicken', 'Golden-fried chicken morsels tossed in a glossy soy-garlic chili glaze with capsicum, onions, and toasted sesame seeds.', 289.00, 339.00, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=900&q=80', 0, 1, 0, 1, 4.80, 215, 18, 580, '8 Pieces', 'Hot'),
(4, 'Veg Manchurian Gravy', 'veg-manchurian-gravy', 'Crisp handcrafted vegetable dumplings simmered in a savory ginger, garlic, cilantro, and dark soy reduction.', 219.00, 259.00, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.55, 144, 18, 490, 'Full Bowl', 'Medium'),
(4, 'Burnt Garlic Fried Rice', 'burnt-garlic-fried-rice', 'Fluffy jasmine rice flash-fried with crispy golden garlic chips, eggless seasoning, edamame, and scallions.', 239.00, 279.00, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.60, 132, 15, 520, 'Full Bowl', 'Mild'),

-- SOUTH INDIAN
(5, 'Mysore Masala Dosa', 'mysore-masala-dosa', 'Paper-thin fermented rice crepe smeared with spicy red garlic chutney, golden ghee, and stuffed with spiced potato palya. Served with sambar & 3 chutneys.', 169.00, 199.00, 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.85, 389, 14, 420, '1 Large Dosa', 'Medium'),
(5, 'Steamed Idli Vada Combo', 'steamed-idli-vada-combo', 'Two cloud-soft steamed rice idlis and one crisp medu vada accompanied by piping hot drumstick sambar and fresh coconut chutney.', 129.00, 159.00, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.75, 256, 12, 340, '3 Pieces + Sides', 'Mild'),
(5, 'Ghee Roast Plain Dosa', 'ghee-roast-plain-dosa', 'Ultra-crisp cone dosa roasted generously in pure cow ghee until caramelized and golden brown.', 149.00, 179.00, 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.65, 171, 12, 380, '1 Large Dosa', 'Mild'),
(5, 'Malabar Chicken Curry & Appam', 'malabar-chicken-curry-appam', 'Coastal slow-simmered coconut chicken curry infused with curry leaves and black pepper, served with two lacy soft appams.', 329.00, 389.00, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80', 0, 0, 0, 1, 4.80, 127, 22, 610, 'Serves 1', 'Medium'),

-- NORTH INDIAN
(6, 'Old Delhi Butter Chicken', 'old-delhi-butter-chicken', 'Charcoal-grilled chicken tikka simmered gently in a velvety heirloom tomato, cultured butter, cream, and roasted kasuri methi gravy.', 369.00, 429.00, 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=80', 0, 1, 1, 1, 4.95, 488, 22, 720, 'Serves 2', 'Mild'),
(6, 'Paneer Butter Masala', 'paneer-butter-masala', 'Soft artisanal paneer cubes enveloped in a rich cashew-tomato makhani sauce finished with warm spices and fresh cream.', 299.00, 349.00, 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.85, 392, 20, 640, 'Serves 2', 'Mild'),
(6, 'Dal Makhani Overnight', 'dal-makhani-overnight', 'Whole black urad lentils slow-simmered over embers for 18 hours with white butter, ginger juliennes, and delicate tomato puree.', 269.00, 319.00, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.80, 214, 18, 530, 'Serves 2', 'Mild'),
(6, 'Garlic Butter Naan Basket', 'garlic-butter-naan-basket', 'Two freshly slapped tandoori flatbreads brushed with roasted garlic butter, flaky sea salt, and chopped coriander.', 119.00, 149.00, 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.70, 298, 10, 390, '2 Pieces', 'Mild'),

-- DESSERTS
(7, 'Molten Chocolate Lava Cake', 'molten-chocolate-lava-cake', 'Warm dark Belgian chocolate cake baked to order with a luscious flowing ganache center and light cocoa dusting.', 189.00, 229.00, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.90, 336, 12, 460, '1 Warm Cake', 'Sweet'),
(7, 'Royal Shahi Gulab Jamun', 'royal-shahi-gulab-jamun', 'Soft khoya dumplings fried golden in pure ghee and soaked in warm cardamom, saffron, and rosewater syrup garnished with pistachios.', 139.00, 169.00, 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.85, 228, 10, 410, '3 Pieces', 'Sweet'),
(7, 'Classic New York Cheesecake', 'classic-new-york-cheesecake', 'Silky baked cream cheese cake atop a buttery digestive crumb base drizzled with tart berry compote.', 229.00, 279.00, 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.75, 148, 8, 490, '1 Slice', 'Sweet'),
(7, 'Caramel Espresso Tiramisu', 'caramel-espresso-tiramisu', 'Delicate espresso-soaked savoiardi layered with whipped mascarpone mousse and dusted generously with Dutch cocoa.', 249.00, 299.00, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.80, 112, 8, 430, '1 Jar', 'Sweet'),

-- BEVERAGES
(8, 'Belgian Cold Coffee', 'belgian-cold-coffee', 'Double-shot roasted Arabica espresso blended velvety with chilled milk, Belgian dark cocoa, and whipped cream.', 149.00, 179.00, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.85, 290, 6, 260, '350 ml', 'Sweet'),
(8, 'Fresh Alphonso Mango Lassi', 'fresh-alphonso-mango-lassi', 'Thick churned yogurt smoothie blended with ripe Alphonso mango pulp, green cardamom, and crushed pistachios.', 139.00, 169.00, 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.80, 204, 6, 280, '350 ml', 'Sweet'),
(8, 'Sparkling Mint Citrus Mojito', 'sparkling-mint-citrus-mojito', 'Crushed garden mint, fresh lime wedges, cane sugar, and sparkling chilled soda for an instant refresher.', 119.00, 149.00, 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.65, 145, 5, 110, '350 ml', 'None'),
(8, 'Madras Filter Coffee', 'madras-filter-coffee', 'Traditional brass-davara decoction coffee frothed high with farm-fresh boiled milk and subtle sweetness.', 99.00, 119.00, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.90, 187, 5, 140, '200 ml', 'Sweet'),

-- ICE CREAM
(9, 'Belgian Dark Chocolate Scoop', 'belgian-dark-chocolate-scoop', 'Rich 70% dark chocolate churned slow into a dense, velvety artisan scoop topped with chocolate shavings.', 159.00, 189.00, 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=900&q=80', 1, 1, 1, 1, 4.90, 241, 5, 310, 'Double Scoop', 'Sweet'),
(9, 'Kesar Pista Malai Kulfi', 'kesar-pista-malai-kulfi', 'Traditional slow-reduced milk kulfi studded with roasted green pistachios, Kashmiri saffron strands, and rabri drizzle.', 129.00, 159.00, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=80', 1, 1, 0, 1, 4.85, 198, 5, 290, '2 Pieces', 'Sweet'),
(9, 'Madagascar Vanilla Bean Sundae', 'madagascar-vanilla-bean-sundae', 'Creamy vanilla bean scoops crowned with warm salted caramel sauce, candied walnuts, and crisp waffle shard.', 179.00, 219.00, 'https://images.unsplash.com/photo-1570197788417-0e82375c9371?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.70, 126, 5, 380, 'Sundae Cup', 'Sweet'),
(9, 'Strawberry Cream Swirl Tub', 'strawberry-cream-swirl-tub', 'Fresh hill-strawberry compote rippled through farm-cream ice cream with zero artificial colors.', 149.00, 179.00, 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?auto=format&fit=crop&w=900&q=80', 1, 0, 0, 1, 4.65, 108, 5, 270, 'Double Scoop', 'Sweet');

-- =====================================================================
-- SEED DATA: COUPONS & OFFERS
-- =====================================================================
INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, expires_at, is_active) VALUES
('WELCOME50', '50% Off First Feast', 'Get 50% off up to ₹150 on orders above ₹299. Welcome to Foodie Hub!', 'percentage', 50.00, 299.00, 150.00, 5000, '2028-12-31 23:59:59', 1),
('FOODIE100', 'Flat ₹100 Off', 'Save a flat ₹100 on delicious feasts above ₹599.', 'flat', 100.00, 599.00, 100.00, 5000, '2028-12-31 23:59:59', 1),
('FEAST20', '20% Weekend Treat', 'Enjoy 20% off up to ₹200 on orders of ₹499 and above.', 'percentage', 20.00, 499.00, 200.00, 5000, '2028-12-31 23:59:59', 1),
('DESSERT60', 'Flat ₹60 Sweet Deal', 'Flat ₹60 instant discount on orders above ₹349.', 'flat', 60.00, 349.00, 60.00, 2000, '2028-12-31 23:59:59', 1);

-- =====================================================================
-- SEED DATA: FEATURED CUSTOMER REVIEWS
-- =====================================================================
INSERT INTO reviews (user_id, food_item_id, reviewer_name, rating, comment, is_featured, is_approved) VALUES
(NULL, 9, 'Priya Nair', 5, 'The Hyderabadi Dum Biryani arrived piping hot in sealed packaging. Every grain was fragrant with saffron and the salan was restaurant perfection.', 1, 1),
(NULL, 1, 'Rohan Deshmukh', 5, 'Hands down the cleanest food ordering experience. Our Margherita Pizza and Cold Coffee reached in 26 minutes, crispy crust intact!', 1, 1),
(NULL, 21, 'Ananya Iyer', 5, 'Ordered Old Delhi Butter Chicken with Garlic Naan for a family dinner. Rich, authentic flavors and zero greasiness — everyone loved it.', 1, 1),
(NULL, 17, 'Karthik Reddy', 5, 'Mysore Masala Dosa stayed wonderfully crisp even on delivery, and the three chutneys tasted freshly ground. Instant repeat order!', 1, 1),
(NULL, 25, 'Meera Kulkarni', 4, 'The Molten Chocolate Lava Cake paired with Belgian Dark Chocolate scoop is pure bliss after a long workday.', 1, 1),
(NULL, 5, 'Siddharth Verma', 5, 'Classic Smash Cheeseburger hits every single note — toasted brioche, juicy sear, balanced sauce. Foodie Hub never misses.', 1, 1);
