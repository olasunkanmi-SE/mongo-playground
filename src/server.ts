import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { Container } from 'inversify';
import { InversifyExpressServer } from 'inversify-express-utils';

import { logger } from './config/logger';
import { connectDatabase } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import { configureContainer } from './config/container';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    // Connect to database
    await connectDatabase();
    logger.info('Database connected successfully');

    // Configure DI container
    const container = configureContainer();
    
    // Create InversifyJS Express server
    const server = new InversifyExpressServer(container);
    
    server.setConfig((app) => {
      // Security middleware
      app.use(helmet());
      app.use(cors());
      app.use(compression());
      
      // Logging
      app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));
      
      // Body parsing
      app.use(express.json({ limit: '10mb' }));
      app.use(express.urlencoded({ extended: true }));
      
      // Health check
      app.get('/health', (req, res) => {
        res.json({ status: 'OK', timestamp: new Date().toISOString() });
      });
    });

    server.setErrorConfig((app) => {
      app.use(errorHandler);
    });

    const app = server.build();
    
    app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  logger.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

bootstrap();
