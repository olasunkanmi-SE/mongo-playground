import { inject } from 'inversify';
import {
  controller,
  httpGet,
  httpPost,
  httpPut,
} from 'inversify-express-utils';
import { Request, Response } from 'express';
import { TYPES } from '../types/types';
import { IInventoryService } from '../types/interfaces';

@controller('/api/inventory')
export class InventoryController {
  constructor(
    @inject(TYPES.InventoryService)
    private readonly inventoryService: IInventoryService
  ) {}

  @httpGet('/:productId')
  async getInventory(req: Request, res: Response): Promise<void> {
    try {
      const { productId } = req.params;
      const inventory = await this.inventoryService.getInventory(productId);

      if (inventory) {
        res.json({
          success: true,
          data: inventory,
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'Inventory not found',
        });
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving inventory',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @httpPost('/reserve')
  async reserveInventory(req: Request, res: Response): Promise<void> {
    try {
      const { items } = req.body;
      const result = await this.inventoryService.reserveItems(items);

      res.json({
        success: result.success,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error reserving inventory',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @httpGet('/low-stock')
  async getLowStockItems(req: Request, res: Response): Promise<void> {
    try {
      const items = await this.inventoryService.getLowStockItems();

      res.json({
        success: true,
        data: items,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving low stock items',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
