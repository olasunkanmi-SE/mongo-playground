import 'reflect-metadata';
import dotenv from 'dotenv';
import { Product, Customer, Order, Inventory } from '../models';
import { logger } from '../config/logger';
import { connectDatabase, disconnectDatabase } from '../config/database';

// Load environment variables
dotenv.config();

// Sample data without external dependencies
const sampleProducts = [
  {
    sku: 'NIK-001-BLK',
    name: 'Nike Air Max 90 Black',
    description: 'Classic Nike Air Max 90 sneakers in black colorway',
    category: {
      id: 'cat_footwear',
      name: 'Footwear',
      path: ['Fashion', 'Footwear'],
    },
    brand: {
      id: 'brand_nike',
      name: 'Nike',
    },
    pricing: {
      basePrice: 119.99,
      currency: 'GBP',
    },
    inventory: {
      stockQuantity: 150,
      lowStockThreshold: 20,
      variants: [
        { size: '7', color: 'Black', sku: 'NIK-001-BLK-7', quantity: 25 },
        { size: '8', color: 'Black', sku: 'NIK-001-BLK-8', quantity: 30 },
        { size: '9', color: 'Black', sku: 'NIK-001-BLK-9', quantity: 35 },
      ],
    },
    attributes: {
      color: ['Black'],
      size: ['7', '8', '9', '10', '11'],
      material: 'Synthetic Leather',
      gender: 'unisex',
      season: 'all-year',
    },
    seo: {
      slug: 'nike-air-max-90-black',
      metaTitle: 'Nike Air Max 90 Black - Premium Sneakers',
      metaDescription: 'Shop the iconic Nike Air Max 90 in classic black',
      keywords: ['nike', 'air max', 'sneakers', 'black', 'footwear'],
    },
    images: [
      {
        url: 'https://example.com/nike-air-max-90-black-1.jpg',
        alt: 'Nike Air Max 90 Black',
        primary: true,
        order: 1,
      },
      {
        url: 'https://example.com/nike-air-max-90-black-2.jpg',
        alt: 'Nike Air Max 90 Black Side',
        primary: false,
        order: 2,
      },
    ],
    tags: ['bestseller', 'trending', 'premium'],
    status: 'active',
    specifications: {
      weight: '0.8kg',
      dimensions: { length: 30, width: 12, height: 10 },
    },
    supplier: {
      name: 'Nike Direct',
      contactInfo: { email: 'supplier@nike.com', phone: '+1-800-NIKE' },
      leadTime: 7,
    },
  },
  {
    sku: 'ZAR-002-BLU',
    name: 'Zara Denim Jacket Blue',
    description: 'Classic denim jacket in blue wash',
    category: {
      id: 'cat_outerwear',
      name: 'Outerwear',
      path: ['Fashion', 'Outerwear'],
    },
    brand: {
      id: 'brand_zara',
      name: 'Zara',
    },
    pricing: {
      basePrice: 49.99,
      salePrice: 34.99,
      currency: 'GBP',
    },
    inventory: {
      stockQuantity: 75,
      lowStockThreshold: 15,
      variants: [
        { size: 'S', color: 'Blue', sku: 'ZAR-002-BLU-S', quantity: 15 },
        { size: 'M', color: 'Blue', sku: 'ZAR-002-BLU-M', quantity: 25 },
        { size: 'L', color: 'Blue', sku: 'ZAR-002-BLU-L', quantity: 20 },
      ],
    },
    attributes: {
      color: ['Blue'],
      size: ['XS', 'S', 'M', 'L', 'XL'],
      material: 'Cotton Denim',
      gender: 'unisex',
      season: 'spring',
    },
    seo: {
      slug: 'zara-denim-jacket-blue',
      metaTitle: 'Zara Denim Jacket Blue - Classic Style',
      metaDescription: 'Timeless denim jacket in classic blue wash',
      keywords: ['zara', 'denim', 'jacket', 'blue', 'outerwear'],
    },
    images: [
      {
        url: 'https://example.com/zara-denim-jacket-1.jpg',
        alt: 'Zara Denim Jacket',
        primary: true,
        order: 1,
      },
    ],
    tags: ['sale', 'classic', 'denim'],
    status: 'active',
    specifications: {
      weight: '0.6kg',
      dimensions: { length: 65, width: 50, height: 2 },
    },
    supplier: {
      name: 'Zara Manufacturing',
      contactInfo: { email: 'supplier@zara.com', phone: '+34-900-ZARA' },
      leadTime: 14,
    },
  },
  {
    sku: 'ADI-003-WHT',
    name: 'Adidas Stan Smith White',
    description: 'Iconic Adidas Stan Smith tennis shoes in white',
    category: {
      id: 'cat_footwear',
      name: 'Footwear',
      path: ['Fashion', 'Footwear'],
    },
    brand: {
      id: 'brand_adidas',
      name: 'Adidas',
    },
    pricing: {
      basePrice: 89.99,
      currency: 'GBP',
    },
    inventory: {
      stockQuantity: 200,
      lowStockThreshold: 25,
      variants: [
        { size: '7', color: 'White', sku: 'ADI-003-WHT-7', quantity: 30 },
        { size: '8', color: 'White', sku: 'ADI-003-WHT-8', quantity: 35 },
        { size: '9', color: 'White', sku: 'ADI-003-WHT-9', quantity: 40 },
      ],
    },
    attributes: {
      color: ['White'],
      size: ['6', '7', '8', '9', '10', '11', '12'],
      material: 'Leather',
      gender: 'unisex',
      season: 'all-year',
    },
    seo: {
      slug: 'adidas-stan-smith-white',
      metaTitle: 'Adidas Stan Smith White - Classic Tennis Shoes',
      metaDescription: 'The legendary Adidas Stan Smith in classic white',
      keywords: ['adidas', 'stan smith', 'white', 'tennis', 'classic'],
    },
    images: [
      {
        url: 'https://example.com/adidas-stan-smith-1.jpg',
        alt: 'Adidas Stan Smith',
        primary: true,
        order: 1,
      },
    ],
    tags: ['classic', 'bestseller', 'tennis'],
    status: 'active',
    specifications: {
      weight: '0.7kg',
      dimensions: { length: 29, width: 11, height: 9 },
    },
    supplier: {
      name: 'Adidas Direct',
      contactInfo: { email: 'supplier@adidas.com', phone: '+49-9132-ADIDAS' },
      leadTime: 5,
    },
  },
];

