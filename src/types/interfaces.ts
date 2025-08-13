// Core interfaces for the Frasers Group interview challenges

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

// Order types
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

// Inventory types
export interface InventoryItem {
  productId: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  lastUpdated: Date;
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

// Cache service interface
export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<boolean>;
  delete(key: string): Promise<boolean>;
  deleteByPattern(pattern: string): Promise<number>;
  exists(key: string): Promise<boolean>;
}
