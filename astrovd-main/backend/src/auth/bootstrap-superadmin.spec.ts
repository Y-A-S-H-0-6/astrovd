import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AdminService } from '../admin/admin.service.js';
import { BootstrapGuard } from './guards/bootstrap.guard.js';
import { Role, AccountStatus } from './roles.enum.js';
import type { JwtPayload } from './decorators/current-user.decorator.js';

describe('Superadmin Bootstrap & Role Invitation System', () => {
  let authService: AuthService;
  let adminService: AdminService;
  let mockJwtService: any;
  let mockPrismaService: any;
  let mockEmailService: any;
  let mockAuditService: any;
  let bootstrapGuard: BootstrapGuard;

  const superadminActor: JwtPayload = {
    sub: 'superadmin-uuid-1',
    email: 'superadmin@astrovd.com',
    name: 'Super Admin',
    role: Role.SUPERADMIN,
    status: AccountStatus.ACTIVE,
  };

  const adminActor: JwtPayload = {
    sub: 'admin-uuid-1',
    email: 'admin@astrovd.com',
    name: 'Admin User',
    role: Role.ADMIN,
    status: AccountStatus.ACTIVE,
  };

  beforeEach(() => {
    process.env.SUPERADMIN_BOOTSTRAP_KEY = 'test_bootstrap_secret_key_123';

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
        count: vi.fn(),
      },
      walletTransaction: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      passwordResetToken: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      otpVerification: {
        findFirst: vi.fn(),
        create: vi.fn().mockResolvedValue({ id: 'otp-1' }),
        update: vi.fn().mockResolvedValue({ count: 1 }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'log-1' }),
      },
      $executeRaw: vi.fn().mockResolvedValue(1),
      $transaction: vi.fn(async (cb: any) => await cb(mockPrismaService)),
    };

    mockEmailService = {
      sendVerificationOtpEmail: vi.fn().mockResolvedValue(true),
      sendInvitationEmail: vi.fn().mockResolvedValue(true),
    };

    mockAuditService = {
      recordLog: vi.fn().mockResolvedValue(true),
      getLogs: vi.fn().mockResolvedValue({ logs: [], total: 0 }),
    };

    authService = new AuthService(
      mockJwtService,
      mockPrismaService,
      mockEmailService,
    );

    // Prevent test leakage from persisted fallback files
    const testEmails = [
      'superadmin.owner@astrovd.com',
      'invited.admin@astrovd.com',
      'newadmin@astrovd.com',
      'newuser@astrovd.com',
      'invited@astrovd.com',
      'first.superadmin@astrovd.com',
      'peeradmin@astrovd.com',
      'illegal@astrovd.com',
    ];
    for (const email of testEmails) {
      authService['users'].delete(email);
      authService.deletePendingInvitation(email);
    }
    vi.spyOn(authService, 'saveFallbackUsers').mockImplementation(() => {});
    vi.spyOn(authService, 'savePendingInvitations').mockImplementation(() => {});

    adminService = new AdminService(
      mockPrismaService,
      mockAuditService,
      authService,
      mockEmailService,
    );
    vi.spyOn(adminService as any, 'getFallbackUsers').mockReturnValue([]);
    vi.spyOn(adminService as any, 'saveFallbackUsers').mockImplementation(() => {});

    bootstrapGuard = new BootstrapGuard();
  });

  describe('Part 1: BootstrapGuard Security', () => {
    it('TEST-B01: rejects request when x-bootstrap-key header is missing', () => {
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            headers: {},
          }),
        }),
      };

      expect(() => bootstrapGuard.canActivate(mockContext)).toThrow(
        UnauthorizedException,
      );
    });

    it('TEST-B02: rejects request when x-bootstrap-key header has wrong secret', () => {
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 'x-bootstrap-key': 'wrong_key' },
          }),
        }),
      };

      expect(() => bootstrapGuard.canActivate(mockContext)).toThrow(
        UnauthorizedException,
      );
    });

    it('TEST-B03: allows request when x-bootstrap-key matches SUPERADMIN_BOOTSTRAP_KEY', () => {
      const mockContext: any = {
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 'x-bootstrap-key': 'test_bootstrap_secret_key_123' },
          }),
        }),
      };

      expect(bootstrapGuard.canActivate(mockContext)).toBe(true);
    });
  });

  describe('Part 2: Superadmin Bootstrap Endpoint Flow', () => {
    it('TEST-B04: rejects bootstrap if a SUPERADMIN already exists in the database', async () => {
      // Mock existing Superadmin in DB
      mockPrismaService.user.findFirst.mockResolvedValueOnce({
        id: 'existing-superadmin-uuid',
        email: 'owner@astrovd.com',
        role: Role.SUPERADMIN,
      });

      await expect(
        authService.bootstrapSuperadmin({
          email: 'first.superadmin@astrovd.com',
          password: 'SecretPassword@2026',
          name: 'First Owner',
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('TEST-B05: rejects bootstrap if email is already taken by another account', async () => {
      // No superadmin in DB
      mockPrismaService.user.findFirst
        .mockResolvedValueOnce(null) // superadmin check
        .mockResolvedValueOnce({
          // email conflict check
          id: 'user-uuid',
          email: 'seeker@astrovd.com',
          role: Role.USER,
        });

      await expect(
        authService.bootstrapSuperadmin({
          email: 'seeker@astrovd.com',
          password: 'SecretPassword@2026',
        }),
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('TEST-B06: creates first SUPERADMIN in database when no superadmin exists and email is free', async () => {
      // No superadmin in DB, and email is not registered
      mockPrismaService.user.findFirst
        .mockResolvedValueOnce(null) // superadmin check
        .mockResolvedValueOnce(null); // email conflict check

      const createdId = 'new-superadmin-uuid-1';
      mockPrismaService.user.create.mockResolvedValueOnce({
        id: createdId,
        email: 'superadmin.owner@astrovd.com',
        name: 'Superadmin Owner',
        role: Role.SUPERADMIN,
        status: AccountStatus.ACTIVE,
        emailVerified: true,
        walletBalance: 99999.0,
        createdAt: new Date(),
      });

      const result = await authService.bootstrapSuperadmin({
        email: 'superadmin.owner@astrovd.com',
        password: 'SuperSecurePassword@2026',
        name: 'Superadmin Owner',
      });

      expect(result.message).toContain('First Superadmin account bootstrapped');
      expect(result.user.id).toBe(createdId);
      expect(result.user.role).toBe(Role.SUPERADMIN);
      expect(result.user.status).toBe(AccountStatus.ACTIVE);

      // Verify DB creation called with SUPERADMIN role and hashed password (never plaintext)
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'superadmin.owner@astrovd.com',
            role: Role.SUPERADMIN,
            status: AccountStatus.ACTIVE,
            emailVerified: true,
            passwordHash: expect.not.stringContaining('SuperSecurePassword@2026'),
          }),
        }),
      );
    });
  });

  describe('Part 3: Role Management & Email Invitation Flow', () => {
    it('TEST-I01: SUPERADMIN can invite an ADMIN and dispatches OTP email', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);

      const result = await adminService.inviteUser(superadminActor, {
        email: 'newadmin@astrovd.com',
        role: 'ADMIN',
        name: 'Pandit Vishal',
      });

      expect(result.message).toContain('Invitation successfully dispatched');
      expect(result.role).toBe('ADMIN');
      expect(mockEmailService.sendInvitationEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          toEmail: 'newadmin@astrovd.com',
          role: 'ADMIN',
          otp: expect.stringMatching(/^\d{6}$/),
        }),
      );

      // Verify no active user row was created in DB before OTP verification
      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('TEST-I02: ADMIN can successfully invite an ADMIN', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);

      const result = await adminService.inviteUser(adminActor, {
        email: 'peeradmin@astrovd.com',
        role: 'ADMIN',
        name: 'Peer Admin',
      });

      expect(result.message).toContain('Invitation successfully dispatched');
      expect(result.role).toBe('ADMIN');
      expect(mockEmailService.sendInvitationEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          toEmail: 'peeradmin@astrovd.com',
          role: 'ADMIN',
          otp: expect.stringMatching(/^\d{6}$/),
        }),
      );
    });

    it('TEST-I03: ADMIN can invite a standard USER account', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);

      const result = await adminService.inviteUser(adminActor, {
        email: 'newuser@astrovd.com',
        role: 'USER',
        name: 'New Seeker',
      });

      expect(result.message).toContain('Invitation successfully dispatched');
      expect(result.role).toBe('USER');
      expect(mockEmailService.sendInvitationEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          toEmail: 'newuser@astrovd.com',
          role: 'USER',
          otp: expect.stringMatching(/^\d{6}$/),
        }),
      );
      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('TEST-I04: ADMIN attempting to invite a SUPERADMIN throws ForbiddenException', async () => {
      await expect(
        adminService.inviteUser(adminActor, {
          email: 'illegal@astrovd.com',
          role: 'SUPERADMIN' as any,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('TEST-I05: accepting invitation with invalid OTP throws BadRequestException', async () => {
      // First invite an ADMIN
      mockPrismaService.user.findFirst.mockResolvedValue(null);
      await adminService.inviteUser(superadminActor, {
        email: 'invited@astrovd.com',
        role: 'ADMIN',
      });

      // Try accepting with wrong OTP
      await expect(
        authService.acceptInvitation({
          email: 'invited@astrovd.com',
          otp: '000000',
          password: 'MyChosenPassword@2026',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('TEST-I06: accepting invitation with valid OTP creates account with bound role and lets invitee set password', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);

      await adminService.inviteUser(superadminActor, {
        email: 'invited.admin@astrovd.com',
        role: 'ADMIN',
        name: 'Invited Admin',
      });

      // Extract generated OTP
      const sentOtp = mockEmailService.sendInvitationEmail.mock.calls[0][0].otp;

      const createdAdminId = 'created-admin-uuid-777';
      mockPrismaService.user.create.mockResolvedValueOnce({
        id: createdAdminId,
        email: 'invited.admin@astrovd.com',
        name: 'Invited Admin',
        role: Role.ADMIN,
        status: AccountStatus.ACTIVE,
        emailVerified: true,
        walletBalance: 25000,
        createdAt: new Date(),
      });

      const acceptResult = await authService.acceptInvitation({
        email: 'invited.admin@astrovd.com',
        otp: sentOtp,
        password: 'InviteeSecretPassword@2026',
      });

      expect(acceptResult.message).toContain('Your ADMIN account has been activated');
      expect(acceptResult.user.id).toBe(createdAdminId);
      expect(acceptResult.user.role).toBe(Role.ADMIN);
      expect(acceptResult.user.status).toBe(AccountStatus.ACTIVE);
      expect(acceptResult.accessToken).toBe('mock-jwt-token');

      // Verify DB creation called with bound role ADMIN and hashed password
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'invited.admin@astrovd.com',
            role: Role.ADMIN,
            status: AccountStatus.ACTIVE,
            emailVerified: true,
            passwordHash: expect.not.stringContaining('InviteeSecretPassword@2026'),
          }),
        }),
      );
    });
  });
});
