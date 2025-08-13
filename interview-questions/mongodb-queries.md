# MongoDB Query Interview Questions - Frasers Group

This document contains curated interview questions specifically designed for the Frasers Group Senior Backend Engineer role, focusing on e-commerce scenarios with real data in your MongoDB database.

## Table of Contents
1. [Basic Queries](#basic-queries)
2. [Intermediate Queries](#intermediate-queries)
3. [Advanced Queries](#advanced-queries)
4. [Performance & Optimization](#performance--optimization)
5. [E-commerce Specific](#e-commerce-specific)
6. [Aggregation Pipeline](#aggregation-pipeline)
7. [Real-world Scenarios](#real-world-scenarios)

---

## Basic Queries

### Q1: Find all active products
**Scenario**: "Show me all products that are currently available for sale."

```javascript
// MongoDB Query
db.products.find({ status: "active" })

// Mongoose Query
Product.find({ status: "active" })
```

**Expected Result**: 3 products (Nike Air Max, Zara Jacket, Adidas Stan Smith)

---

### Q2: Find products within a price range
**Scenario**: "Find all products priced between £50 and £150."

```javascript
// MongoDB Query
db.products.find({
  "pricing.basePrice": { $gte: 50, $lte: 150 }
})

// Mongoose Query
Product.find({
  "pricing.basePrice": { $gte: 50, $lte: 150 }
})
```

**Expected Result**: 2 products (Nike Air Max £119.99, Adidas Stan Smith £89.99)

---

### Q3: Find customers by loyalty tier
**Scenario**: "Get all VIP customers (Gold and Platinum tiers)."

```javascript
// MongoDB Query
db.customers.find({
  "loyalty.tierLevel": { $in: ["gold", "platinum"] }
})

// Mongoose Query
Customer.find({
  "loyalty.tierLevel": { $in: ["gold", "platinum"] }
})
```

**Expected Result**: 1 customer (John Smith - Gold tier)

---

## Intermediate Queries

### Q4: Find products with low stock
**Scenario**: "Identify products that need restocking."

```javascript
// MongoDB Query
db.products.find({
  $expr: {
    $lt: ["$inventory.stockQuantity", "$inventory.lowStockThreshold"]
  }
})

// Mongoose Query  
Product.find({
  $expr: {
    $lt: ["$inventory.stockQuantity", "$inventory.lowStockThreshold"]
  }
})
```

---

### Q5: Find customers who haven't ordered recently
**Scenario**: "Find customers who haven't placed an order in the last 30 days."

```javascript
// MongoDB Query
const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

db.customers.find({
  _id: {
    $nin: db.orders.distinct("customer.id", {
      createdAt: { $gte: thirtyDaysAgo }
    })
  }
})

// Mongoose Query
const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
const recentOrderCustomers = await Order.distinct("customer.id", {
  createdAt: { $gte: thirtyDaysAgo }
});

Customer.find({
  _id: { $nin: recentOrderCustomers }
})
```

---

### Q6: Search products by text
**Scenario**: "Implement product search functionality."

```javascript
// MongoDB Query (requires text index)
db.products.find({
  $text: { $search: "nike black sneakers" }
})

// Alternative with regex (less performant)
db.products.find({
  $or: [
    { name: { $regex: "nike", $options: "i" } },
    { description: { $regex: "nike", $options: "i" } },
    { "brand.name": { $regex: "nike", $options: "i" } }
  ]
})

// Mongoose Query
Product.find({
  $or: [
    { name: { $regex: "nike", $options: "i" } },
    { description: { $regex: "nike", $options: "i" } },
    { "brand.name": { $regex: "nike", $options: "i" } }
  ]
})
```

---

## Advanced Queries

### Q7: Calculate inventory value by warehouse
**Scenario**: "Get total inventory value for each warehouse."

```javascript
// MongoDB Aggregation
db.inventory.aggregate([
  {
    $group: {
      _id: "$location.warehouseName",
      totalValue: {
        $sum: { $multiply: ["$quantity", "$costPerUnit"] }
      },
      totalItems: { $sum: "$quantity" },
      productCount: { $sum: 1 }
    }
  },
  {
    $sort: { totalValue: -1 }
  }
])

// Mongoose Aggregation
Inventory.aggregate([
  {
    $group: {
      _id: "$location.warehouseName",
      totalValue: {
        $sum: { $multiply: ["$quantity", "$costPerUnit"] }
      },
      totalItems: { $sum: "$quantity" },
      productCount: { $sum: 1 }
    }
  },
  {
    $sort: { totalValue: -1 }
  }
])
```

**Expected Result**: London Central and Manchester North warehouse values

---

### Q8: Find bestselling products
**Scenario**: "Identify top-selling products based on order history."

```javascript
// MongoDB Aggregation
db.orders.aggregate([
  { $unwind: "$items" },
  {
    $group: {
      _id: "$items.productSku",
      productName: { $first: "$items.productName" },
      totalQuantitySold: { $sum: "$items.quantity" },
      totalRevenue: { $sum: "$items.totalPrice" },
      orderCount: { $sum: 1 }
    }
  },
  {
    $sort: { totalQuantitySold: -1 }
  },
  {
    $limit: 10
  }
])

// Mongoose Aggregation
Order.aggregate([
  { $unwind: "$items" },
  {
    $group: {
      _id: "$items.productSku",
      productName: { $first: "$items.productName" },
      totalQuantitySold: { $sum: "$items.quantity" },
      totalRevenue: { $sum: "$items.totalPrice" },
      orderCount: { $sum: 1 }
    }
  },
  {
    $sort: { totalQuantitySold: -1 }
  },
  {
    $limit: 10
  }
])
```

---

### Q9: Customer lifetime value analysis
**Scenario**: "Calculate customer lifetime value and segment customers."

```javascript
// MongoDB Aggregation
db.orders.aggregate([
  {
    $group: {
      _id: "$customer.id",
      customerEmail: { $first: "$customer.email" },
      customerName: { 
        $first: { 
          $concat: ["$customer.firstName", " ", "$customer.lastName"] 
        }
      },
      totalOrders: { $sum: 1 },
      totalSpent: { $sum: "$pricing.total" },
      avgOrderValue: { $avg: "$pricing.total" },
      firstOrder: { $min: "$createdAt" },
      lastOrder: { $max: "$createdAt" }
    }
  },
  {
    $addFields: {
      customerSegment: {
        $switch: {
          branches: [
            { case: { $gte: ["$totalSpent", 500] }, then: "VIP" },
            { case: { $gte: ["$totalSpent", 200] }, then: "Regular" },
            { case: { $gte: ["$totalSpent", 50] }, then: "Occasional" }
          ],
          default: "New"
        }
      }
    }
  },
  {
    $sort: { totalSpent: -1 }
  }
])
```

---

## Performance & Optimization

### Q10: Explain query performance
**Scenario**: "Analyze and optimize a slow-performing query."

```javascript
// Add explain() to analyze query performance
db.products.find({
  "pricing.basePrice": { $gte: 50, $lte: 150 },
  status: "active"
}).explain("executionStats")

// Create compound index for optimization
db.products.createIndex({
  status: 1,
  "pricing.basePrice": 1
})

// Mongoose equivalent
Product.find({
  "pricing.basePrice": { $gte: 50, $lte: 150 },
  status: "active"
}).explain("executionStats")
```

---

### Q11: Optimize inventory lookup
**Scenario**: "Create efficient queries for inventory management."

```javascript
// Create indexes for inventory queries
db.inventory.createIndex({ productSku: 1 })
db.inventory.createIndex({ "location.warehouseId": 1 })
db.inventory.createIndex({ quantity: 1, reorderPoint: 1 })

// Efficient query for low stock items
db.inventory.find({
  $expr: { $lte: ["$quantity", "$reorderPoint"] }
}).hint({ quantity: 1, reorderPoint: 1 })
```

---

## E-commerce Specific

### Q12: Cart abandonment analysis
**Scenario**: "Find potential cart abandonment patterns."

```javascript
// Find customers with pending orders older than 24 hours
const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

db.orders.find({
  status: "pending",
  createdAt: { $lt: oneDayAgo }
})

// Aggregate abandoned cart value
db.orders.aggregate([
  {
    $match: {
      status: "pending",
      createdAt: { $lt: oneDayAgo }
    }
  },
  {
    $group: {
      _id: null,
      totalAbandonedValue: { $sum: "$pricing.total" },
      abandonedOrderCount: { $sum: 1 }
    }
  }
])
```

---

### Q13: Revenue analytics
**Scenario**: "Generate sales reports for business intelligence."

```javascript
// Daily revenue report
db.orders.aggregate([
  {
    $match: {
      status: { $in: ["delivered", "shipped"] },
      createdAt: {
        $gte: new Date("2024-01-01"),
        $lt: new Date("2024-12-31")
      }
    }
  },
  {
    $group: {
      _id: {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" },
        day: { $dayOfMonth: "$createdAt" }
      },
      dailyRevenue: { $sum: "$pricing.total" },
      orderCount: { $sum: 1 },
      avgOrderValue: { $avg: "$pricing.total" }
    }
  },
  {
    $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 }
  }
])
```

---

### Q14: Product recommendation engine
**Scenario**: "Find related products for cross-selling."

```javascript
// Find products bought together
db.orders.aggregate([
  {
    $match: {
      "items.1": { $exists: true } // Orders with multiple items
    }
  },
  { $unwind: "$items" },
  {
    $lookup: {
      from: "orders",
      let: { orderId: "$_id", currentProduct: "$items.productSku" },
      pipeline: [
        { $match: { $expr: { $eq: ["$_id", "$$orderId"] } } },
        { $unwind: "$items" },
        {
          $match: {
            $expr: { $ne: ["$items.productSku", "$$currentProduct"] }
          }
        }
      ],
      as: "relatedItems"
    }
  },
  {
    $group: {
      _id: {
        product: "$items.productSku",
        relatedProduct: "$relatedItems.items.productSku"
      },
      frequency: { $sum: 1 }
    }
  },
  {
    $sort: { frequency: -1 }
  }
])
```

---

## Real-world Scenarios

### Q15: Handle concurrent inventory updates
**Scenario**: "Prevent overselling during high-traffic sales."

```javascript
// Atomic inventory update with findOneAndUpdate
const updateInventory = async (productSku, quantityToReserve) => {
  const result = await Inventory.findOneAndUpdate(
    {
      productSku: productSku,
      $expr: {
        $gte: [
          { $subtract: ["$quantity", "$reserved"] },
          quantityToReserve
        ]
      }
    },
    {
      $inc: { reserved: quantityToReserve }
    },
    {
      new: true,
      runValidators: true
    }
  );
  
  if (!result) {
    throw new Error('Insufficient inventory');
  }
  
  return result;
};

// MongoDB equivalent with transaction
const session = await mongoose.startSession();
await session.withTransaction(async () => {
  const inventory = await Inventory.findOne({ productSku }).session(session);
  
  if (inventory.quantity - inventory.reserved < quantityToReserve) {
    throw new Error('Insufficient inventory');
  }
  
  await Inventory.updateOne(
    { productSku },
    { $inc: { reserved: quantityToReserve } }
  ).session(session);
});
```

---

### Q16: Data migration scenario
**Scenario**: "Migrate legacy product data to new schema."

```javascript
// Bulk update to migrate old price format to new pricing structure
db.products.updateMany(
  { "price": { $exists: true } }, // Old format
  [
    {
      $set: {
        "pricing.basePrice": "$price.base",
        "pricing.salePrice": "$price.sale",
        "pricing.currency": "$price.currency"
      }
    },
    {
      $unset: "price"
    }
  ]
)

// Mongoose equivalent
await Product.updateMany(
  { "price": { $exists: true } },
  [
    {
      $set: {
        "pricing.basePrice": "$price.base",
        "pricing.salePrice": "$price.sale", 
        "pricing.currency": "$price.currency"
      }
    },
    {
      $unset: "price"
    }
  ]
);
```

---

## Interview Tips & Best Practices

### Performance Considerations
1. **Always explain your indexing strategy**
2. **Discuss when to use aggregation vs. multiple queries**
3. **Consider memory usage for large datasets**
4. **Explain compound index field order importance**

### Error Handling
```javascript
// Robust query with error handling
const getProductsByCategory = async (categoryName, options = {}) => {
  try {
    const {
      page = 1,
      limit = 20,
      sortBy = 'name',
      sortOrder = 1
    } = options;
    
    const skip = (page - 1) * limit;
    
    const products = await Product.find({
      'category.name': categoryName,
      status: 'active'
    })
    .sort({ [sortBy]: sortOrder })
    .skip(skip)
    .limit(limit)
    .lean(); // Performance optimization
    
    const total = await Product.countDocuments({
      'category.name': categoryName,
      status: 'active'
    });
    
    return {
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  } catch (error) {
    throw new Error(`Failed to fetch products: ${error.message}`);
  }
};
```

### Validation & Security
```javascript
// Input validation and injection prevention
const searchProducts = async (searchTerm, filters = {}) => {
  // Validate and sanitize input
  if (!searchTerm || typeof searchTerm !== 'string') {
    throw new Error('Invalid search term');
  }
  
  // Escape special regex characters
  const escapedTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  
  const query = {
    $and: [
      {
        $or: [
          { name: { $regex: escapedTerm, $options: 'i' } },
          { description: { $regex: escapedTerm, $options: 'i' } }
        ]
      },
      { status: 'active' },
      ...Object.entries(filters).map(([key, value]) => ({ [key]: value }))
    ]
  };
  
  return Product.find(query);
};
```

---

## Questions to Ask the Interviewer

1. **"What's your current data volume and expected growth?"**
2. **"How do you handle database scaling and sharding?"**
3. **"What's your approach to database backup and disaster recovery?"**
4. **"Do you use any specific MongoDB features like Change Streams?"**
5. **"How do you monitor query performance in production?"**

This comprehensive question set demonstrates practical MongoDB knowledge specifically relevant to e-commerce and retail scenarios that Frasers Group would encounter.
