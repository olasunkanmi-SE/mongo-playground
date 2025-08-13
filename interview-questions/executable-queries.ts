import 'reflect-metadata';
import dotenv from 'dotenv';
import { Product, Customer, Order, Inventory } from '../src/models';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { logger } from '../src/config/logger';

// Load environment variables
dotenv.config();

/**
 * Executable MongoDB Query Examples
 * Run these queries against your seeded database to practice for interviews
 */

class QueryExamples {
  // BASIC QUERIES
  static async basicQueries() {
    logger.info('🔍 Running Basic Queries...');

    console.log('\n1. Find all active products:');
    const activeProducts = await Product.find({ status: 'active' });
    console.log(`Found ${activeProducts.length} active products`);
    activeProducts.forEach((p) =>
      console.log(`- ${p.name} (${p.sku}) - £${p.pricing.basePrice}`)
    );

    console.log('\n2. Find products in price range £50-£150:');
    const priceRangeProducts = await Product.find({
      'pricing.basePrice': { $gte: 50, $lte: 150 },
    });
    priceRangeProducts.forEach((p) =>
      console.log(`- ${p.name} - £${p.pricing.basePrice}`)
    );

    console.log('\n3. Find VIP customers (Gold/Platinum):');
    const vipCustomers = await Customer.find({
      'loyalty.tierLevel': { $in: ['gold', 'platinum'] },
    });
    vipCustomers.forEach((c) =>
      console.log(`- ${c.fullName} (${c.email}) - ${c.loyalty?.tierLevel} tier`)
    );
  }

  // INTERMEDIATE QUERIES
  static async intermediateQueries() {
    logger.info('🔍 Running Intermediate Queries...');

    console.log('\n4. Find products with low stock:');
    const lowStockProducts = await Product.find({
      $expr: {
        $lt: ['$inventory.stockQuantity', '$inventory.lowStockThreshold'],
      },
    });
    console.log(`Found ${lowStockProducts.length} products with low stock`);
    lowStockProducts.forEach((p) =>
      console.log(
        `- ${p.name}: ${p.inventory.stockQuantity}/${p.inventory.lowStockThreshold}`
      )
    );

    console.log('\n5. Search products by brand:');
    const nikeProducts = await Product.find({
      'brand.name': { $regex: 'nike', $options: 'i' },
    });
    nikeProducts.forEach((p) => console.log(`- ${p.name} by ${p.brand.name}`));

    console.log('\n6. Find customers with high loyalty points:');
    const loyalCustomers = await Customer.find({
      'loyalty.points': { $gte: 1000 },
    }).sort({ 'loyalty.points': -1 });
    loyalCustomers.forEach((c) =>
      console.log(`- ${c.fullName}: ${c.loyalty?.points} points`)
    );
  }

