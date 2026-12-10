import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service.js';

describe('UsersService: User Profile with Phone & Verification Flags (Stage 5)', () => {
  let usersService: UsersService;
  let mockPrismaService: any;
  let mockAuditService: any;

  beforeEach(() => {
    mockPrismaService = {
      user: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      walletTransaction: {
        findMany: vi.fn(),
        count: vi.fn(),
      },
    };

    mockAuditService = {
      recordLog: vi.fn().mockResolvedValue(true),
    };

    usersService = new UsersService(mockPrismaService, mockAuditService);
  });

  it('TEST-01: getMe includes phone, emailVerified, and phoneVerified in select projection', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'user-phone-only',
      name: 'Rohan Sharma',
      email: null,
      phone: '+919876543210',
      emailVerified: false,
      phoneVerified: true,
      role: 'USER',
      status: 'ACTIVE',
      walletBalance: 150.0,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const profile = await usersService.getMe('user-phone-only');

    expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-phone-only' },
      select: expect.objectContaining({
        phone: true,
        emailVerified: true,
        phoneVerified: true,
      }),
    });

    expect(profile.phone).toBe('+919876543210');
    expect(profile.phoneVerified).toBe(true);
    expect(profile.email).toBeNull();
    expect((profile as any).passwordHash).toBeUndefined();
  });

  it('TEST-02: updateMe preserves phone and returns updated profile with phone and verification flags', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'user-1',
      name: 'Old Name',
      email: 'user@example.com',
      phone: '+919876543210',
    });

    mockPrismaService.user.update.mockResolvedValue({
      id: 'user-1',
      name: 'New Name',
      email: 'user@example.com',
      phone: '+919876543210',
      emailVerified: true,
      phoneVerified: true,
      role: 'USER',
      status: 'ACTIVE',
      dateOfBirth: '1995-10-10',
      timeOfBirth: null,
      placeOfBirth: null,
      zodiacSign: 'Libra',
      walletBalance: 150.0,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await usersService.updateMe('user-1', {
      name: 'New Name',
      dateOfBirth: '1995-10-10',
    });

    expect(mockPrismaService.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          phone: true,
          emailVerified: true,
          phoneVerified: true,
        }),
      }),
    );

    expect(res.user.name).toBe('New Name');
    expect(res.user.phone).toBe('+919876543210');
    expect(res.user.emailVerified).toBe(true);
    expect(res.user.phoneVerified).toBe(true);
  });

  it('TEST-03: updateMe sets and preserves dateOfBirth, timeOfBirth, placeOfBirth, gender, gotra, and isProfileComplete: true', async () => {
    mockPrismaService.user.update.mockResolvedValue({
      id: 'usr-paritosh-1',
      name: 'paritosh ji',
      email: 'paritoshsahu7089@gmail.com',
      phone: '+917089390239',
      emailVerified: true,
      phoneVerified: true,
      role: 'USER',
      status: 'ACTIVE',
      dateOfBirth: '1998-05-10',
      timeOfBirth: '10:30 AM',
      placeOfBirth: 'New Delhi, India',
      zodiacSign: 'Scorpio',
      gender: 'Male',
      gotra: 'Kashyap',
      isProfileComplete: true,
      walletBalance: 150.0,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await usersService.updateMe('usr-paritosh-1', {
      name: 'paritosh ji',
      dateOfBirth: '1998-05-10',
      timeOfBirth: '10:30 AM',
      placeOfBirth: 'New Delhi, India',
      zodiacSign: 'Scorpio',
      gender: 'Male',
      gotra: 'Kashyap',
    });

    expect(res.user.isProfileComplete).toBe(true);
    expect(res.user.dateOfBirth).toBe('1998-05-10');
    expect(res.user.timeOfBirth).toBe('10:30 AM');
    expect(res.user.placeOfBirth).toBe('New Delhi, India');
    expect(res.user.gender).toBe('Male');
    expect(res.user.gotra).toBe('Kashyap');
  });

  it('TEST-04: getMe marks isProfileComplete: true when birth data is populated', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'usr-paritosh-1',
      name: 'paritosh ji',
      email: 'paritoshsahu7089@gmail.com',
      phone: '+917089390239',
      emailVerified: true,
      phoneVerified: true,
      role: 'USER',
      status: 'ACTIVE',
      dateOfBirth: '1998-05-10',
      timeOfBirth: '10:30 AM',
      placeOfBirth: 'New Delhi, India',
      zodiacSign: 'Scorpio',
      gender: 'Male',
      gotra: 'Kashyap',
      isProfileComplete: true,
      walletBalance: 150.0,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const profile = await usersService.getMe('usr-paritosh-1');
    expect(profile.isProfileComplete).toBe(true);
    expect(profile.dateOfBirth).toBe('1998-05-10');
    expect(profile.timeOfBirth).toBe('10:30 AM');
    expect(profile.placeOfBirth).toBe('New Delhi, India');
  });
});
