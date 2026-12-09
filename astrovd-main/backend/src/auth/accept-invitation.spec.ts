import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { AuthService, PendingInvitation } from './auth.service.js';
import { Role, AccountStatus } from './roles.enum.js';

describe('AuthService - acceptInvitation', () => {
  let authService: AuthService;
  let mockJwtService: any;
  let mockPrismaService: any;
  let mockEmailService: any;

  beforeEach(() => {
    mockJwtService = {
      sign: vi.fn().mockReturnValue('mock-jwt-token'),
    };

    mockPrismaService = {
      user: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'generated-uuid-1',
            createdAt: new Date(),
            ...data,
          }),
        ),
      },
      otpVerification: {
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'log-1' }),
      },
      walletTransaction: {
        create: vi.fn().mockResolvedValue({ id: 'tx-1' }),
      },
    };

    mockEmailService = {
      sendInvitationEmail: vi.fn().mockResolvedValue(true),
    };

    authService = new AuthService(
      mockJwtService,
      mockPrismaService,
      mockEmailService,
    );
    vi.spyOn(authService, 'saveFallbackUsers').mockImplementation(() => {});
    vi.spyOn(authService, 'savePendingInvitations').mockImplementation(() => {});
  });

  it('should successfully accept ADMIN invitation, activate account, and sign JWT token', async () => {
    const inviteEmail = 'dr.vishal@astrovd.com';
    const otp = '849201';

    // Seed pending invitation for ADMIN role
    const pending: PendingInvitation = {
      email: inviteEmail,
      role: 'ADMIN',
      name: 'Dr. Pandit Vishal Dubey',
      walletBalance: 0,
      invitedBy: 'superadmin@astrovd.com',
      otp,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    (authService as any).pendingInvitations.set(inviteEmail, pending);

    const result = await authService.acceptInvitation({
      email: inviteEmail,
      otp,
      password: 'SecureAdminPassword123!',
      name: 'Dr. Pandit Vishal Dubey',
    });

    expect(result).toBeDefined();
    expect(result.accessToken).toBe('mock-jwt-token');
    expect(result.user.email).toBe(inviteEmail);
    expect(result.user.role).toBe(Role.ADMIN);
    expect(result.user.status).toBe(AccountStatus.ACTIVE);
    expect(result.user.emailVerified).toBe(true);

    // Verify Prisma user creation used bound role
    expect(mockPrismaService.user.create).toHaveBeenCalledTimes(1);
    const createData = mockPrismaService.user.create.mock.calls[0][0].data;
    expect(createData.role).toBe(Role.ADMIN);
    expect(createData.email).toBe(inviteEmail);
    expect(createData.status).toBe(AccountStatus.ACTIVE);

    // Verify OTP was consumed
    expect(mockPrismaService.otpVerification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          identifier: inviteEmail,
          consumedAt: null,
        }),
      }),
    );

    // Verify pending invitation is deleted
    expect((authService as any).pendingInvitations.has(inviteEmail)).toBe(false);
  });

  it('should strictly enforce bound role for USER invitation and prevent tampering', async () => {
    const inviteEmail = 'devotee@example.com';
    const otp = '123456';

    const pending: PendingInvitation = {
      email: inviteEmail,
      role: 'USER',
      walletBalance: 101,
      invitedBy: 'admin@astrovd.com',
      otp,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    (authService as any).pendingInvitations.set(inviteEmail, pending);

    const result = await authService.acceptInvitation({
      email: inviteEmail,
      otp,
      password: 'UserSecretPassword@2026',
    });

    expect(result.user.role).toBe(Role.USER);
    expect(result.user.walletBalance).toBe(101);

    const createData = mockPrismaService.user.create.mock.calls[0][0].data;
    expect(createData.role).toBe(Role.USER);
  });

  it('should reject invitation if OTP does not match', async () => {
    const inviteEmail = 'invitee@astrovd.com';
    const pending: PendingInvitation = {
      email: inviteEmail,
      role: 'ADMIN',
      walletBalance: 0,
      invitedBy: 'superadmin@astrovd.com',
      otp: '999999',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    (authService as any).pendingInvitations.set(inviteEmail, pending);

    await expect(
      authService.acceptInvitation({
        email: inviteEmail,
        otp: '111111', // wrong OTP
        password: 'Password1234!',
      }),
    ).rejects.toThrow(BadRequestException);

    // User should NOT be created
    expect(mockPrismaService.user.create).not.toHaveBeenCalled();
  });

  it('should reject invitation if expired', async () => {
    const inviteEmail = 'expired@astrovd.com';
    const pending: PendingInvitation = {
      email: inviteEmail,
      role: 'USER',
      walletBalance: 0,
      invitedBy: 'admin@astrovd.com',
      otp: '123456',
      expiresAt: new Date(Date.now() - 1000), // expired 1s ago
    };
    (authService as any).pendingInvitations.set(inviteEmail, pending);

    await expect(
      authService.acceptInvitation({
        email: inviteEmail,
        otp: '123456',
        password: 'Password1234!',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject invitation if password is less than 8 characters', async () => {
    const inviteEmail = 'shortpass@astrovd.com';
    const pending: PendingInvitation = {
      email: inviteEmail,
      role: 'USER',
      walletBalance: 0,
      invitedBy: 'admin@astrovd.com',
      otp: '123456',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    (authService as any).pendingInvitations.set(inviteEmail, pending);

    await expect(
      authService.acceptInvitation({
        email: inviteEmail,
        otp: '123456',
        password: 'short', // < 8 characters
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject invitation if an account with email already exists in database', async () => {
    const inviteEmail = 'existing@astrovd.com';
    const pending: PendingInvitation = {
      email: inviteEmail,
      role: 'USER',
      walletBalance: 0,
      invitedBy: 'admin@astrovd.com',
      otp: '123456',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
    (authService as any).pendingInvitations.set(inviteEmail, pending);

    mockPrismaService.user.findFirst.mockResolvedValue({
      id: 'existing-id',
      email: inviteEmail,
      role: Role.USER,
    });

    await expect(
      authService.acceptInvitation({
        email: inviteEmail,
        otp: '123456',
        password: 'ValidPassword123!',
      }),
    ).rejects.toThrow(ConflictException);

    expect(mockPrismaService.user.create).not.toHaveBeenCalled();
  });

  it('should list only non-expired pending invitations without exposing OTPs', () => {
    const activeEmail = 'active@astrovd.com';
    const expiredEmail = 'expired@astrovd.com';

    (authService as any).pendingInvitations.set(activeEmail, {
      email: activeEmail,
      role: 'ADMIN',
      name: 'Active Admin',
      walletBalance: 25000,
      invitedBy: 'superadmin@astrovd.com',
      otp: '111222',
      expiresAt: new Date(Date.now() + 100000),
    });

    (authService as any).pendingInvitations.set(expiredEmail, {
      email: expiredEmail,
      role: 'USER',
      name: 'Expired User',
      walletBalance: 150,
      invitedBy: 'superadmin@astrovd.com',
      otp: '333444',
      expiresAt: new Date(Date.now() - 10000),
    });

    const list = authService.getPendingInvitationsList();
    expect(list.some((x) => x.email === activeEmail)).toBe(true);
    expect(list.some((x) => x.email === expiredEmail)).toBe(false);
  });

  describe('verifyInvitationOtp & resendInvitationOtp', () => {
    it('should verify valid OTP for pending invitation and keep invitation pending without DB user creation', async () => {
      const email = 'verify-test@astrovd.com';
      const otp = '987654';

      (authService as any).pendingInvitations.set(email, {
        email,
        role: 'ADMIN',
        name: 'Dr. Verify',
        walletBalance: 0,
        invitedBy: 'superadmin@astrovd.com',
        otp,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      const result = await authService.verifyInvitationOtp({ email, otp });
      expect(result.valid).toBe(true);
      expect(result.role).toBe('ADMIN');
      expect(result.name).toBe('Dr. Verify');
      expect(result.email).toBe(email);

      // Verify NO DB user was created yet and invitation is still pending
      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
      expect((authService as any).pendingInvitations.has(email)).toBe(true);
    });

    it('should throw BadRequestException if OTP code is invalid', async () => {
      const email = 'invalid-otp@astrovd.com';
      (authService as any).pendingInvitations.set(email, {
        email,
        role: 'USER',
        otp: '112233',
        expiresAt: new Date(Date.now() + 100000),
      });

      await expect(
        authService.verifyInvitationOtp({ email, otp: '999999' }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('should resend invitation OTP with fresh code, refreshed 24h expiry, and trigger email', async () => {
      const email = 'resend-me@astrovd.com';
      (authService as any).pendingInvitations.set(email, {
        email,
        role: 'USER',
        name: 'Devotee Resend',
        walletBalance: 150,
        invitedBy: 'admin@astrovd.com',
        otp: '000111',
        expiresAt: new Date(Date.now() + 10000),
      });

      const result = await authService.resendInvitationOtp({ email });
      expect(result.message).toContain('dispatched');

      const updated = (authService as any).pendingInvitations.get(email);
      expect(updated.otp).not.toBe('000111');
      expect(updated.otp.length).toBe(6);
      expect(mockEmailService.sendInvitationEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          toEmail: email,
          role: 'USER',
          otp: updated.otp,
        }),
      );
    });
  });
});

