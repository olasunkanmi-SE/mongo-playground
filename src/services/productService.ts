import { injectable } from 'inversify';
import { Product } from '../types/product';

@injectable()
export class ProductService {
  async getProductById(id: string): Promise<Product | null> {
    // Mock implementation for now
    return {
      id,
      sku: 'MOCK-SKU',
      name: 'Mock Product',
      description: 'A mock product for testing',
      categoryId: 'category-1',
      categoryName: 'Mock Category',
      brandId: 'brand-1',
      brandName: 'Mock Brand',
      price: 99.99,
      stockQuantity: 10,
      isActive: true,
      createdAt: new Date(),
      tags: ['mock', 'test'],
    };
  }

  async updateProduct(
    id: string,
    updates: Partial<Product>
  ): Promise<Product | null> {
    // Mock implementation
    const product = await this.getProductById(id);
    if (!product) return null;

    return { ...product, ...updates };
  }
}
