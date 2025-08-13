# Node.js & TypeScript Code Examples

## 1. Product Search API

### Types and Interfaces
```typescript
// types/product.ts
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

export interface ProductSearchRequest {
  query?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'relevance' | 'price' | 'name' | 'date';
  sortOrder?: 'asc' | 'desc';
  pageNumber?: number;
  pageSize?: number;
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
```

### Express Controller with Validation
```typescript
// controllers/productController.ts
import { Request, Response, NextFunction } from 'express';
import { ProductSearchService } from '../services/productSearchService';
import { ProductSearchRequest } from '../types/product';
import Joi from 'joi';

const searchSchema = Joi.object({
  query: Joi.string().optional(),
  categoryId: Joi.string().optional(),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
  sortBy: Joi.string().valid('relevance', 'price', 'name', 'date').default('relevance'),
  sortOrder: Joi.string().valid('asc', 'desc').default('asc'),
  pageNumber: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(20)
});

export class ProductController {
  constructor(private productSearchService: ProductSearchService) {}

  public searchProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { error, value } = searchSchema.validate(req.query);
      
      if (error) {
        res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.details.map(detail => detail.message)
        });
        return;
      }

      const searchRequest: ProductSearchRequest = value;
      const result = await this.productSearchService.searchProducts(searchRequest);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };
}
```

### Service Layer with Caching
```typescript
// services/productSearchService.ts
import { Product, ProductSearchRequest, PagedResult } from '../types/product';
import { ProductRepository } from '../repositories/productRepository';
import { CacheService } from './cacheService';
import { ElasticSearchService } from './elasticSearchService';
import { Logger } from 'winston';

export class ProductSearchService {
  constructor(
    private productRepository: ProductRepository,
    private cacheService: CacheService,
    private elasticSearchService: ElasticSearchService,
    private logger: Logger
  ) {}

  public async searchProducts(request: ProductSearchRequest): Promise<PagedResult<Product>> {
    const cacheKey = this.generateCacheKey(request);
    
    // Try to get from cache first
    const cachedResult = await this.cacheService.get<PagedResult<Product>>(cacheKey);
    if (cachedResult) {
      this.logger.info('Cache hit for product search', { cacheKey });
      return cachedResult;
    }

    try {
      // Search using Elasticsearch for text queries
      const result = request.query 
        ? await this.searchWithElastic(request)
        : await this.searchWithDatabase(request);

      // Cache the result for 5 minutes
      await this.cacheService.set(cacheKey, result, 300);
      
      this.logger.info('Product search completed', { 
        query: request.query, 
        totalCount: result.totalCount 
      });

      return result;
    } catch (error) {
      this.logger.error('Error in product search', { error: error.message, request });
      throw error;
    }
  }

  private async searchWithElastic(request: ProductSearchRequest): Promise<PagedResult<Product>> {
    const searchQuery = {
      bool: {
        must: [
          request.query ? {
            multi_match: {
              query: request.query,
              fields: ['name^2', 'description', 'tags'],
              fuzziness: 'AUTO'
            }
          } : { match_all: {} }
        ],
        filter: this.buildFilters(request)
      }
    };

    const sort = this.buildElasticSort(request);
    const offset = ((request.pageNumber || 1) - 1) * (request.pageSize || 20);

    const response = await this.elasticSearchService.search({
      index: 'products',
      body: {
        query: searchQuery,
        sort,
        from: offset,
        size: request.pageSize || 20
      }
    });

    return {
      items: response.body.hits.hits.map((hit: any) => hit._source),
      totalCount: response.body.hits.total.value,
      pageSize: request.pageSize || 20,
      pageNumber: request.pageNumber || 1,
      totalPages: Math.ceil(response.body.hits.total.value / (request.pageSize || 20)),
      hasNextPage: offset + (request.pageSize || 20) < response.body.hits.total.value,
      hasPreviousPage: (request.pageNumber || 1) > 1
    };
  }

  private generateCacheKey(request: ProductSearchRequest): string {
    return `product_search:${JSON.stringify(request)}`;
  }

  private buildFilters(request: ProductSearchRequest): any[] {
    const filters: any[] = [{ term: { isActive: true } }];

    if (request.categoryId) {
      filters.push({ term: { categoryId: request.categoryId } });
    }

    if (request.minPrice !== undefined || request.maxPrice !== undefined) {
      const priceRange: any = {};
      if (request.minPrice !== undefined) priceRange.gte = request.minPrice;
      if (request.maxPrice !== undefined) priceRange.lte = request.maxPrice;
      filters.push({ range: { price: priceRange } });
    }

    return filters;
  }
}
```

## 2. Order Processing Service

### Order Domain Models
```typescript
// models/order.ts
export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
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
  shippingAddress: string;
  paymentMethod: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CreateOrderRequest {
  customerId: string;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  shippingAddress: string;
  paymentMethod: string;
}

export interface OrderResult {
  success: boolean;
  orderId?: string;
  errors: string[];
}
```

