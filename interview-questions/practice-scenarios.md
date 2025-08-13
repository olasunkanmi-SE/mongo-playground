# Interview Practice Scenarios - MongoDB Queries

This document contains practical scenarios you might encounter during your Frasers Group interview, with step-by-step solutions.

## Scenario 1: Product Catalog Management

**Interviewer**: "We need to build a product search API. How would you implement fuzzy search and filtering?"

### Solution Approach:

```javascript
// 1. Create text indexes for search
db.products.createIndex({
  name: "text",
  description: "text",
  "brand.name": "text",
  "category.name": "text"
})

// 2. Search implementation
const searchProducts = async (searchTerm, filters = {}) => {
  const query = {
    $and: [
      // Text search
      searchTerm ? {
        $text: { $search: searchTerm }
      } : {},
      
      // Filters
      filters.category ? { "category.name": filters.category } : {},
      filters.brand ? { "brand.name": filters.brand } : {},
      filters.minPrice ? { "pricing.basePrice": { $gte: filters.minPrice } } : {},
      filters.maxPrice ? { "pricing.basePrice": { $lte: filters.maxPrice } } : {},
      
      // Always active products
      { status: "active" }
    ].filter(condition => Object.keys(condition).length > 0)
  };
  
  return Product.find(query)
    .sort({ score: { $meta: "textScore" } })
    .limit(20);
};
```

---

## Scenario 2: Inventory Management

**Interviewer**: "How would you handle real-time inventory updates to prevent overselling?"

### Solution Approach:

```javascript
// 1. Atomic inventory reservation
const reserveInventory = async (productSku, quantity) => {
  const session = await mongoose.startSession();
  
  try {
    await session.withTransaction(async () => {
      // Find and update inventory atomically
      const inventory = await Inventory.findOneAndUpdate(
        {
          productSku: productSku,
          $expr: {
            $gte: [
              { $subtract: ["$quantity", "$reserved"] },
              quantity
            ]
          }
        },
        {
          $inc: { reserved: quantity }
        },
        { 
          session,
          new: true,
          runValidators: true
        }
      );
      
      if (!inventory) {
        throw new Error('Insufficient inventory');
      }
      
      return inventory;
    });
  } finally {
    await session.endSession();
  }
};

// 2. Release reservation on order cancellation
const releaseReservation = async (productSku, quantity) => {
  return Inventory.findOneAndUpdate(
    { productSku },
    { $inc: { reserved: -quantity } },
    { new: true }
  );
};
```

---

## Scenario 3: Customer Analytics

**Interviewer**: "We want to implement customer segmentation for targeted marketing. Show me how you'd approach this."

### Solution Approach:

```javascript
// 1. RFM Analysis (Recency, Frequency, Monetary)
const customerRFMAnalysis = async () => {
  return Customer.aggregate([
    {
      $lookup: {
        from: "orders",
        localField: "_id",
        foreignField: "customer.id",
        as: "orders"
      }
    },
    {
      $addFields: {
        // Recency: Days since last order
        recency: {
          $divide: [
            { $subtract: [new Date(), { $max: "$orders.createdAt" }] },
            1000 * 60 * 60 * 24
          ]
        },
        // Frequency: Number of orders
        frequency: { $size: "$orders" },
        // Monetary: Total spent
        monetary: { $sum: "$orders.pricing.total" }
      }
    },
    {
      $addFields: {
        segment: {
          $switch: {
            branches: [
              {
                case: {
                  $and: [
                    { $lte: ["$recency", 30] },
                    { $gte: ["$frequency", 5] },
                    { $gte: ["$monetary", 500] }
                  ]
                },
                then: "Champions"
              },
              {
                case: {
                  $and: [
                    { $lte: ["$recency", 30] },
                    { $gte: ["$frequency", 3] },
                    { $gte: ["$monetary", 200] }
                  ]
                },
                then: "Loyal Customers"
              },
              {
                case: {
                  $and: [
                    { $lte: ["$recency", 90] },
                    { $gte: ["$frequency", 2] }
                  ]
                },
                then: "Potential Loyalists"
              },
              {
                case: { $gte: ["$recency", 90] },
                then: "At Risk"
              }
            ],
            default: "New Customers"
          }
        }
      }
    },
    {
      $group: {
        _id: "$segment",
        count: { $sum: 1 },
        avgSpend: { $avg: "$monetary" },
        customers: {
          $push: {
            email: "$email",
            name: { $concat: ["$firstName", " ", "$lastName"] },
            recency: "$recency",
            frequency: "$frequency",
            monetary: "$monetary"
          }
        }
      }
    }
  ]);
};
```

---

## Scenario 4: Performance Optimization

**Interviewer**: "This query is running slowly in production. How would you optimize it?"

### Problem Query:
```javascript
// Slow query
db.orders.find({
  "customer.email": "john@example.com",
  "createdAt": { $gte: ISODate("2024-01-01") },
  "status": "delivered"
}).sort({ createdAt: -1 });
```

### Solution Approach:

