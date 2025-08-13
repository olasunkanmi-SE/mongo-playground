# MongoDB Interview Cheat Sheet - Quick Reference

## Essential Commands for Interviews

### Basic Query Operations
```javascript
// Find
Product.find({ status: 'active' })
Product.findOne({ sku: 'NIK-001-BLK' })
Product.findById(productId)

// Create
await Product.create({ sku: 'NEW-001', name: 'New Product', ... })

// Update
await Product.updateOne({ sku: 'NIK-001-BLK' }, { $set: { status: 'inactive' } })
await Product.findByIdAndUpdate(id, updates, { new: true })

// Delete
await Product.deleteOne({ sku: 'OLD-001' })
```

### Comparison Operators
```javascript
$eq    // Equal to
$ne    // Not equal to
$gt    // Greater than
$gte   // Greater than or equal
$lt    // Less than
$lte   // Less than or equal
$in    // In array
$nin   // Not in array

// Examples
Product.find({ 'pricing.basePrice': { $gte: 50, $lte: 150 } })
Customer.find({ 'loyalty.tierLevel': { $in: ['gold', 'platinum'] } })
```

### Logical Operators
```javascript
$and   // All conditions must be true
$or    // At least one condition must be true
$not   // Inverts the effect of condition
$nor   // None of the conditions are true

// Examples
Product.find({
  $and: [
    { status: 'active' },
    { 'pricing.basePrice': { $gte: 50 } }
  ]
})

Product.find({
  $or: [
    { 'brand.name': 'Nike' },
    { 'brand.name': 'Adidas' }
  ]
})
```

### Array Operators
```javascript
$all       // Array contains all specified elements
$elemMatch // At least one array element matches all conditions
$size      // Array has specific number of elements

// Examples
Product.find({ tags: { $all: ['bestseller', 'premium'] } })
Product.find({ 'inventory.variants': { $elemMatch: { size: 'M', quantity: { $gt: 0 } } } })
```

### Text Search
```javascript
// Create text index first
db.products.createIndex({ name: "text", description: "text" })

// Search
Product.find({ $text: { $search: "nike sneakers" } })
Product.find({ name: { $regex: "nike", $options: "i" } }) // Case insensitive
```

### Aggregation Pipeline
```javascript
// Basic aggregation stages
$match    // Filter documents
$group    // Group documents
$sort     // Sort documents
$limit    // Limit number of documents
$skip     // Skip documents
$project  // Include/exclude fields
$unwind   // Deconstruct arrays
$lookup   // Join collections

// Example: Sales by category
Product.aggregate([
  { $match: { status: 'active' } },
  { $group: { 
      _id: '$category.name', 
      count: { $sum: 1 },
      avgPrice: { $avg: '$pricing.basePrice' }
    }
  },
  { $sort: { count: -1 } }
])
```

### Common Aggregation Operators
```javascript
// Arithmetic
$add, $subtract, $multiply, $divide

// Array
$push, $addToSet, $first, $last, $size

// Conditional
$cond, $ifNull, $switch

// Date
$year, $month, $dayOfMonth, $hour

// String
$concat, $substr, $toLower, $toUpper

// Accumulator
$sum, $avg, $min, $max, $count
```

## Performance Optimization

### Indexing Strategy
```javascript
// Single field index
db.products.createIndex({ sku: 1 })

// Compound index (order matters!)
db.products.createIndex({ status: 1, "pricing.basePrice": 1 })

// Text index
db.products.createIndex({ name: "text", description: "text" })

// Unique index
db.customers.createIndex({ email: 1 }, { unique: true })

// Sparse index (only documents with field)
db.products.createIndex({ "seo.slug": 1 }, { sparse: true })
```

### Query Optimization
```javascript
// Use .lean() for read-only operations
Product.find({ status: 'active' }).lean()

// Limit fields with select
Product.find({ status: 'active' }).select('name sku pricing.basePrice')

// Pagination
Product.find({ status: 'active' })
  .skip((page - 1) * limit)
  .limit(limit)

// Explain query performance
Product.find({ status: 'active' }).explain('executionStats')
```

## E-commerce Specific Patterns

