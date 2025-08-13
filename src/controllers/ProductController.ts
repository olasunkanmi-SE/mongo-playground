import { inject } from 'inversify';
import { controller, httpGet, httpPost } from 'inversify-express-utils';
import { Request, Response } from 'express';
import { TYPES } from '../types/types';
import {
  IProductSearchService,
  ProductSearchRequest,
} from '../types/interfaces';

@controller('/api/products')
export class ProductController {
  constructor(
    @inject(TYPES.ProductSearchService)
    private readonly productSearchService: IProductSearchService
  ) {}

  @httpGet('/')
  async getAllProducts(req: Request, res: Response): Promise<void> {
    try {
      // Convert query params to search request for the default endpoint
      const searchRequest: ProductSearchRequest = {
        query: req.query.query as string,
        categoryId: req.query.categoryId as string,
        minPrice: req.query.minPrice
          ? parseFloat(req.query.minPrice as string)
          : undefined,
        maxPrice: req.query.maxPrice
          ? parseFloat(req.query.maxPrice as string)
          : undefined,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as any,
        pageNumber: req.query.pageNumber
          ? parseInt(req.query.pageNumber as string)
          : 1,
        pageSize: req.query.pageSize
          ? parseInt(req.query.pageSize as string)
          : 20,
      };

      const result =
        await this.productSearchService.searchProducts(searchRequest);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error searching products',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @httpGet('/search')
  async searchProducts(req: Request, res: Response): Promise<void> {
    try {
      const searchRequest: ProductSearchRequest = {
        query: req.query.query as string,
        categoryId: req.query.categoryId as string,
        minPrice: req.query.minPrice
          ? parseFloat(req.query.minPrice as string)
          : undefined,
        maxPrice: req.query.maxPrice
          ? parseFloat(req.query.maxPrice as string)
          : undefined,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as any,
        pageNumber: req.query.pageNumber
          ? parseInt(req.query.pageNumber as string)
          : 1,
        pageSize: req.query.pageSize
          ? parseInt(req.query.pageSize as string)
          : 20,
      };

      const result =
        await this.productSearchService.searchProducts(searchRequest);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error searching products',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @httpGet('/:id')
  async getProductById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      // TODO: Implement get product by ID
      res.json({
        success: true,
        message: `Getting product ${id}`,
        data: null,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving product',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