### Order Service with Event Publishing
```typescript
// services/orderService.ts
import { Order, CreateOrderRequest, OrderResult, OrderStatus } from '../models/order';
import { OrderRepository } from '../repositories/orderRepository';
import { ProductRepository } from '../repositories/productRepository';
import { InventoryService } from './inventoryService';
import { PaymentService } from './paymentService';
import { EventPublisher } from './eventPublisher';
import { Logger } from 'winston';
import { v4 as uuidv4 } from 'uuid';

export class OrderService {
  constructor(
    private orderRepository: OrderRepository,
    private productRepository: ProductRepository,
    private inventoryService: InventoryService,
    private paymentService: PaymentService,
    private eventPublisher: EventPublisher,
    private logger: Logger
  ) {}

  public async processOrder(request: CreateOrderRequest): Promise<OrderResult> {
    const orderId = uuidv4();
    const session = await this.orderRepository.startSession();

    try {
      await session.startTransaction();

      // Validate order
      const validationResult = await this.validateOrder(request);
      if (!validationResult.isValid) {
        return {
          success: false,
          errors: validationResult.errors
        };
      }

      // Reserve inventory
      const reservationResult = await this.inventoryService.reserveItems(
        request.items.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      );

      if (!reservationResult.success) {
        return {
          success: false,
          errors: ['Insufficient inventory for one or more items']
        };
      }

      // Create order
      const order = await this.createOrder(orderId, request);
      await this.orderRepository.save(order, { session });

      // Publish order created event
      await this.eventPublisher.publish('order.created', {
        orderId: order.id,
        customerId: order.customerId,
        items: order.items,
        total: order.total,
        timestamp: new Date()
      });

      await session.commitTransaction();

      // Process payment asynchronously
      setImmediate(async () => {
        try {
          await this.processPaymentAsync(order.id);
        } catch (error) {
          this.logger.error('Async payment processing failed', { 
            orderId: order.id, 
            error: error.message 
          });
        }
      });

      this.logger.info('Order processed successfully', { orderId: order.id });

      return {
        success: true,
        orderId: order.id,
        errors: []
      };
    } catch (error) {
      await session.abortTransaction();
      this.logger.error('Error processing order', { error: error.message, request });
      throw error;
    } finally {
      await session.endSession();
    }
  }

  private async validateOrder(request: CreateOrderRequest): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    // Validate customer exists
    // Validate products exist and are active
    // Validate quantities are positive
    
    for (const item of request.items) {
      const product = await this.productRepository.findById(item.productId);
      if (!product) {
        errors.push(`Product ${item.productId} not found`);
      } else if (!product.isActive) {
        errors.push(`Product ${product.name} is not available`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  private async createOrder(orderId: string, request: CreateOrderRequest): Promise<Order> {
    const orderItems = await Promise.all(
      request.items.map(async (item) => {
        const product = await this.productRepository.findById(item.productId);
        return {
          productId: item.productId,
          productName: product!.name,
          productSku: product!.sku,
          quantity: item.quantity,
          unitPrice: product!.price,
          totalPrice: product!.price * item.quantity
        };
      })
    );

    const subtotal = orderItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = subtotal * 0.2; // 20% VAT
    const shipping = subtotal > 50 ? 0 : 5.99; // Free shipping over £50

    return {
      id: orderId,
      orderNumber: `ORD-${Date.now()}`,
      customerId: request.customerId,
      items: orderItems,
      status: OrderStatus.PENDING,
      subtotal,
      tax,
      shipping,
      total: subtotal + tax + shipping,
      shippingAddress: request.shippingAddress,
      paymentMethod: request.paymentMethod,
      createdAt: new Date()
    };
  }
}
```

## 3. Background Job Processing

### Bull Queue Integration
```typescript
// services/queueService.ts
import Bull, { Job, Queue } from 'bull';
import { Logger } from 'winston';
import Redis from 'ioredis';

export interface OrderProcessingJob {
  orderId: string;
  customerId: string;
  attempt: number;
}

export class QueueService {
  private orderQueue: Queue<OrderProcessingJob>;
  private redis: Redis;

  constructor(
    redisUrl: string,
    private logger: Logger
  ) {
    this.redis = new Redis(redisUrl);
    this.orderQueue = new Bull<OrderProcessingJob>('order processing', {
      redis: {
        host: this.redis.options.host,
        port: this.redis.options.port
      },
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      }
    });

    this.setupProcessors();
  }

  private setupProcessors(): void {
    this.orderQueue.process('process-payment', 5, async (job: Job<OrderProcessingJob>) => {
      const { orderId, customerId } = job.data;
      
      try {
        this.logger.info('Processing payment for order', { orderId, customerId });
        
        // Simulate payment processing
        await this.processPayment(orderId);
        
        this.logger.info('Payment processed successfully', { orderId });
      } catch (error) {
        this.logger.error('Payment processing failed', { 
          orderId, 
          error: error.message,
          attempt: job.attemptsMade + 1
        });
        throw error;
      }
    });

    this.orderQueue.on('completed', (job: Job<OrderProcessingJob>) => {
      this.logger.info('Job completed', { jobId: job.id, orderId: job.data.orderId });
    });

    this.orderQueue.on('failed', (job: Job<OrderProcessingJob>, err: Error) => {
      this.logger.error('Job failed', { 
        jobId: job.id, 
        orderId: job.data.orderId, 
        error: err.message 
      });
    });
  }

  public async addPaymentJob(orderId: string, customerId: string): Promise<void> {
    await this.orderQueue.add('process-payment', {
      orderId,
      customerId,
      attempt: 1
    }, {
      delay: 5000 // Process after 5 seconds
    });
  }

  private async processPayment(orderId: string): Promise<void> {
    // Implement actual payment processing logic
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate async work
  }
}
```

