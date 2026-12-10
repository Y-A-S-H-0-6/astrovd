import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Req,
  Header,
  Query,
} from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { CustomerOrdersQueryDto } from './dto/customer-orders-query.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Throttle } from '@nestjs/throttler';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Header('Cache-Control', 'no-store')
  async createOrder(@CurrentUser() user: any, @Body() dto: CreateOrderDto) {
    const userId = user?.sub || user?.id;
    const order = await this.ordersService.createOrder(userId, dto);
    return {
      ...order,
      order,
      message: 'Order created successfully.',
    };
  }

  @Get('my-orders')
  @Header('Cache-Control', 'private, no-cache, no-store, must-revalidate')
  async getMyOrders(
    @CurrentUser() user: any,
    @Query() query: CustomerOrdersQueryDto,
  ) {
    const userId = user?.sub || user?.id;
    const result = await this.ordersService.getUserOrders(userId, query);
    return {
      orders: result.orders,
      totalRecords: result.totalRecords,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      limit: result.limit,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
      count: result.orders.length,
    };
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-cache, no-store, must-revalidate')
  async getOrderById(@Param('id') id: string, @CurrentUser() user: any) {
    const userId = user?.sub || user?.id;
    return this.ordersService.getOrderById(id, userId, user.role);
  }
}
