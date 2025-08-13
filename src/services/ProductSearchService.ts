import { injectable } from 'inversify';
import { 
  IProductSearchService, 
  ProductSearchRequest, 
  PagedResult, 
  Product 
} from '../types/interfaces';

@injectable()
export class ProductSearchService implements IProductSearchService {
  
  async searchProducts(request: ProductSearchRequest): Promise<PagedResult<Product>> {
    // TODO: Implement product search logic
    // This is a placeholder implementation for the interview challenge
    
    const mockProducts: Product[] = [
      {
        id: '1',
        sku: 'SPD-001',
        name: 'Nike Air Max 270',
        description: 'Comfortable running shoes with Air Max technology',
        categoryId: 'shoes',
        categoryName: 'Shoes',
        brandId: 'nike',
        brandName: 'Nike',
        price: 129.99,
        stockQuantity: 50,
        isActive: true,
        createdAt: new Date(),
        tags: ['running', 'sports', 'nike']
      }
    ];

    // Apply basic filtering (implement your logic here)
    let filteredProducts = mockProducts;
    
    if (request.query) {
      filteredProducts = filteredProducts.filter(p => 
        p.name.toLowerCase().includes(request.query!.toLowerCase()) ||
        p.description.toLowerCase().includes(request.query!.toLowerCase())
      );
    }

    if (request.categoryId) {
      filteredProducts = filteredProducts.filter(p => p.categoryId === request.categoryId);
    }

    if (request.minPrice) {
      filteredProducts = filteredProducts.filter(p => p.price >= request.minPrice!);
    }

    if (request.maxPrice) {
      filteredProducts = filteredProducts.filter(p => p.price <= request.maxPrice!);
    }

    // Pagination
    const pageNumber = request.pageNumber || 1;
    const pageSize = request.pageSize || 20;
    const startIndex = (pageNumber - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);
    const totalCount = filteredProducts.length;
    const totalPages = Math.ceil(totalCount / pageSize);

    return {
      items: paginatedProducts,
      totalCount,
      pageSize,
      pageNumber,
      totalPages,
      hasNextPage: pageNumber < totalPages,
      hasPreviousPage: pageNumber > 1
    };
  }
}
