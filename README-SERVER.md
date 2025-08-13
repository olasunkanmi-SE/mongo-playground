# Frasers Group Interview TypeScript Express Server

A TypeScript Express server with InversifyJS dependency injection for implementing e-commerce microservices challenges.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or remote)
- Redis (optional, for caching)
- ElasticSearch (optional, for search)

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your database URLs and secrets
```

3. **Start the development server:**
```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm run start` - Start production server
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues

## 🏗️ Project Structure

```
src/
├── config/          # Configuration files
│   ├── container.ts  # InversifyJS DI container
│   ├── database.ts   # MongoDB connection
│   └── logger.ts     # Winston logger setup
├── controllers/      # Express route controllers
│   ├── ProductController.ts
│   ├── OrderController.ts
│   └── InventoryController.ts
├── services/         # Business logic services
│   ├── ProductSearchService.ts
│   ├── OrderService.ts
│   ├── InventoryService.ts
│   └── CacheService.ts
├── repositories/     # Data access layer
│   ├── ProductRepository.ts
│   └── OrderRepository.ts
├── middleware/       # Express middleware
│   └── errorHandler.ts
├── types/           # TypeScript interfaces and types
│   ├── interfaces.ts
│   └── types.ts
├── tests/           # Test files
│   └── setup.ts
└── server.ts        # Application entry point
```

## 🎯 Challenge Implementation Guide

### 1. Product Search API
**Location**: `src/services/ProductSearchService.ts`

Implement:
- Text search with ElasticSearch integration
- Filtering by category, price, brand
- Sorting and pagination
- Redis caching

### 2. Order Processing Service
**Location**: `src/services/OrderService.ts`

Implement:
- Order validation and processing
- Inventory reservation
- Payment integration
- Event publishing

### 3. Inventory Management
**Location**: `src/services/InventoryService.ts`

Implement:
- Stock tracking and reservation
- Distributed locking with Redis
- Low stock alerts
- Bulk operations

## 📋 API Endpoints

### Products
- `GET /api/products/search` - Search products
- `GET /api/products/:id` - Get product by ID

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order by ID

### Inventory
- `GET /api/inventory/:productId` - Get inventory for product
- `POST /api/inventory/reserve` - Reserve inventory
- `GET /api/inventory/low-stock` - Get low stock items

### Health Check
- `GET /health` - Server health check

## 🧪 Testing

The project is set up with Jest for testing:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## 🔧 Technology Stack

- **Framework**: Express.js with TypeScript
- **Dependency Injection**: InversifyJS
- **Database**: MongoDB with Mongoose
- **Caching**: Redis with ioredis
- **Search**: ElasticSearch
- **Testing**: Jest with Supertest
- **Logging**: Winston
- **Validation**: Joi
- **Background Jobs**: Bull queues

## 📝 Interview Tasks

1. **Complete the ProductSearchService** with real search functionality
2. **Implement OrderService** with proper validation and processing
3. **Build InventoryService** with Redis-based locking
4. **Add comprehensive tests** for all services
5. **Implement error handling** and logging
6. **Add input validation** with Joi or Zod
7. **Set up caching strategies** with Redis
8. **Create database models** with Mongoose
9. **Add API documentation** with Swagger/OpenAPI
10. **Implement monitoring** and health checks

## 🚀 Getting Started with Challenges

1. Start by reviewing the interfaces in `src/types/interfaces.ts`
2. Pick a service to implement (ProductSearchService is a good start)
3. Add proper error handling and logging
4. Write tests for your implementation
5. Add validation and caching
6. Document your API endpoints

Good luck with your interview! 🎯