## 4. Cache Service Implementation

### Redis Cache Service
```typescript
// services/cacheService.ts
import Redis from 'ioredis';
import { Logger } from 'winston';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  tags?: string[]; // For grouped invalidation
}

export class CacheService {
  private redis: Redis;

  constructor(
    redisUrl: string,
    private logger: Logger
  ) {
    this.redis = new Redis(redisUrl, {
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
      lazyConnect: true
    });

    this.redis.on('error', (error) => {
      this.logger.error('Redis connection error', { error: error.message });
    });

    this.redis.on('connect', () => {
      this.logger.info('Connected to Redis');
    });
  }

  public async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redis.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      this.logger.error('Cache get error', { key, error: error.message });
      return null; // Fail gracefully
    }
  }

  public async set<T>(key: string, value: T, options?: CacheOptions): Promise<boolean> {
    try {
      const serialized = JSON.stringify(value);
      
      if (options?.ttl) {
        await this.redis.setex(key, options.ttl, serialized);
      } else {
        await this.redis.set(key, serialized);
      }

      // Handle cache tags for grouped invalidation
      if (options?.tags) {
        await Promise.all(
          options.tags.map(tag => this.redis.sadd(`tag:${tag}`, key))
        );
      }

      return true;
    } catch (error) {
      this.logger.error('Cache set error', { key, error: error.message });
      return false;
    }
  }

  public async delete(key: string): Promise<boolean> {
    try {
      const result = await this.redis.del(key);
      return result > 0;
    } catch (error) {
      this.logger.error('Cache delete error', { key, error: error.message });
      return false;
    }
  }

  public async deleteByPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length === 0) return 0;
      
      const result = await this.redis.del(...keys);
      return result;
    } catch (error) {
      this.logger.error('Cache delete by pattern error', { pattern, error: error.message });
      return 0;
    }
  }

  public async deleteByTag(tag: string): Promise<number> {
    try {
      const keys = await this.redis.smembers(`tag:${tag}`);
      if (keys.length === 0) return 0;

      // Delete all keys with this tag
      await this.redis.del(...keys);
      
      // Remove the tag set
      await this.redis.del(`tag:${tag}`);
      
      return keys.length;
    } catch (error) {
      this.logger.error('Cache delete by tag error', { tag, error: error.message });
      return 0;
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      this.logger.error('Cache exists error', { key, error: error.message });
      return false;
    }
  }

  // Distributed locking
  public async acquireLock(key: string, ttl: number = 30): Promise<boolean> {
    try {
      const result = await this.redis.set(`lock:${key}`, '1', 'EX', ttl, 'NX');
      return result === 'OK';
    } catch (error) {
      this.logger.error('Lock acquisition error', { key, error: error.message });
      return false;
    }
  }

  public async releaseLock(key: string): Promise<boolean> {
    try {
      const result = await this.redis.del(`lock:${key}`);
      return result > 0;
    } catch (error) {
      this.logger.error('Lock release error', { key, error: error.message });
      return false;
    }
  }
}
```

## 5. Error Handling Middleware

### Express Error Handler
```typescript
// middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { Logger } from 'winston';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (logger: Logger) => {
  return (error: Error, req: Request, res: Response, next: NextFunction): void => {
    let statusCode = 500;
    let message = 'Internal Server Error';
    let errors: string[] = [];

    if (error instanceof AppError) {
      statusCode = error.statusCode;
      message = error.message;
    } else if (error.name === 'ValidationError') {
      statusCode = 400;
      message = 'Validation Error';
      errors = Object.values(error).map((err: any) => err.message);
    } else if (error.name === 'CastError') {
      statusCode = 400;
      message = 'Invalid ID format';
    }

    logger.error('Request error', {
      message: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      statusCode,
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });

    res.status(statusCode).json({
      success: false,
      message,
      errors: errors.length > 0 ? errors : undefined,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  };
};
```
