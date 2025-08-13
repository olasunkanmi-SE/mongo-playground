// Frasers Group Interview - Node.js & TypeScript Challenges

// Challenge 1: E-commerce Product Search API
export interface ProductSearchRequest {
  query?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "relevance" | "price" | "name" | "date";
  sortOrder?: "asc" | "desc";
  pageNumber?: number;
  pageSize?: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  brandId: string;
  brandName: string;
  price: number;
  stockQuantity: number;
  isActive: boolean;
  createdAt: Date;
  tags: string[];
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IProductSearchService {
  searchProducts(request: ProductSearchRequest): Promise<PagedResult<Product>>;
}

// TODO: Implement ProductSearchService
// Requirements:
// 1. Use Express.js with TypeScript
// 2. Implement text search with Elasticsearch or MongoDB text search
// 3. Support filtering by category, price range, brand
// 4. Implement sorting by different criteria
// 5. Add pagination with proper metadata
// 6. Use Redis caching for frequent searches
// 7. Add input validation with Joi or Zod
// 8. Write comprehensive unit tests with Jest
// 9. Handle errors gracefully with proper HTTP status codes
// 10. Add performance monitoring and logging

// Challenge 2: Order Processing Microservice
export enum OrderStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  PROCESSING = "processing",
  SHIPPED = "shipped",
  DELIVERED = "delivered",
  CANCELLED = "cancelled",
  REFUNDED = "refunded",
}