  // ADVANCED AGGREGATION QUERIES
  static async advancedQueries() {
    logger.info('🔍 Running Advanced Aggregation Queries...');

    console.log('\n7. Calculate inventory value by warehouse:');
    const inventoryValue = await Inventory.aggregate([
      {
        $group: {
          _id: '$location.warehouseName',
          totalValue: {
            $sum: { $multiply: ['$quantity', '$costPerUnit'] },
          },
          totalItems: { $sum: '$quantity' },
          productCount: { $sum: 1 },
        },
      },
      {
        $sort: { totalValue: -1 },
      },
    ]);

    console.log('Inventory value by warehouse:');
    inventoryValue.forEach((w) =>
      console.log(
        `- ${w._id}: £${w.totalValue.toFixed(2)} (${w.totalItems} items, ${w.productCount} products)`
      )
    );

    console.log('\n8. Product sales analysis:');
    const salesAnalysis = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productSku',
          productName: { $first: '$items.productName' },
          totalQuantitySold: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.totalPrice' },
          orderCount: { $sum: 1 },
        },
      },
      {
        $sort: { totalQuantitySold: -1 },
      },
    ]);

    console.log('Product sales performance:');
    salesAnalysis.forEach((s) =>
      console.log(
        `- ${s.productName}: ${s.totalQuantitySold} sold, £${s.totalRevenue?.toFixed(2)} revenue`
      )
    );

    console.log('\n9. Customer lifetime value:');
    const customerLTV = await Order.aggregate([
      {
        $group: {
          _id: '$customer.id',
          customerEmail: { $first: '$customer.email' },
          customerName: {
            $first: {
              $concat: ['$customer.firstName', ' ', '$customer.lastName'],
            },
          },
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$pricing.total' },
          avgOrderValue: { $avg: '$pricing.total' },
          firstOrder: { $min: '$createdAt' },
          lastOrder: { $max: '$createdAt' },
        },
      },
      {
        $addFields: {
          customerSegment: {
            $switch: {
              branches: [
                { case: { $gte: ['$totalSpent', 500] }, then: 'VIP' },
                { case: { $gte: ['$totalSpent', 200] }, then: 'Regular' },
                { case: { $gte: ['$totalSpent', 50] }, then: 'Occasional' },
              ],
              default: 'New',
            },
          },
        },
      },
      {
        $sort: { totalSpent: -1 },
      },
    ]);

    console.log('Customer lifetime value analysis:');
    customerLTV.forEach((c) =>
      console.log(
        `- ${c.customerName} (${c.customerEmail}): ${c.customerSegment} - £${c.totalSpent?.toFixed(2)} total, ${c.totalOrders} orders`
      )
    );
  }

  // E-COMMERCE SPECIFIC QUERIES
  static async ecommerceQueries() {
    logger.info('🔍 Running E-commerce Specific Queries...');

    console.log('\n10. Products by category analysis:');
    const categoryAnalysis = await Product.aggregate([
      {
        $group: {
          _id: '$category.name',
          productCount: { $sum: 1 },
          avgPrice: { $avg: '$pricing.basePrice' },
          minPrice: { $min: '$pricing.basePrice' },
          maxPrice: { $max: '$pricing.basePrice' },
          totalStock: { $sum: '$inventory.stockQuantity' },
        },
      },
      {
        $sort: { productCount: -1 },
      },
    ]);

    console.log('Category breakdown:');
    categoryAnalysis.forEach((c) =>
      console.log(
        `- ${c._id}: ${c.productCount} products, avg £${c.avgPrice?.toFixed(2)}, ${c.totalStock} total stock`
      )
    );

    console.log('\n11. Revenue by payment method:');
    const paymentAnalysis = await Order.aggregate([
      {
        $group: {
          _id: '$payment.method',
          totalRevenue: { $sum: '$pricing.total' },
          orderCount: { $sum: 1 },
          avgOrderValue: { $avg: '$pricing.total' },
        },
      },
      {
        $sort: { totalRevenue: -1 },
      },
    ]);

    console.log('Payment method analysis:');
    paymentAnalysis.forEach((p) =>
      console.log(
        `- ${p._id}: £${p.totalRevenue?.toFixed(2)} revenue, ${p.orderCount} orders, avg £${p.avgOrderValue?.toFixed(2)}`
      )
    );

    console.log('\n12. Order status distribution:');
    const statusDistribution = await Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$pricing.total' },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    console.log('Order status breakdown:');
    statusDistribution.forEach((s) =>
      console.log(
        `- ${s._id}: ${s.count} orders, £${s.totalValue?.toFixed(2)} value`
      )
    );
  }

  // PERFORMANCE ANALYSIS
  static async performanceQueries() {
    logger.info('🔍 Running Performance Analysis Queries...');

    console.log('\n13. Index usage analysis:');
    console.log('Products collection indexes:');
    const productIndexes = await Product.collection.getIndexes();
    Object.keys(productIndexes).forEach((index) => console.log(`- ${index}`));

    console.log('\nCustomers collection indexes:');
    const customerIndexes = await Customer.collection.getIndexes();
    Object.keys(customerIndexes).forEach((index) => console.log(`- ${index}`));

    console.log('\n14. Query execution stats example:');
    // Note: In real interviews, you'd use .explain('executionStats')
    // but for this demo we'll show the query structure
    const performanceQuery = Product.find({
      'pricing.basePrice': { $gte: 50, $lte: 150 },
      status: 'active',
    });

    const results = await performanceQuery;
    console.log(`Query returned: ${results.length} products`);
    console.log(
      'Query structure demonstrates compound index usage on status + pricing.basePrice'
    );
  }

  // REAL-WORLD SCENARIOS
  static async realWorldScenarios() {
    logger.info('🔍 Running Real-world Scenario Queries...');

    console.log('\n15. Stock replenishment alerts:');
    const replenishmentAlerts = await Inventory.find({
      $expr: { $lte: ['$quantity', '$reorderPoint'] },
    }).populate('productId', 'name sku');

    console.log('Products needing replenishment:');
    replenishmentAlerts.forEach((inv) =>
      console.log(
        `- ${inv.productName} (${inv.productSku}): ${inv.quantity} left, reorder at ${(inv as any).reorderPoint}`
      )
    );

    console.log('\n16. Customer segmentation for marketing:');
    const customerSegments = await Customer.aggregate([
      {
        $addFields: {
          daysSinceLastLogin: {
            $divide: [
              { $subtract: [new Date(), '$lastLoginAt'] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $addFields: {
          segment: {
            $switch: {
              branches: [
                {
                  case: {
                    $and: [
                      { $gte: ['$loyalty.points', 1000] },
                      { $lte: ['$daysSinceLastLogin', 7] },
                    ],
                  },
                  then: 'VIP Active',
                },
                {
                  case: { $gte: ['$loyalty.points', 500] },
                  then: 'VIP',
                },
                {
                  case: { $lte: ['$daysSinceLastLogin', 30] },
                  then: 'Active',
                },
                {
                  case: { $gte: ['$daysSinceLastLogin', 90] },
                  then: 'At Risk',
                },
              ],
              default: 'Regular',
            },
          },
        },
      },
      {
        $group: {
          _id: '$segment',
          count: { $sum: 1 },
          customers: {
            $push: {
              name: { $concat: ['$firstName', ' ', '$lastName'] },
              email: '$email',
              loyaltyPoints: '$loyalty.points',
            },
          },
        },
      },
    ]);

    console.log('Customer segmentation:');
    customerSegments.forEach((segment) => {
      console.log(`\n${segment._id} (${segment.count} customers):`);
      segment.customers.forEach((c: any) =>
        console.log(`  - ${c.name} (${c.email}) - ${c.loyaltyPoints} points`)
      );
    });
  }

  // RUN ALL EXAMPLES
  static async runAllExamples() {
    try {
      await connectDatabase();

      await this.basicQueries();
      await this.intermediateQueries();
      await this.advancedQueries();
      await this.ecommerceQueries();
      await this.performanceQueries();
      await this.realWorldScenarios();

      logger.info('✅ All query examples completed successfully!');
    } catch (error) {
      logger.error('❌ Error running query examples:', error);
    } finally {
      await disconnectDatabase();
    }
  }
}

// Run examples if this file is executed directly
if (require.main === module) {
  QueryExamples.runAllExamples()
    .then(() => {
      logger.info('Query examples finished. Exiting...');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Query examples failed:', error);
      process.exit(1);
    });
}

export { QueryExamples };