### Inventory Management
```javascript
// Check stock availability
const checkStock = async (productSku, quantity) => {
  const inventory = await Inventory.findOne({ productSku });
  return (inventory.quantity - inventory.reserved) >= quantity;
};

// Atomic inventory update
const reserveStock = async (productSku, quantity) => {
  return Inventory.findOneAndUpdate(
    { 
      productSku,
      $expr: { $gte: [{ $subtract: ["$quantity", "$reserved"] }, quantity] }
    },
    { $inc: { reserved: quantity } },
    { new: true }
  );
};
```

### Customer Analytics
```javascript
// Customer lifetime value
Customer.aggregate([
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
      totalSpent: { $sum: "$orders.pricing.total" },
      orderCount: { $size: "$orders" },
      avgOrderValue: { $avg: "$orders.pricing.total" }
    }
  }
])
```

### Product Recommendations
```javascript
// Products bought together
Order.aggregate([
  { $unwind: "$items" },
  {
    $group: {
      _id: "$_id",
      products: { $push: "$items.productSku" }
    }
  },
  {
    $match: { "products.1": { $exists: true } } // Multiple products
  }
])
```

## Common Interview Questions & Answers

### Q: "How do you handle transactions in MongoDB?"
```javascript
const session = await mongoose.startSession();
await session.withTransaction(async () => {
  await Order.create([orderData], { session });
  await Inventory.updateOne(
    { productSku },
    { $inc: { quantity: -orderQuantity } }
  ).session(session);
});
```

### Q: "How do you optimize a slow query?"
1. Use `.explain('executionStats')` to analyze
2. Check if indexes are being used
3. Create appropriate compound indexes
4. Consider query structure optimization
5. Use projection to limit returned fields

### Q: "How do you handle large datasets?"
1. Implement pagination with skip/limit
2. Use aggregation with $match early in pipeline
3. Consider using cursors for streaming
4. Implement proper indexing strategy
5. Use read replicas for analytics

### Q: "How do you ensure data consistency?"
1. Use transactions for multi-document operations
2. Implement proper validation schemas
3. Use atomic operations where possible
4. Consider eventual consistency trade-offs
5. Implement proper error handling

## Error Handling Patterns
```javascript
// Robust query with validation
const getProduct = async (sku) => {
  try {
    if (!sku || typeof sku !== 'string') {
      throw new Error('Invalid SKU provided');
    }
    
    const product = await Product.findOne({ sku }).lean();
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    return product;
  } catch (error) {
    logger.error('Error fetching product:', error);
    throw error;
  }
};

// Handle validation errors
try {
  await Product.create(productData);
} catch (error) {
  if (error.name === 'ValidationError') {
    // Handle validation errors
    const errors = Object.values(error.errors).map(e => e.message);
    throw new Error(`Validation failed: ${errors.join(', ')}`);
  }
  throw error;
}
```

## Schema Design Best Practices

### Embedding vs Referencing
```javascript
// Embed when:
// - Data doesn't change often
// - Small subdocuments
// - Always accessed together

const ProductSchema = {
  name: String,
  variants: [{ // Embedded
    size: String,
    color: String,
    sku: String,
    quantity: Number
  }]
};

// Reference when:
// - Large subdocuments
// - Data changes frequently
// - Need to query independently

const OrderSchema = {
  customer: {
    id: { type: ObjectId, ref: 'Customer' }, // Referenced
    email: String, // Denormalized for performance
    name: String
  }
};
```

### Data Types to Remember
```javascript
String        // Text data
Number        // Integers and floats
Date          // Dates and timestamps
Boolean       // true/false
ObjectId      // MongoDB unique identifiers
Array         // Lists of values
Mixed         // Any type (avoid when possible)
Decimal128    // Precise decimal numbers (for money)
```

## Quick MongoDB Shell Commands
```javascript
// Show databases
show dbs

// Use database
use ecommerce

// Show collections
show collections

// Count documents
db.products.countDocuments()

// Drop collection
db.products.drop()

// Create index
db.products.createIndex({ sku: 1 })

// Show indexes
db.products.getIndexes()

// Database stats
db.stats()
```

## Performance Monitoring
```javascript
// Check slow operations
db.setProfilingLevel(2, { slowms: 100 })
db.system.profile.find().limit(5).sort({ ts: -1 }).pretty()

// Current operations
db.currentOp()

// Server status
db.serverStatus()

// Collection stats
db.products.stats()
```
