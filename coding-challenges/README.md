# Coding Challenges for Frasers Group Interview

## Node.js & TypeScript Challenges

### 1. E-commerce Product Search API
**Scenario**: Build a product search service for an e-commerce platform

**Requirements**:
- REST API with search functionality using Express.js
- Support for filtering (category, price range, brand)
- Pagination and sorting
- Error handling and validation with Joi or Zod
- Unit tests with Jest
- TypeScript interfaces and types

### 2. Order Processing Service
**Scenario**: Design a microservice for order processing

**Requirements**:
- Order validation with custom decorators
- Inventory check with async/await patterns
- Payment processing integration
- Order status tracking with events
- Async processing with Bull queues
- MongoDB integration with Mongoose

### 3. Cache Management System
**Scenario**: Implement a distributed caching solution

**Requirements**:
- Redis integration with ioredis
- Cache-aside pattern implementation
- TTL management
- Performance monitoring
- Fallback strategies with circuit breaker
- TypeScript generic types for cache operations

### 4. Data Pipeline Service
**Scenario**: Process large volumes of product data

**Requirements**:
- Stream processing with Node.js streams
- Data transformation with functional programming
- Error handling and retry logic
- Monitoring and logging with Winston
- Performance optimization with worker threads

## Common Algorithm Challenges

### 1. String Manipulation
- Product name normalization with RegEx
- Search query preprocessing
- URL slug generation with TypeScript utilities

### 2. Data Structures
- Implement LRU cache for product data with Map/WeakMap
- Design efficient product catalog tree with recursion
- Priority queue for order processing with heaps

### 3. Performance Optimization
- Database query optimization with aggregation pipelines
- Memory usage optimization with object pooling
- Concurrent processing with Promise.all and worker threads

## Database Integration Challenges

### 1. MongoDB with Mongoose
```typescript
// Product schema design with TypeScript
// Advanced aggregation pipelines
// Index optimization strategies
// Transaction management
```

### 2. SQL Integration
```typescript
// TypeORM or Prisma implementation
// Query builder patterns
// Connection pooling with pg-pool
// Migration strategies
```

## Practice Timeline
- **Week 1**: Basic Node.js & TypeScript challenges
- **Week 2**: Advanced microservices patterns with Express/Fastify
- **Week 3**: Database integration and optimization
- **Week 4**: System integration with message queues and caching
