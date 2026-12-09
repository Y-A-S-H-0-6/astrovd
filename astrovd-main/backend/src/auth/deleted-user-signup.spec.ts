import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AdminService } from '../admin/admin.service.js';
import { AccountStatus, Role } from './roles.enum.js';

describe('Permanent User Deletion & Fresh Signup Verification', () => {
  let authService: AuthService;
  let adminService: AdminService;
  let mockJwtService: any;
  let mockPrismaService: any;
  let mockEmailService: any;
  let mockAuditService: any;

  beforeEach(() => {
    mockJwtService = {
      sign: vi.fn().mockReturnValue('mock-jwt-token'),
    };

    mockPrismaService = {
      user: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
        delete: vi.fn(),
      },
      walletTransaction: {
        deleteMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      passwordResetToken: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      otpVerification: {
        create: vi.fn().mockResolvedValue({ id: 'otp-1' }),
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      booking: {
        deleteMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
      orderItem: {
        deleteMany: vi.fn().mockResolvedValue({ count: 4 }),
      },
      order: {
        deleteMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'log-1' }),
      },
      $executeRaw: vi.fn().mockResolvedValue(1),
      $transaction: vi.fn().mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      }),
    };

    mockEmailService = {
      sendVerificationOtpEmail: vi.fn().mockResolvedValue(true),
    };

    mockAuditService = {
      recordLog: vi.fn().mockResolvedValue(true),
    };

    authService = new AuthService(
      mockJwtService,
      mockPrismaService,
      mockEmailService,
    );

    adminService = new AdminService(
      mockPrismaService,
      mockAuditService,
      authService,
    );
  });

  it('TEST-01: active user signup with existing email throws ConflictException', async () => {
    mockPrismaService.user.findFirst.mockResolvedValue({
      id: 'usr-active-1',
      email: 'active@astrovd.com',
      status: AccountStatus.ACTIVE,
      role: Role.USER,
    });

    await expect(
      authService.register({
        name: 'Active User',
        email: 'active@astrovd.com',
        password: 'Password123!',
      } as any),
    ).rejects.toThrow(ConflictException);

    expect(mockEmailService.sendVerificationOtpEmail).not.toHaveBeenCalled();
  });

  it('TEST-02: admin deleteUser permanently removes all child records and user row transactionally', async () => {
    const targetUser = {
      id: 'target-user-uuid',
      name: 'User To Delete',
      email: 'delete_me@astrovd.com',
      role: Role.USER,
      status: AccountStatus.ACTIVE,
      phone: '+919876543210',
    };

    mockPrismaService.user.findUnique.mockResolvedValue(targetUser);

    const actor = {
      sub: 'admin-uuid',
      email: 'admin@astrovd.com',
      role: Role.ADMIN,
    };

    const result = await adminService.deleteUser(actor as any, 'target-user-uuid', '127.0.0.1');

    expect(result.message).toContain('permanently deleted');
    expect(mockPrismaService.$transaction).toHaveBeenCalled();

    // Verify all account-owned records were deleted
    expect(mockPrismaService.walletTransaction.deleteMany).toHaveBeenCalledWith({ where: { userId: 'target-user-uuid' } });
    expect(mockPrismaService.passwordResetToken.deleteMany).toHaveBeenCalledWith({ where: { userId: 'target-user-uuid' } });
    expect(mockPrismaService.otpVerification.deleteMany).toHaveBeenCalledWith({
      where: { identifier: { in: ['delete_me@astrovd.com', '+919876543210'] } },
    });
    expect(mockPrismaService.booking.deleteMany).toHaveBeenCalledWith({ where: { userId: 'target-user-uuid' } });
    expect(mockPrismaService.orderItem.deleteMany).toHaveBeenCalledWith({ where: { order: { userId: 'target-user-uuid' } } });
    expect(mockPrismaService.order.deleteMany).toHaveBeenCalledWith({ where: { userId: 'target-user-uuid' } });

    // Verify SQL delete was executed on User row
    expect(mockPrismaService.$executeRaw).toHaveBeenCalled();

    // Verify AuditLog record was created for the deletion event
    expect(mockPrismaService.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'USER_DELETED',
          targetEmail: 'delete_me@astrovd.com',
        }),
      }),
    );
  });

  it('TEST-03: admin deleteUser does not swallow errors if transaction fails', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'target-fail-uuid',
      name: 'Fail User',
      email: 'fail@astrovd.com',
      role: Role.USER,
    });

    mockPrismaService.$transaction.mockRejectedValueOnce(new Error('Database disk error'));

    const actor = {
      sub: 'admin-uuid',
      email: 'admin@astrovd.com',
      role: Role.ADMIN,
    };

    await expect(
      adminService.deleteUser(actor as any, 'target-fail-uuid', '127.0.0.1'),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it('TEST-04: signup does NOT create user in DB or return access token before OTP verification, and login is rejected', async () => {
    mockPrismaService.user.findFirst.mockResolvedValue(null);

    const regResult = await authService.register({
      name: 'Pending Devotee',
      email: 'delete_me@astrovd.com',
      password: 'FreshPassword123!',
      channel: 'EMAIL',
    } as any);

    // Verify OTP dispatched
    expect(regResult.emailVerificationRequired).toBe(true);
    expect(regResult.deliveryStatus).toBe('SENT');
    expect(mockEmailService.sendVerificationOtpEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        toEmail: 'delete_me@astrovd.com',
        otp: expect.any(String),
      }),
    );

    // CRITICAL: user must NOT be created in database yet!
    expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    expect((regResult as any).accessToken).toBeUndefined();
    expect((regResult as any).user).toBeUndefined();

    // Login attempt before OTP verification must be rejected
    await expect(
      authService.login({
        identifier: 'delete_me@astrovd.com',
        password: 'FreshPassword123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('TEST-05: invalid or expired OTP throws BadRequestException and never creates account in DB', async () => {
    mockPrismaService.user.findFirst.mockResolvedValue(null);

    await authService.register({
      name: 'Devotee',
      email: 'delete_me@astrovd.com',
      password: 'FreshPassword123!',
      channel: 'EMAIL',
    } as any);

    // Invalid OTP
    await expect(
      authService.verifyEmailOtp({
        email: 'delete_me@astrovd.com',
        otp: '000000',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(mockPrismaService.user.create).not.toHaveBeenCalled();
  });

  it('TEST-06: after valid OTP verification, new account is created as ACTIVE with default USER role', async () => {
    mockPrismaService.user.findFirst.mockResolvedValue(null);

    const freshUserId = 'new-user-uuid-999';
    mockPrismaService.user.create.mockResolvedValue({
      id: freshUserId,
      name: 'Fresh Devotee',
      email: 'delete_me@astrovd.com',
      role: Role.USER,
      status: AccountStatus.ACTIVE,
      emailVerified: true,
      walletBalance: 150.0,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date(),
    });

    await authService.register({
      name: 'Fresh Devotee',
      email: 'delete_me@astrovd.com',
      password: 'FreshPassword123!',
      channel: 'EMAIL',
    } as any);

    expect(mockPrismaService.user.create).not.toHaveBeenCalled();

    const otp = mockEmailService.sendVerificationOtpEmail.mock.calls[0][0].otp;
    const verifyResult = await authService.verifyEmailOtp({
      email: 'delete_me@astrovd.com',
      otp,
    });

    expect(verifyResult.message).toContain('Email verified successfully');
    expect(verifyResult.user.id).toBe(freshUserId);
    expect(verifyResult.user.role).toBe(Role.USER);
    expect(verifyResult.user.status).toBe(AccountStatus.ACTIVE);
    expect(verifyResult.accessToken).toBe('mock-jwt-token');

    // Verify DB create was called with correct default USER role and ACTIVE status
    expect(mockPrismaService.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'delete_me@astrovd.com',
          role: 'USER',
          status: 'ACTIVE',
          emailVerified: true,
        }),
      }),
    );
  });
});
