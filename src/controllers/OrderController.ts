import { inject } from 'inversify';
import {
  controller,
  httpPost,
  httpGet,
  httpPut,
} from 'inversify-express-utils';
import { Request, Response } from 'express';
import { TYPES } from '../types/types';
import { IOrderService, CreateOrderRequest } from '../types/interfaces';

@controller('/api/orders')
export class OrderController {
  constructor(
    @inject(TYPES.OrderService) private readonly orderService: IOrderService
  ) {}

  @httpGet('/')
  async getAllOrders(req: Request, res: Response): Promise<void> {
    try {
      // For now, return empty list - implement pagination later
      res.json({
        success: true,
        data: {
          items: [],
          totalCount: 0,
          pageSize: 20,
          pageNumber: 1,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        message: 'Orders endpoint working - implement actual retrieval',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving orders',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @httpPost('/')
  async createOrder(req: Request, res: Response): Promise<void> {
    try {
      const orderRequest: CreateOrderRequest = req.body;
      const result = await this.orderService.processOrder(orderRequest);

      if (result.success) {
        res.status(201).json({
          success: true,
          data: { orderId: result.orderId },
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Order processing failed',
          errors: result.errors,
        });
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error processing order',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @httpGet('/:id')
  async getOrder(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const order = await this.orderService.getOrderById(id);

      if (order) {
        res.json({
          success: true,
          data: order,
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'Order not found',
        });
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error retrieving order',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