```javascript
// 1. Analyze the query
db.orders.find({
  "customer.email": "john@example.com",
  "createdAt": { $gte: ISODate("2024-01-01") },
  "status": "delivered"
}).sort({ createdAt: -1 }).explain("executionStats");

// 2. Create optimized compound index
// Field order matters: equality, sort, range
db.orders.createIndex({
  "customer.email": 1,
  "status": 1,
  "createdAt": -1
});

// 3. Alternative: Customer ID lookup (if normalized)
// Better to store customer._id instead of email
db.orders.createIndex({
  "customer.id": 1,
  "status": 1,
  "createdAt": -1
});
```

---

## Scenario 5: Data Migration

**Interviewer**: "We need to migrate from a relational database. How would you handle the product variants?"

### Solution Approach:

```javascript
// 1. Handle denormalized product variants
const migrateProductVariants = async () => {
  // From SQL: products, product_variants tables
  // To MongoDB: embedded variants in products
  
  const products = await Product.find({});
  
  for (const product of products) {
    // Migration logic for variants
    const variants = await getVariantsFromSQL(product.sku);
    
    const variantArray = variants.map(v => ({
      size: v.size,
      color: v.color,
      sku: v.sku,
      quantity: v.stock_quantity,
      price: v.price || product.pricing.basePrice
    }));
    
    await Product.updateOne(
      { _id: product._id },
      { 
        $set: { 
          'inventory.variants': variantArray,
          'inventory.stockQuantity': variants.reduce((sum, v) => sum + v.stock_quantity, 0)
        }
      }
    );
  }
};

// 2. Handle referential integrity
const validateDataIntegrity = async () => {
  // Check for orphaned references
  const ordersWithInvalidProducts = await Order.aggregate([
    {
      $lookup: {
        from: "products",
        localField: "items.productId",
        foreignField: "_id",
        as: "validProducts"
      }
    },
    {
      $match: {
        "validProducts": { $size: 0 }
      }
    }
  ]);
  
  if (ordersWithInvalidProducts.length > 0) {
    console.log('Found orders with invalid product references:', ordersWithInvalidProducts.length);
  }
};
```

---

## Scenario 6: Real-time Reporting

**Interviewer**: "Build a real-time dashboard showing today's sales metrics."

### Solution Approach:

```javascript
// 1. Today's sales summary
const getTodaysSales = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return Order.aggregate([
    {
      $match: {
        createdAt: { $gte: today, $lt: tomorrow },
        status: { $nin: ["cancelled", "refunded"] }
      }
    },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: "$pricing.total" },
        avgOrderValue: { $avg: "$pricing.total" },
        totalItems: { $sum: { $sum: "$items.quantity" } }
      }
    }
  ]);
};

// 2. Hourly sales breakdown
const getHourlySales = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return Order.aggregate([
    {
      $match: {
        createdAt: { $gte: today },
        status: { $nin: ["cancelled", "refunded"] }
      }
    },
    {
      $group: {
        _id: { $hour: "$createdAt" },
        orders: { $sum: 1 },
        revenue: { $sum: "$pricing.total" }
      }
    },
    {
      $sort: { "_id": 1 }
    }
  ]);
};

// 3. Top selling products today
const getTodaysTopProducts = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return Order.aggregate([
    {
      $match: {
        createdAt: { $gte: today },
        status: { $nin: ["cancelled", "refunded"] }
      }
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.productSku",
        productName: { $first: "$items.productName" },
        quantitySold: { $sum: "$items.quantity" },
        revenue: { $sum: "$items.totalPrice" }
      }
    },
    {
      $sort: { quantitySold: -1 }
    },
    {
      $limit: 10
    }
  ]);
};
```

---

## Key Interview Talking Points

### 1. **Index Strategy**
- Always discuss index implications
- Explain compound index field ordering
- Mention memory usage for indexes

### 2. **Performance Considerations**
- Use `.lean()` for read-only queries
- Implement pagination for large datasets
- Consider aggregation pipeline optimization

### 3. **Error Handling**
- Validate input parameters
- Handle edge cases (empty results, invalid IDs)
- Implement proper logging

### 4. **Scalability**
- Discuss sharding strategies
- Explain read replicas for analytics
- Consider caching layers (Redis)

### 5. **Data Consistency**
- Understand when to use transactions
- Explain eventual consistency trade-offs
- Discuss optimistic vs pessimistic locking

## Practice Questions to Ask

1. **"How do you handle peak traffic during sales events?"**
2. **"What's your approach to database monitoring and alerting?"**
3. **"How do you ensure data consistency across microservices?"**
4. **"What's your disaster recovery strategy?"**
5. **"How do you handle database schema migrations in production?"**

## Common Gotchas to Avoid

1. **N+1 Query Problem**: Use aggregation or populate instead of loops
2. **Memory Issues**: Always use pagination and limits
3. **Index Abuse**: Don't create too many unnecessary indexes
4. **Blocking Operations**: Be careful with large aggregations
5. **Data Types**: Ensure consistent types (ObjectId vs String)
