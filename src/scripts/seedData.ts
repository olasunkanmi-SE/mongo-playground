import 'reflect-metadata';
import dotenv from 'dotenv';
import { faker } from '@faker-js/faker';
import { Product, Customer, Order, Inventory } from '../models';
import { logger } from '../config/logger';
import { connectDatabase, disconnectDatabase } from '../config/database';

// Load environment variables
dotenv.config();

// Seed data configuration
const SEED_CONFIG = {
  customers: 50,
  products: 100,
  orders: 150,
  inventoryRecords: 100,
};

// Sample categories and brands for realistic data
const CATEGORIES = [
  'Clothing',
  'Footwear',
  'Accessories',
  'Sportswear',
  'Outerwear',
  'Denim',
  'Formal Wear',
  'Casual Wear',
  'Activewear',
  'Swimwear',
];

const BRANDS = [
  'Nike',
  'Adidas',
  'Zara',
  'H&M',
  'Uniqlo',
  'Forever 21',
  'Topshop',
  'ASOS',
  'Primark',
  'Next',
  'Marks & Spencer',
];

const WAREHOUSES = [
  { code: 'LON01', name: 'London Central', city: 'London' },
  { code: 'MAN01', name: 'Manchester North', city: 'Manchester' },
  { code: 'BIR01', name: 'Birmingham Hub', city: 'Birmingham' },
  { code: 'GLG01', name: 'Glasgow Distribution', city: 'Glasgow' },
];

// Generate realistic customer data
async function seedCustomers() {
  logger.info('🧑‍🤝‍🧑 Seeding customers...');

  const customers = [];

  for (let i = 0; i < SEED_CONFIG.customers; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();

    const customer = {
      email: faker.internet.email({ firstName, lastName }).toLowerCase(),
      firstName,
      lastName,
      phone: faker.phone.number(),
      dateOfBirth: faker.date.birthdate({ min: 18, max: 80, mode: 'age' }),
      gender: faker.helpers.arrayElement([
        'male',
        'female',
        'other',
        'prefer-not-to-say',
      ]),
      addresses: [
        {
          id: faker.string.uuid(),
          type: 'billing' as const,
          isDefault: true,
          firstName,
          lastName,
          company: faker.datatype.boolean(0.3)
            ? faker.company.name()
            : undefined,
          addressLine1: faker.location.streetAddress(),
          addressLine2: faker.datatype.boolean(0.3)
            ? faker.location.secondaryAddress()
            : undefined,
          city: faker.location.city(),
          state: faker.location.state(),
          postcode: faker.location.zipCode(),
          country: 'UK',
          phone: faker.phone.number(),
        },
        // Some customers have different shipping address
        ...(faker.datatype.boolean(0.4)
          ? [
              {
                id: faker.string.uuid(),
                type: 'shipping' as const,
                isDefault: true,
                firstName,
                lastName,
                addressLine1: faker.location.streetAddress(),
                addressLine2: faker.datatype.boolean(0.3)
                  ? faker.location.secondaryAddress()
                  : undefined,
                city: faker.location.city(),
                state: faker.location.state(),
                postcode: faker.location.zipCode(),
                country: 'UK',
                phone: faker.phone.number(),
              },
            ]
          : []),
      ],
      preferences: {
        marketing: {
          email: faker.datatype.boolean(0.8),
          sms: faker.datatype.boolean(0.3),
          phone: faker.datatype.boolean(0.1),
        },
        currency: 'GBP',
        language: 'en',
        newsletter: faker.datatype.boolean(0.7),
      },
      loyalty: {
        tierLevel: faker.helpers.arrayElement([
          'bronze',
          'silver',
          'gold',
          'platinum',
        ]),
        points: faker.number.int({ min: 0, max: 5000 }),
        totalSpent: faker.number.float({
          min: 0,
          max: 10000,
          fractionDigits: 2,
        }),
        joinDate: faker.date.past({ years: 3 }),
      },
      tags: faker.helpers.arrayElements(
        [
          'vip',
          'frequent-buyer',
          'first-time',
          'seasonal',
          'sale-hunter',
          'loyalty-member',
          'newsletter-subscriber',
          'mobile-user',
        ],
        { min: 0, max: 3 }
      ),
      status: faker.helpers.arrayElement(['active', 'inactive']),
      lastLoginAt: faker.date.recent({ days: 30 }),
      emailVerifiedAt: faker.date.past({ years: 1 }),
    };

    customers.push(customer);
  }

  await Customer.insertMany(customers);
  logger.info(`✅ Created ${customers.length} customers`);

  return customers;
}