const sampleCustomers = [
  {
    email: 'john.smith@email.com',
    firstName: 'John',
    lastName: 'Smith',
    phone: '+44 7700 900123',
    dateOfBirth: new Date('1985-06-15'),
    gender: 'male',
    addresses: [
      {
        id: 'addr_001',
        type: 'billing',
        isDefault: true,
        firstName: 'John',
        lastName: 'Smith',
        addressLine1: '123 High Street',
        city: 'London',
        state: 'England',
        postcode: 'SW1A 1AA',
        country: 'UK',
        phone: '+44 7700 900123',
      },
    ],
    preferences: {
      marketing: { email: true, sms: false, phone: false },
      currency: 'GBP',
      language: 'en',
      newsletter: true,
    },
    loyalty: {
      tierLevel: 'gold',
      points: 1250,
      totalSpent: 450.5,
      joinDate: new Date('2023-01-15'),
    },
    tags: ['vip', 'frequent-buyer'],
    status: 'active',
    lastLoginAt: new Date('2024-08-10'),
    emailVerifiedAt: new Date('2023-01-15'),
  },
  {
    email: 'sarah.jones@email.com',
    firstName: 'Sarah',
    lastName: 'Jones',
    phone: '+44 7700 900456',
    dateOfBirth: new Date('1992-03-22'),
    gender: 'female',
    addresses: [
      {
        id: 'addr_002',
        type: 'billing',
        isDefault: true,
        firstName: 'Sarah',
        lastName: 'Jones',
        addressLine1: '456 Oxford Street',
        city: 'Manchester',
        state: 'England',
        postcode: 'M1 1AA',
        country: 'UK',
        phone: '+44 7700 900456',
      },
    ],
    preferences: {
      marketing: { email: true, sms: true, phone: false },
      currency: 'GBP',
      language: 'en',
      newsletter: true,
    },
    loyalty: {
      tierLevel: 'silver',
      points: 750,
      totalSpent: 299.99,
      joinDate: new Date('2023-06-10'),
    },
    tags: ['newsletter-subscriber', 'mobile-user'],
    status: 'active',
    lastLoginAt: new Date('2024-08-12'),
    emailVerifiedAt: new Date('2023-06-10'),
  },
];

