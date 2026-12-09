import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  Req,
  Header,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service.js';
import { BookAppointmentDto } from './dto/book-appointment.dto.js';
import { CustomerBookingsQueryDto } from './dto/customer-bookings-query.dto.js';
import { ListServicesQueryDto } from './dto/list-services-query.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/decorators/current-user.decorator.js';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Service Appointments & Consultations')
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('services')
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @ApiOperation({
    summary: 'List all sacred Vedic services and rituals with optional pagination and filters',
    description: 'Returns canonical service catalogue with descriptions, prices, pandits, and badges.',
  })
  @ApiQuery({ name: 'category', required: false, example: 'astrology' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 9 })
  @ApiQuery({ name: 'search', required: false, example: 'kundli' })
  @ApiQuery({ name: 'sort', required: false, example: 'price-low' })
  getServices(@Query() query?: ListServicesQueryDto | string) {
    return this.appointmentsService.getServices(query);
  }

  @Get('categories')
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @ApiOperation({ summary: 'List active service categories with live counts' })
  getServiceCategories() {
    return this.appointmentsService.getServiceCategories();
  }

  @Get('consultation-pricing')
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @ApiOperation({
    summary: 'Get consultation mode pricing (Video Call, Voice Call, In-Person Meet)',
  })
  getConsultationPricing() {
    return this.appointmentsService.getConsultationPricing();
  }

  @Get('services/:serviceId')
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @ApiOperation({ summary: 'Get single service details by stable ID or slug' })
  @ApiParam({ name: 'serviceId', example: 'astrological_consultation' })
  getServiceById(@Param('serviceId') serviceId: string) {
    return this.appointmentsService.getServiceById(serviceId);
  }

  @Get('slots')
  @Header('Cache-Control', 'public, max-age=5, stale-while-revalidate=15')
  @ApiOperation({
    summary: 'Get published appointment slots and real-time availability for a date',
  })
  @ApiQuery({ name: 'serviceId', example: 'astrological_consultation' })
  @ApiQuery({ name: 'date', example: '2026-10-25' })
  getAvailableSlots(
    @Query('serviceId') serviceId: string,
    @Query('date') date: string,
  ) {
    return this.appointmentsService.getAvailableSlots(serviceId, date);
  }

  @Get('join-window')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Get public join button unlock window settings',
  })
  getJoinWindowConfig() {
    return this.appointmentsService.getJoinWindowConfig();
  }

  @Post('book')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Book an appointment slot for a selected service',
    description:
      'Atomically books an appointment slot for the authenticated seeker with concurrency protection against double-booking.',
  })
  @ApiResponse({ status: 201, description: 'Appointment successfully booked' })
  @ApiResponse({ status: 400, description: 'Validation error, invalid slot, or dummy phone' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Conflict - slot already reserved' })
  async bookAppointment(
    @CurrentUser() actor: JwtPayload,
    @Body() dto: BookAppointmentDto,
    @Req() req: Request,
  ) {
    const ipAddress = req.ip || req.socket?.remoteAddress;
    return await this.appointmentsService.bookAppointment(actor, dto, ipAddress);
  }

  @Get('my-bookings')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'private, no-cache, no-store, must-revalidate')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'View authenticated customer’s own consultation appointments with pagination',
  })
  @ApiResponse({ status: 200, description: 'Customer bookings returned successfully' })
  async getMyBookings(
    @CurrentUser() actor: JwtPayload,
    @Query() query: CustomerBookingsQueryDto,
  ) {
    return await this.appointmentsService.getCustomerBookings(actor.sub, query);
  }

  @Post(':id/pay')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Complete payment for an approved consultation appointment',
  })
  async payForBooking(
    @CurrentUser() actor: JwtPayload,
    @Param('id') id: string,
    @Body() body: { paymentMethod?: string },
  ) {
    return await this.appointmentsService.payForBooking(actor, id, body?.paymentMethod);
  }

  @Get('bookings/:id/join')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get meeting link for a booking when inside the 5-minute join window',
  })
  async joinBooking(
    @CurrentUser() actor: JwtPayload,
    @Param('id') id: string,
  ) {
    return await this.appointmentsService.joinBooking(actor, id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get single appointment details (owner or admin only)',
  })
  @ApiParam({ name: 'id', description: 'Booking UUID' })
  @ApiResponse({ status: 200, description: 'Booking details returned' })
  @ApiResponse({ status: 403, description: 'Forbidden - not authorized to view another customer’s booking' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async getBookingById(
    @CurrentUser() actor: JwtPayload,
    @Param('id') id: string,
  ) {
    return await this.appointmentsService.getBookingById(actor, id);
  }
}
