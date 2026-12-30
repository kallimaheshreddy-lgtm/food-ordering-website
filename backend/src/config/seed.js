const bcrypt = require('bcryptjs');
const { pool, testConnection } = require('./db');
require('./env');

async function seedAccountsAndSampleData() {
  await testConnection();
  console.log('Connected to MySQL. Seeding FOODIE HUB accounts...');

  const adminName = process.env.SEED_ADMIN_NAME || 'Foodie Hub Admin';
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@foodiehub.in').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@FoodieHub2026';

  const customerName = process.env.SEED_CUSTOMER_NAME || 'Aarav Sharma';
  const customerEmail = (process.env.SEED_CUSTOMER_EMAIL || 'aarav@foodiehub.in').toLowerCase();
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'Customer@2026';

  const [adminHash, customerHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(customerPassword, 12),
  ]);

  await pool.execute(
    `INSERT INTO admins (full_name, email, password_hash, role, is_active)
     VALUES (?, ?, ?, 'super_admin', 1)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       is_active = 1`,
    [adminName, adminEmail, adminHash]
  );

  await pool.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, is_active)
     VALUES (?, ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       is_active = 1`,
    [customerName, customerEmail, '9876543210', customerHash]
  );

  const [[customer]] = await pool.execute('SELECT id FROM users WHERE email = ?', [customerEmail]);

  if (customer) {
    const [[existingAddr]] = await pool.execute(
      'SELECT COUNT(*) AS count FROM addresses WHERE user_id = ?',
      [customer.id]
    );
    if (existingAddr.count === 0) {
      await pool.execute(
        `INSERT INTO addresses
         (user_id, label, recipient_name, phone, address_line1, address_line2, landmark, city, state, pincode, is_default)
         VALUES (?, 'Home', ?, '9876543210', '42 Indiranagar 100 Feet Road', 'Flat 3B, Oakwood Residency', 'Near CMH Metro', 'Bengaluru', 'Karnataka', '560038', 1)`,
        [customer.id, customerName]
      );
    }

    const [[existingOrder]] = await pool.execute(
      'SELECT COUNT(*) AS count FROM orders WHERE user_id = ?',
      [customer.id]
    );
    if (existingOrder.count === 0) {
      const orderNum = 'FH-DEMO-1001';
      const [orderResult] = await pool.execute(
        `INSERT INTO orders
         (order_number, user_id, customer_name, customer_phone, delivery_address, city, pincode,
          subtotal, delivery_charge, discount_amount, grand_total, payment_method, payment_status,
          order_status, delivered_at)
         VALUES (?, ?, ?, '9876543210', '42 Indiranagar 100 Feet Road, Flat 3B, Oakwood Residency',
          'Bengaluru', '560038', 648.00, 0.00, 100.00, 548.00, 'UPI', 'Paid', 'Delivered', NOW())`,
        [orderNum, customer.id, customerName]
      );

      const orderId = orderResult.insertId;
      await pool.execute(
        `INSERT INTO order_items (order_id, food_item_id, item_name, item_image, is_veg, unit_price, quantity, line_total)
         VALUES
         (?, 9, 'Hyderabadi Chicken Dum Biryani', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80', 0, 349.00, 1, 349.00),
         (?, 1, 'Classic Margherita Pizza', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80', 1, 299.00, 1, 299.00)`,
        [orderId, orderId]
      );
      await pool.execute(
        `INSERT INTO payments (order_id, user_id, payment_method, gateway_name, transaction_ref, amount, status, upi_handle_masked, paid_at)
         VALUES (?, ?, 'UPI', 'FoodiePay Sandbox', 'FP-UPI-DEMO1001', 548.00, 'Success', 'aa***@okaxis', NOW())`,
        [orderId, customer.id]
      );
    }
  }

  console.log('Seed complete!');
  console.log(`Admin login   -> Email: ${adminEmail} | Password: ${adminPassword}`);
  console.log(`Customer login -> Email: ${customerEmail} | Password: ${customerPassword}`);
}

seedAccountsAndSampleData()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
