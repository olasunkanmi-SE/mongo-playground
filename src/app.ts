#!/usr/bin/env node

/**
 * Development startup script
 * This script demonstrates how to run the Frasers Group interview challenges
 */

import 'reflect-metadata';
import { config } from 'dotenv';

// Load environment variables
config();

import { Container } from 'inversify';
import { InversifyExpressServer } from 'inversify-express-utils';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

// Import types and services
import { TYPES } from './types/types';
import { ProductSearchService } from './services/ProductSearchService';
import { OrderService } from './services/OrderService';
import { InventoryService } from './services/InventoryService';
import { CacheService } from './services/CacheService';
import { ProductRepository } from './repositories/ProductRepository';
import { OrderRepository } from './repositories/OrderRepository';
import { ProductController } from './controllers/ProductController';
import { logger } from './config/logger';

// Import middleware
import { errorHandler } from './middleware/errorHandler';

const container = new Container();

// Bind services
container
  .bind<ProductSearchService>(TYPES.ProductSearchService)
  .to(ProductSearchService);
container.bind<OrderService>(TYPES.OrderService).to(OrderService);
container.bind<InventoryService>(TYPES.InventoryService).to(InventoryService);
container.bind<CacheService>(TYPES.CacheService).to(CacheService);

// Bind repositories
container
  .bind<ProductRepository>(TYPES.ProductRepository)
  .to(ProductRepository);
container.bind<OrderRepository>(TYPES.OrderRepository).to(OrderRepository);

// Bind controllers
container
  .bind<ProductController>(TYPES.ProductController)
  .to(ProductController);

// Create server
const server = new InversifyExpressServer(container);

server.setConfig((app) => {
  // Security middleware
  app.use(helmet());
  app.use(cors());
  app.use(compression());

  // Logging
  app.use(
    morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) },
    })
  );

  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Health check
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
    });
  });
});

server.setErrorConfig((app) => {
  // Error handling middleware
  app.use(errorHandler);
});

const app = server.build();
const port = process.env.PORT || 3000;

app.listen(port, () => {
  logger.info(`🚀 Frasers Group Interview Server running on port ${port}`);
  logger.info(`📊 Health check available at http://localhost:${port}/health`);
  logger.info(
    `🔍 Product search API: http://localhost:${port}/api/products/search`
  );
  logger.info(`📦 Order API: http://localhost:${port}/api/orders`);
  logger.info(`Environment: ${process.env.NODE_ENV}`);
});

export { app };