export interface CreateOrderRequest {
  customerId: string;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  shippingAddress: {
    street: string;
    city: string;
    postcode: string;
    country: string;
  };
  paymentMethod: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  items: OrderItem[];
  status: OrderStatus;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  shippingAddress: object;
  paymentMethod: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface OrderResult {
  success: boolean;
  orderId?: string;
  errors: string[];
}

export interface IOrderService {
  processOrder(request: CreateOrderRequest): Promise<OrderResult>;
  getOrderById(orderId: string): Promise<Order | null>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean>;
  getOrdersByCustomer(customerId: string, pageNumber?: number, pageSize?: number): Promise<PagedResult<Order>>;
}

// TODO: Implement OrderService
// Requirements:
// 1. Use MongoDB with Mongoose for data persistence
// 2. Implement order validation (customer exists, products available, stock sufficient)
// 3. Calculate order totals including tax and shipping
// 4. Generate unique order numbers
// 5. Handle inventory reservation with timeout
// 6. Integrate with external payment service
// 7. Implement event-driven architecture with message queues (Bull)
// 8. Use database transactions for data consistency
// 9. Add retry logic for external service calls
// 10. Implement comprehensive error handling and logging

// Challenge 3: Inventory Management System
export interface InventoryItem {
  productId: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number; // computed field
  lowStockThreshold: number;
  isLowStock: boolean; // computed field
  lastUpdated: Date;
}

export interface InventoryReservationRequest {
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  reservationId: string;
  expirationTime?: number; // seconds
}

export interface InventoryReservationResult {
  success: boolean;
  reservationId: string;
  errors: string[];
  expiresAt?: Date;
}

export interface IInventoryService {
  reserveItems(items: Array<{ productId: string; quantity: number }>): Promise<InventoryReservationResult>;
  confirmReservation(reservationId: string): Promise<boolean>;
  releaseReservation(reservationId: string): Promise<boolean>;
  getInventory(productId: string): Promise<InventoryItem | null>;
  updateInventory(productId: string, quantity: number): Promise<boolean>;
  getLowStockItems(): Promise<InventoryItem[]>;
  bulkUpdateInventory(updates: Array<{ productId: string; quantity: number }>): Promise<boolean>;
}

// TODO: Implement InventoryService
// Requirements:
// 1. Use Redis for fast inventory lookups and distributed locking
// 2. Implement atomic operations for stock updates
// 3. Handle concurrent reservation requests safely
// 4. Implement reservation expiration with TTL
// 5. Provide real-time low stock alerts
// 6. Support bulk inventory operations
// 7. Implement audit trail for all inventory changes
// 8. Add metrics collection for inventory operations
// 9. Handle distributed system scenarios (multiple instances)
// 10. Integrate with external warehouse management systems

// Challenge 4: Real-time Event Processing
export interface EventPayload {
  eventId: string;
  eventType: string;
  aggregateId: string;
  timestamp: Date;
  data: Record<string, any>;
}

export interface IEventPublisher {
  publish(eventType: string, data: Record<string, any>): Promise<void>;
  publishBatch(events: EventPayload[]): Promise<void>;
}

export interface IEventSubscriber {
  subscribe(eventType: string, handler: (event: EventPayload) => Promise<void>): void;
  subscribeToPattern(pattern: string, handler: (event: EventPayload) => Promise<void>): void;
}

// TODO: Implement Event-Driven Architecture
// Requirements:
// 1. Use Redis Streams or Apache Kafka for event streaming
// 2. Implement event sourcing pattern
// 3. Handle event ordering and deduplication
// 4. Implement retry logic with exponential backoff
// 5. Add event schema validation
// 6. Support event replay capabilities
// 7. Implement distributed tracing for events
// 8. Add monitoring and alerting for event processing
// 9. Handle dead letter queues for failed events
// 10. Support event versioning and migration

// Challenge 5: Rate Limiting & Circuit Breaker
export interface RateLimitOptions {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  keyGenerator?: (req: any) => string; // Custom key generation
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export interface CircuitBreakerOptions {
  failureThreshold: number; // Number of failures before opening
  successThreshold: number; // Number of successes to close
  timeout: number; // Time to wait before trying again
  monitor?: (state: "open" | "closed" | "half-open") => void;
}

export interface IRateLimiter {
  isAllowed(key: string): Promise<boolean>;
  getRemainingRequests(key: string): Promise<number>;
  reset(key: string): Promise<void>;
}

export interface ICircuitBreaker {
  execute<T>(operation: () => Promise<T>): Promise<T>;
  getState(): "open" | "closed" | "half-open";
  reset(): void;
}

// TODO: Implement Rate Limiting and Circuit Breaker
// Requirements:
// 1. Implement sliding window rate limiting with Redis
// 2. Support different rate limiting strategies (fixed window, sliding window)
// 3. Implement circuit breaker pattern for external services
// 4. Add metrics collection for rate limiting and circuit breaker
// 5. Support distributed rate limiting across multiple instances
// 6. Implement graceful degradation when limits are exceeded
// 7. Add configuration management for different endpoints
// 8. Implement monitoring and alerting
// 9. Support whitelisting and blacklisting
// 10. Add comprehensive testing for edge cases

// Challenge 6: Data Aggregation Pipeline
export interface SalesMetrics {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  topSellingProducts: Array<{
    productId: string;
    productName: string;
    quantity: number;
    revenue: number;
  }>;
  salesByCategory: Array<{
    categoryId: string;
    categoryName: string;
    revenue: number;
    percentage: number;
  }>;
  salesByPeriod: Array<{
    period: string; // YYYY-MM-DD
    revenue: number;
    orderCount: number;
  }>;
}

export interface AnalyticsQuery {
  startDate: Date;
  endDate: Date;
  categoryId?: string;
  brandId?: string;
  customerId?: string;
  groupBy?: "day" | "week" | "month";
}

export interface IAnalyticsService {
  getSalesMetrics(query: AnalyticsQuery): Promise<SalesMetrics>;
  getCustomerAnalytics(customerId: string): Promise<any>;
  getProductPerformance(productId: string): Promise<any>;
  generateReport(type: string, query: AnalyticsQuery): Promise<any>;
}

// TODO: Implement Analytics Service
// Requirements:
// 1. Use MongoDB aggregation pipelines for complex queries
// 2. Implement caching for expensive analytics queries
// 3. Support real-time and batch analytics
// 4. Add data validation and sanitization
// 5. Implement query optimization strategies
// 6. Support exporting analytics data (CSV, Excel)
// 7. Add scheduled report generation
// 8. Implement data visualization endpoints
// 9. Handle large datasets efficiently with pagination
// 10. Add performance monitoring and query optimization

// Testing Requirements for All Challenges:
// 1. Unit tests with Jest (aim for >90% coverage)
// 2. Integration tests for database operations
// 3. End-to-end API tests with Supertest
// 4. Performance tests for high-load scenarios
// 5. Mock external dependencies appropriately
// 6. Test error handling and edge cases
// 7. Use test containers for database testing
// 8. Implement load testing with Artillery or similar
// 9. Add contract testing for API consistency
// 10. Set up CI/CD pipeline with automated testing

// Additional Technical Skills to Demonstrate:
// 1. TypeScript advanced features (generics, decorators, utility types)
// 2. Express.js middleware patterns
// 3. MongoDB/Mongoose advanced queries and indexing
// 4. Redis patterns (caching, pub/sub, distributed locking)
// 5. Microservices communication patterns
// 6. Error handling and logging best practices
// 7. Security considerations (input validation, rate limiting, authentication)
// 8. Performance optimization techniques
// 9. Docker containerization
// 10. Documentation with OpenAPI/Swagger
