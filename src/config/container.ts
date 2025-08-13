import { Container } from 'inversify';
import { TYPES } from '../types/types';

// Services
import { ProductSearchService } from '../services/ProductSearchService';
import { OrderService } from '../services/OrderService';
import { InventoryService } from '../services/InventoryService';
import { CacheService } from '../services/CacheService';

// Repositories
import { ProductRepository } from '../repositories/ProductRepository';
import { OrderRepository } from '../repositories/OrderRepository';

// Controllers
import '../controllers/ProductController';
import '../controllers/OrderController';
import '../controllers/InventoryController';

export function configureContainer(): Container {
  const container = new Container();

  // Bind services
  container.bind(TYPES.ProductSearchService).to(ProductSearchService);
  container.bind(TYPES.OrderService).to(OrderService);
  container.bind(TYPES.InventoryService).to(InventoryService);
  container.bind(TYPES.CacheService).to(CacheService);

  // Bind repositories
  container.bind(TYPES.ProductRepository).to(ProductRepository);
  container.bind(TYPES.OrderRepository).to(OrderRepository);

  return container;
}
