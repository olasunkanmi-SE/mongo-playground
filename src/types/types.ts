export const TYPES = {
  // Services
  ProductSearchService: Symbol.for('ProductSearchService'),
  ProductService: Symbol.for('ProductService'),
  OrderService: Symbol.for('OrderService'),
  InventoryService: Symbol.for('InventoryService'),
  CacheService: Symbol.for('CacheService'),

  // Repositories
  ProductRepository: Symbol.for('ProductRepository'),
  OrderRepository: Symbol.for('OrderRepository'),

  // Controllers
  ProductController: Symbol.for('ProductController'),
  OrderController: Symbol.for('OrderController'),

  // External Services
  PaymentService: Symbol.for('PaymentService'),
  EventPublisher: Symbol.for('EventPublisher'),
};