const sampleInventory = [
  {
    productId: null, // Will be set after products are created
    productSku: 'NIK-001-BLK',
    productName: 'Nike Air Max 90 Black',
    location: {
      warehouseId: 'wh_lon_01',
      warehouseName: 'London Central',
      warehouse: 'LON01',
      aisle: 'A1',
      shelf: '01',
      bin: '001',
    },
    quantity: 150,
    costPerUnit: 60.0,
    reserved: 5,
    reorderPoint: 20,
    reorderQuantity: 100,
    supplier: {
      name: 'Nike Direct',
      sku: 'NIK-AM90-BLK',
      leadTime: 7,
      minOrderQuantity: 50,
    },
    movements: [
      {
        type: 'stock_in',
        quantity: 200,
        reason: 'Initial stock',
        reference: 'PO-2024-001',
        performedBy: 'admin@company.com',
        date: new Date('2024-01-15'),
      },
    ],
  },
  {
    productId: null,
    productSku: 'ZAR-002-BLU',
    productName: 'Zara Denim Jacket Blue',
    location: {
      warehouseId: 'wh_man_01',
      warehouseName: 'Manchester North',
      warehouse: 'MAN01',
      aisle: 'B2',
      shelf: '03',
      bin: '002',
    },
    quantity: 75,
    costPerUnit: 25.0,
    reserved: 3,
    reorderPoint: 15,
    reorderQuantity: 50,
    supplier: {
      name: 'Zara Manufacturing',
      sku: 'ZAR-DJ-BLU',
      leadTime: 14,
      minOrderQuantity: 25,
    },
    movements: [
      {
        type: 'stock_in',
        quantity: 100,
        reason: 'Initial stock',
        reference: 'PO-2024-002',
        performedBy: 'admin@company.com',
        date: new Date('2024-02-01'),
      },
    ],
  },
];

async function seedSampleData() {
  try {
    logger.info('🌱 Starting database seeding with sample data...');

    // Connect to database
    await connectDatabase();

    // Clear existing data
    logger.info('🧹 Clearing existing data...');
    await Promise.all([
      Customer.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Inventory.deleteMany({}),
    ]);

    // Create products
    logger.info('🛍️ Creating products...');
    const createdProducts = await Product.insertMany(sampleProducts);
    logger.info(`✅ Created ${createdProducts.length} products`);

    // Create customers
    logger.info('👥 Creating customers...');
    const createdCustomers = await Customer.insertMany(sampleCustomers);
    logger.info(`✅ Created ${createdCustomers.length} customers`);

    // Update inventory with product IDs and names
    sampleInventory[0].productId = createdProducts[0]._id;
    sampleInventory[0].productName = createdProducts[0].name;
    sampleInventory[1].productId = createdProducts[1]._id;
    sampleInventory[1].productName = createdProducts[1].name;

    // Create inventory
    logger.info('📦 Creating inventory...');
    const createdInventory = await Inventory.insertMany(sampleInventory);
    logger.info(`✅ Created ${createdInventory.length} inventory records`);

    // Create sample orders
    logger.info('🛒 Creating sample orders...');
    const sampleOrders = [
      {
        orderNumber: `ORD-${Date.now()}-001`,
        customer: {
          id: createdCustomers[0]._id,
          email: createdCustomers[0].email,
          firstName: createdCustomers[0].firstName,
          lastName: createdCustomers[0].lastName,
          phone: createdCustomers[0].phone,
        },
        items: [
          {
            productId: createdProducts[0]._id,
            productSku: createdProducts[0].sku,
            productName: createdProducts[0].name,
            quantity: 1,
            unitPrice: createdProducts[0].pricing.basePrice,
            totalPrice: createdProducts[0].pricing.basePrice,
          },
        ],
        billing: {
          address: createdCustomers[0].addresses[0],
        },
        shipping: {
          address: createdCustomers[0].addresses[0],
          method: 'standard',
          cost: 4.99,
          tracking: {
            number: 'TRK123456789',
            carrier: 'Royal Mail',
          },
        },
        payment: {
          method: 'card',
          status: 'completed',
          transactionId: 'txn_1234567890',
          amount: 124.98,
        },
        pricing: {
          subtotal: 119.99,
          shipping: 4.99,
          tax: 24.0,
          total: 148.98,
        },
        status: 'delivered',
        notes: 'Fast delivery requested',
      },
    ];

    const createdOrders = await Order.insertMany(sampleOrders);
    logger.info(`✅ Created ${createdOrders.length} orders`);

    logger.info('🎉 Database seeding completed successfully!');
    logger.info(`📊 Summary:`);
    logger.info(`   👥 Customers: ${createdCustomers.length}`);
    logger.info(`   🛍️  Products: ${createdProducts.length}`);
    logger.info(`   📦 Inventory Records: ${createdInventory.length}`);
    logger.info(`   🛒 Orders: ${createdOrders.length}`);

    // Display some sample data
    logger.info('\n📋 Sample Data Preview:');
    logger.info(
      'Products:',
      createdProducts.map((p) => ({
        sku: p.sku,
        name: p.name,
        price: p.pricing.basePrice,
      }))
    );
    logger.info(
      'Customers:',
      createdCustomers.map((c) => ({
        email: c.email,
        name: `${c.firstName} ${c.lastName}`,
      }))
    );
  } catch (error) {
    logger.error('❌ Database seeding failed:', error);
    throw error;
  } finally {
    await disconnectDatabase();
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedSampleData()
    .then(() => {
      logger.info('Seeding process completed. Exiting...');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Seeding process failed:', error);
      process.exit(1);
    });
}

export { seedSampleData };
