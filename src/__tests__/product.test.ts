import request from 'supertest';
import { Container } from 'inversify';
import { InversifyExpressServer } from 'inversify-express-utils';
import { Application } from 'express';
import { TYPES } from '../types/types';
import { ProductController } from '../controllers/productController';
import { ProductService } from '../services/productService';
import { ProductRepository } from '../repositories/productRepository';

describe('Product API', () => {
  let app: Application;
  let container: Container;

  beforeAll(async () => {
    container = new Container();

    // Bind mock dependencies
    container
      .bind<ProductRepository>(TYPES.ProductRepository)
      .to(ProductRepository);
    container.bind<ProductService>(TYPES.ProductService).to(ProductService);
    container
      .bind<ProductController>(TYPES.ProductController)
      .to(ProductController);

    const server = new InversifyExpressServer(container);
    app = server.build();
  });

  describe('GET /api/products/search', () => {
    it('should return products with default pagination', async () => {
      const response = await request(app)
        .get('/api/products/search')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('items');
      expect(response.body.data).toHaveProperty('totalCount');
    });

    it('should validate query parameters', async () => {
      const response = await request(app)
        .get('/api/products/search?pageSize=invalid')
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('errors');
    });
  });
});