// Generate realistic product data
async function seedProducts() {
  logger.info('🛍️ Seeding products...');

  const products = [];

  for (let i = 0; i < SEED_CONFIG.products; i++) {
    const category = faker.helpers.arrayElement(CATEGORIES);
    const brand = faker.helpers.arrayElement(BRANDS);
    const name = `${brand} ${faker.commerce.productName()}`;

    const basePrice = faker.number.float({
      min: 10,
      max: 500,
      fractionDigits: 2,
    });
    const isOnSale = faker.datatype.boolean(0.3);

    const product = {
      sku: `${brand.substring(0, 3).toUpperCase()}-${faker.string.alphanumeric(8).toUpperCase()}`,
      name,
      description: faker.commerce.productDescription(),
      category,
      brand,
      price: {
        base: basePrice,
        sale: isOnSale
          ? faker.number.float({
              min: basePrice * 0.5,
              max: basePrice * 0.9,
              fractionDigits: 2,
            })
          : undefined,
        currency: 'GBP',
      },
      variants: faker.helpers.arrayElements([
        { name: 'Size', values: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
        {
          name: 'Color',
          values: ['Black', 'White', 'Navy', 'Red', 'Blue', 'Green'],
        },
      ]),
      inventory: {
        quantity: faker.number.int({ min: 0, max: 1000 }),
        lowStockThreshold: faker.number.int({ min: 5, max: 50 }),
        trackQuantity: true,
      },
      seo: {
        slug: faker.helpers.slugify(name).toLowerCase(),
        metaTitle: name,
        metaDescription: faker.lorem.sentence(),
        keywords: [
          category.toLowerCase(),
          brand.toLowerCase(),
          ...faker.lorem.words(3).split(' '),
        ],
      },
      images: [
        {
          url: faker.image.url({ width: 800, height: 600 }),
          alt: `${name} - Main Image`,
          isPrimary: true,
        },
        {
          url: faker.image.url({ width: 800, height: 600 }),
          alt: `${name} - Side View`,
          isPrimary: false,
        },
      ],
      tags: faker.helpers.arrayElements(
        [
          'bestseller',
          'new-arrival',
          'trending',
          'eco-friendly',
          'limited-edition',
          'premium',
          'classic',
          'seasonal',
          'sale',
          'featured',
        ],
        { min: 1, max: 4 }
      ),
      status: faker.helpers.arrayElement(['active', 'draft', 'archived']),
      weight: faker.number.float({ min: 0.1, max: 5, fractionDigits: 2 }),
      dimensions: {
        length: faker.number.float({ min: 10, max: 100, fractionDigits: 1 }),
        width: faker.number.float({ min: 10, max: 100, fractionDigits: 1 }),
        height: faker.number.float({ min: 1, max: 50, fractionDigits: 1 }),
      },
      supplier: {
        name: faker.company.name(),
        sku: faker.string.alphanumeric(10).toUpperCase(),
        leadTime: faker.number.int({ min: 1, max: 30 }),
      },
    };

    products.push(product);
  }

  await Product.insertMany(products);
  logger.info(`✅ Created ${products.length} products`);

  return products;
}

// Generate inventory records
async function seedInventory(products: any[]) {
  logger.info('📦 Seeding inventory...');

  const inventoryRecords = [];

  for (let i = 0; i < SEED_CONFIG.inventoryRecords; i++) {
    const product = faker.helpers.arrayElement(products);
    const warehouse = faker.helpers.arrayElement(WAREHOUSES);

    const inventory = {
      productId: product._id,
      sku: product.sku,
      warehouse: {
        code: warehouse.code,
        name: warehouse.name,
        location: {
          city: warehouse.city,
          country: 'UK',
        },
      },
      quantity: faker.number.int({ min: 0, max: 500 }),
      reserved: faker.number.int({ min: 0, max: 50 }),
      reorderPoint: faker.number.int({ min: 10, max: 100 }),
      reorderQuantity: faker.number.int({ min: 50, max: 200 }),
      cost: faker.number.float({ min: 5, max: 300, fractionDigits: 2 }),
      supplier: {
        name: faker.company.name(),
        sku: faker.string.alphanumeric(10).toUpperCase(),
        leadTime: faker.number.int({ min: 1, max: 30 }),
        minOrderQuantity: faker.number.int({ min: 10, max: 100 }),
      },
      movements: [
        {
          type: 'inbound',
          quantity: faker.number.int({ min: 50, max: 200 }),
          reason: 'Initial stock',
          reference: `PO-${faker.string.alphanumeric(8).toUpperCase()}`,
          date: faker.date.past({ years: 1 }),
        },
      ],
    };

    inventoryRecords.push(inventory);
  }

  await Inventory.insertMany(inventoryRecords);
  logger.info(`✅ Created ${inventoryRecords.length} inventory records`);

  return inventoryRecords;
}

// Generate realistic orders
async function seedOrders(customers: any[], products: any[]) {
  logger.info('🛒 Seeding orders...');

  const orders = [];

  for (let i = 0; i < SEED_CONFIG.orders; i++) {
    const customer = faker.helpers.arrayElement(customers);
    const numItems = faker.number.int({ min: 1, max: 5 });
    const orderProducts = faker.helpers.arrayElements(products, numItems);

    const items = orderProducts.map((product: any) => {
      const quantity = faker.number.int({ min: 1, max: 3 });
      const price = product.price.sale || product.price.base;

      return {
        productId: product._id,
        sku: product.sku,
        name: product.name,
        quantity,
        price,
        total: quantity * price,
      };
    });

    const subtotal = items.reduce(
      (sum: number, item: any) => sum + item.total,
      0
    );
    const shipping = subtotal > 50 ? 0 : 4.99; // Free shipping over £50
    const tax = subtotal * 0.2; // 20% VAT
    const total = subtotal + shipping + tax;

    const billingAddress =
      customer.addresses.find((addr: any) => addr.type === 'billing') ||
      customer.addresses[0];
    const shippingAddress =
      customer.addresses.find((addr: any) => addr.type === 'shipping') ||
      billingAddress;

    const order = {
      orderNumber: `ORD-${Date.now()}-${faker.string.numeric(4)}`,
      customer: {
        id: customer._id,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
      },
      items,
      billing: {
        address: billingAddress,
      },
      shipping: {
        address: shippingAddress,
        method: faker.helpers.arrayElement(['standard', 'express', 'next-day']),
        cost: shipping,
        tracking: faker.datatype.boolean(0.8)
          ? {
              number: `TRK${faker.string.alphanumeric(12).toUpperCase()}`,
              carrier: faker.helpers.arrayElement([
                'Royal Mail',
                'DPD',
                'Hermes',
                'UPS',
              ]),
            }
          : undefined,
      },
      payment: {
        method: faker.helpers.arrayElement([
          'card',
          'paypal',
          'apple-pay',
          'google-pay',
        ]),
        status: faker.helpers.arrayElement(['pending', 'completed', 'failed']),
        transactionId: `txn_${faker.string.alphanumeric(16)}`,
        amount: total,
      },
      totals: {
        subtotal,
        shipping,
        tax,
        total,
      },
      status: faker.helpers.arrayElement([
        'pending',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
      ]),
      notes: faker.datatype.boolean(0.2) ? faker.lorem.sentence() : undefined,
      createdAt: faker.date.past({ years: 1 }),
      updatedAt: faker.date.recent({ days: 30 }),
    };

    orders.push(order);
  }

  await Order.insertMany(orders);
  logger.info(`✅ Created ${orders.length} orders`);

  return orders;
}

// Main seeding function
async function seedDatabase() {
  try {
    logger.info('🌱 Starting database seeding...');

    // Connect to database
    await connectDatabase();

    // Clear existing data (optional - remove in production)
    logger.info('🧹 Clearing existing data...');
    await Promise.all([
      Customer.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Inventory.deleteMany({}),
    ]);

    // Seed data in order (due to dependencies)
    const customers = await seedCustomers();
    const products = await seedProducts();
    const inventory = await seedInventory(products);
    const orders = await seedOrders(customers, products);

    logger.info('🎉 Database seeding completed successfully!');
    logger.info(`📊 Summary:`);
    logger.info(`   👥 Customers: ${customers.length}`);
    logger.info(`   🛍️  Products: ${products.length}`);
    logger.info(`   📦 Inventory Records: ${inventory.length}`);
    logger.info(`   🛒 Orders: ${orders.length}`);
  } catch (error) {
    logger.error('❌ Database seeding failed:', error);
    throw error;
  } finally {
    await disconnectDatabase();
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      logger.info('Seeding process completed. Exiting...');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Seeding process failed:', error);
      process.exit(1);
    });
}

export { seedDatabase };
