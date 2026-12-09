import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { BootstrapSuperadminDto } from './dto/bootstrap-superadmin.dto.js';
import { AcceptInvitationDto } from './dto/accept-invitation.dto.js';
import crypto from 'crypto';
import { EmailService } from '../email/email.service.js';
import { Role, AccountStatus } from './roles.enum.js';
import {
  ForgotPasswordEmailDto,
  ResetPasswordEmailDto,
  ForgotPasswordMobileDto,
  ResetPasswordMobileDto,
  VerifyResetMobileOtpDto,
} from './dto/password-recovery.dto.js';

export { RegisterDto, LoginDto };

export interface PendingRegistration {
  name: string;
  email: string;
  phone?: string | null;
  passwordHash: string;
  dateOfBirth?: string | null;
  timeOfBirth?: string | null;
  placeOfBirth?: string | null;
  zodiacSign?: string;
  walletBalance?: number;
  channel?: string;
  createdAt: string;
}

export interface PendingInvitation {
  email: string;
  role: 'USER' | 'ADMIN';
  name?: string;
  password?: string;
  walletBalance: number;
  invitedBy: string;
  otp: string;
  expiresAt: Date;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: string;
  status: string;
  dateOfBirth?: string;
  timeOfBirth?: string;
  placeOfBirth?: string;
  zodiacSign?: string;
  gender?: string;
  gotra?: string;
  isProfileComplete?: boolean;
  walletBalance: number;
  savedKundlis: any[];
  savedReadings: any[];
  createdAt: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private users: Map<string, UserRecord> = new Map();
  private resetTokens: Map<
    string,
    { userId: string; email?: string; expiresAt: Date }
  > = new Map();
  private mobileOtps: Map<string, { otp: string; expiresAt: Date }> = new Map();
  private emailOtps: Map<
    string,
    {
      otp: string;
      expiresAt: Date;
      userRecord?: UserRecord;
      pendingRegistration?: PendingRegistration;
    }
  > = new Map();
  private readonly usersFilePath = path.resolve(process.cwd(), 'data', 'users.json');
  private readonly pendingRegistrationsFilePath = path.resolve(
    process.cwd(),
    'data',
    'pending-registrations.json',
  );
  private pendingInvitations: Map<string, PendingInvitation> = new Map();
  private readonly pendingInvitationsFilePath = path.resolve(
    process.cwd(),
    'data',
    'pending-invitations.json',
  );

  private initPendingInvitations() {
    try {
      if (fs.existsSync(this.pendingInvitationsFilePath)) {
        const raw = fs.readFileSync(this.pendingInvitationsFilePath, 'utf-8');
        const list: any[] = JSON.parse(raw);
        const now = new Date();
        for (const item of list) {
          if (item && item.email) {
            const exp = new Date(item.expiresAt);
            if (exp >= now) {
              this.pendingInvitations.set(item.email.toLowerCase(), {
                email: item.email.toLowerCase(),
                role: item.role,
                name: item.name,
                password: item.password,
                walletBalance: item.walletBalance ?? (item.role === 'ADMIN' ? 25000 : 150),
                invitedBy: item.invitedBy || 'System',
                otp: item.otp,
                expiresAt: exp,
              });
            }
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`Failed reading pending-invitations.json fallback: ${err.message}`);
    }
  }

  public savePendingInvitations() {
    try {
      const dir = path.dirname(this.pendingInvitationsFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const list: any[] = [];
      const now = new Date();
      for (const [key, val] of this.pendingInvitations.entries()) {
        if (val.expiresAt >= now) {
          list.push({
            email: key,
            role: val.role,
            name: val.name,
            password: val.password,
            walletBalance: val.walletBalance,
            invitedBy: val.invitedBy,
            otp: val.otp,
            expiresAt: val.expiresAt.toISOString(),
          });
        }
      }
      fs.writeFileSync(
        this.pendingInvitationsFilePath,
        JSON.stringify(list, null, 2),
        'utf-8',
      );
    } catch (err: any) {
      this.logger.warn(`Failed saving pending-invitations.json fallback: ${err.message}`);
    }
  }

  public createPendingInvitation(invitation: PendingInvitation) {
    this.pendingInvitations.set(invitation.email.toLowerCase(), invitation);
    this.savePendingInvitations();
  }

  public getPendingInvitation(email: string): PendingInvitation | undefined {
    return this.pendingInvitations.get(email.toLowerCase());
  }

  public getPendingInvitationsList(): PendingInvitation[] {
    const list: PendingInvitation[] = [];
    const now = new Date();
    for (const [, val] of this.pendingInvitations.entries()) {
      if (new Date(val.expiresAt) >= now) {
        list.push(val);
      }
    }
    return list;
  }

  public deletePendingInvitation(email: string) {
    this.pendingInvitations.delete(email.toLowerCase());
    this.savePendingInvitations();
  }

  private initPendingRegistrations() {
    try {
      if (fs.existsSync(this.pendingRegistrationsFilePath)) {
        const raw = fs.readFileSync(this.pendingRegistrationsFilePath, 'utf-8');
        const list: any[] = JSON.parse(raw);
        const now = new Date();
        for (const item of list) {
          if (item && item.email) {
            const exp = new Date(item.expiresAt);
            if (exp >= now) {
              this.emailOtps.set(item.email.toLowerCase(), {
                otp: item.otp,
                expiresAt: exp,
                pendingRegistration: item.pendingRegistration,
              });
            }
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`Failed reading pending-registrations.json fallback: ${err.message}`);
    }
  }

  public savePendingRegistrations() {
    try {
      const dir = path.dirname(this.pendingRegistrationsFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const list: any[] = [];
      const now = new Date();
      for (const [key, val] of this.emailOtps.entries()) {
        if (val.pendingRegistration && val.expiresAt >= now) {
          list.push({
            email: key,
            otp: val.otp,
            expiresAt: val.expiresAt.toISOString(),
            pendingRegistration: val.pendingRegistration,
          });
        }
      }
      fs.writeFileSync(
        this.pendingRegistrationsFilePath,
        JSON.stringify(list, null, 2),
        'utf-8',
      );
    } catch (err: any) {
      this.logger.warn(`Failed saving pending-registrations.json fallback: ${err.message}`);
    }
  }

  private initFallbackUsers() {
    try {
      if (fs.existsSync(this.usersFilePath)) {
        const raw = fs.readFileSync(this.usersFilePath, 'utf-8');
        const list: any[] = JSON.parse(raw);
        for (const item of list) {
          if (item && (item.email || item.phone)) {
            const key = (item.email || item.phone).toLowerCase();
            if (!this.users.has(key)) {
              this.users.set(key, {
                id: item.id || `usr-${Date.now()}`,
                name: item.name || 'User',
                email: item.email || null,
                phone: item.phone || null,
                passwordHash: item.passwordHash || bcrypt.hashSync(item.password || 'password123', 10),
                role: item.role || 'USER',
                status: item.status || 'ACTIVE',
                dateOfBirth: item.dateOfBirth,
                timeOfBirth: item.timeOfBirth,
                placeOfBirth: item.placeOfBirth,
                zodiacSign: item.zodiacSign,
                gender: item.gender,
                gotra: item.gotra,
                isProfileComplete: item.isProfileComplete ?? Boolean(item.dateOfBirth && item.placeOfBirth && item.timeOfBirth),
                walletBalance: item.walletBalance ?? 150,
                savedKundlis: item.savedKundlis || [],
                savedReadings: item.savedReadings || [],
                createdAt: item.createdAt || new Date().toISOString(),
                emailVerified: item.emailVerified ?? false,
                phoneVerified: item.phoneVerified ?? false,
              });
            }
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`Failed reading users.json fallback: ${err.message}`);
    }
  }

  public saveFallbackUsers() {
    try {
      const dir = path.dirname(this.usersFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const list = Array.from(this.users.values());
      fs.writeFileSync(this.usersFilePath, JSON.stringify(list, null, 2), 'utf-8');
    } catch (err: any) {
      this.logger.warn(`Failed saving users.json fallback: ${err.message}`);
    }
  }

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {
    // Seed initial demo seeker account
    const demoPasswordHash = bcrypt.hashSync('cosmic123', 10);
    const commonPasswordHash = bcrypt.hashSync('password123', 10);
    const panditPasswordHash = bcrypt.hashSync('PanditVishal@2026', 10);

    this.users.set('celestial@universe.com', {
      id: 'usr-demo-1',
      name: 'Aarav Sharma',
      email: 'celestial@universe.com',
      passwordHash: demoPasswordHash,
      role: 'USER',
      status: 'ACTIVE',
      dateOfBirth: '1996-11-14',
      timeOfBirth: '07:30',
      placeOfBirth: 'New Delhi, India',
      zodiacSign: 'Scorpio',
      walletBalance: 250,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date().toISOString(),
    });

    // Seed Superadmin account
    const superadminEmail = (process.env.SUPERADMIN_EMAIL || 'yash@astrovd.com').toLowerCase();
    const superadminPass = process.env.SUPERADMIN_PASSWORD || 'password123';
    this.users.set(superadminEmail, {
      id: 'usr-superadmin',
      name: process.env.SUPERADMIN_NAME || 'Yash Patidar',
      email: superadminEmail,
      phone: '+919876543210',
      passwordHash: bcrypt.hashSync(superadminPass, 10),
      role: 'SUPERADMIN',
      status: 'ACTIVE',
      walletBalance: 99999,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date().toISOString(),
    });

    this.users.set('yashpatidar862@gmail.com', {
      id: 'usr-yash-owner',
      name: 'Yash Patidar',
      email: 'yashpatidar862@gmail.com',
      passwordHash: bcrypt.hashSync(superadminPass, 10),
      role: 'SUPERADMIN',
      status: 'ACTIVE',
      walletBalance: 99999,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date().toISOString(),
    });

    // Seed Admin account (Dr. Pandit Vishal Dubey)
    const adminEmail = (process.env.ADMIN_EMAIL || 'vishal.dubey@astrovd.com').toLowerCase();
    const adminPass = process.env.PANDIT_PASSWORD || 'PanditVishal@2026';
    this.users.set(adminEmail, {
      id: 'usr-admin-vishal',
      name: process.env.ADMIN_NAME || 'Dr. Pandit Vishal Dubey',
      email: adminEmail,
      phone: '+919826012345',
      passwordHash: bcrypt.hashSync(adminPass, 10),
      role: 'ADMIN',
      status: 'ACTIVE',
      walletBalance: 50000,
      savedKundlis: [],
      savedReadings: [],
      createdAt: new Date().toISOString(),
    });

    this.initFallbackUsers();
    this.initPendingRegistrations();
    this.initPendingInvitations();
  }

  async register(dto: RegisterDto) {
    const rawEmail = dto.email?.trim().toLowerCase();
    const rawPhone = dto.phone?.trim();
    const effectiveEmail =
      rawEmail || (rawPhone ? `${rawPhone.replace(/\D/g, '')}@mobile.astrovd.com` : `user-${Date.now()}@astrovd.com`);

    let existingInDb: any = null;
    try {
      existingInDb = await this.prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: effectiveEmail, mode: 'insensitive' } },
            ...(rawPhone ? [{ phone: rawPhone }] : []),
          ],
        },
      });
    } catch (err) {
      this.logger.warn(`Database check during registration: ${err}`);
    }

    let existingInFallback: any = null;
    if (rawEmail && this.users.has(rawEmail)) {
      existingInFallback = this.users.get(rawEmail);
    } else if (rawPhone) {
      for (const u of this.users.values()) {
        if (u.phone && u.phone === rawPhone) {
          existingInFallback = u;
          break;
        }
      }
    }

    const existingUser = existingInDb || existingInFallback;

    // Normal duplicate protection for accounts that still exist
    if (existingUser) {
      if (rawPhone && existingUser.phone === rawPhone) {
        throw new ConflictException(
          'An account with this phone number already exists. Please sign in instead.',
        );
      }
      throw new ConflictException(
        'An account with this email/phone already exists. Please sign in instead.',
      );
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);
    const effectiveChannel = dto.channel || (rawPhone && !effectiveEmail ? 'PHONE' : 'EMAIL');
    let deliveryStatus = 'SENT';

    // Prior to valid OTP verification, DO NOT insert or activate user in PostgreSQL or fallback store!
    // Pending registration holds data until OTP verification succeeds.
    const pendingRegistration: PendingRegistration = {
      name: dto.name.trim(),
      email: effectiveEmail,
      phone: rawPhone || null,
      passwordHash,
      dateOfBirth: dto.dateOfBirth?.trim() || null,
      timeOfBirth: dto.timeOfBirth?.trim() || null,
      placeOfBirth: dto.placeOfBirth?.trim() || null,
      zodiacSign: dto.zodiacSign?.trim() || 'Aries',
      walletBalance: 150.0,
      channel: effectiveChannel,
      createdAt: new Date().toISOString(),
    };

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    this.emailOtps.set(effectiveEmail, {
      otp,
      expiresAt,
      pendingRegistration,
    });
    if (rawPhone) {
      this.mobileOtps.set(rawPhone, { otp, expiresAt });
    }
    this.savePendingRegistrations();

    try {
      await this.prisma.otpVerification.deleteMany({
        where: {
          identifier: { in: [effectiveEmail, ...(rawPhone ? [rawPhone] : [])] },
          type: effectiveChannel === 'PHONE' ? 'MOBILE_VERIFICATION' : 'EMAIL_VERIFICATION',
        },
      });
      await this.prisma.otpVerification.create({
        data: {
          identifier: effectiveChannel === 'PHONE' && rawPhone ? rawPhone : effectiveEmail,
          otpHash,
          type: effectiveChannel === 'PHONE' ? 'MOBILE_VERIFICATION' : 'EMAIL_VERIFICATION',
          expiresAt,
        },
      });
    } catch (err) {
      this.logger.warn(`Database otpVerification during registration: ${err}`);
    }

    this.logger.log(`[EMAIL OTP REGISTRATION] For ${effectiveEmail}: ${otp}`);

    if (effectiveEmail) {
      try {
        await this.emailService.sendVerificationOtpEmail({
          toEmail: effectiveEmail,
          userName: pendingRegistration.name,
          otp,
        });
      } catch (err: any) {
        this.logger.error(`Error sending verification OTP email to ${effectiveEmail}: ${err.message}`);
        deliveryStatus = 'FAILED';
      }
    }

    return {
      message:
        'Registration successful! Please check your email for the 6-digit verification code.',
      channel: effectiveChannel,
      email: effectiveEmail,
      phone: rawPhone,
      emailVerificationRequired: true,
      deliveryStatus,
    };
  }

  async login(dto: LoginDto) {
    const rawTarget = (dto.identifier || dto.email || '').trim();
    if (!rawTarget) {
      throw new UnauthorizedException('Please enter your email or mobile number.');
    }
    const lower = rawTarget.toLowerCase();

    // 1. Check PostgreSQL via Prisma for real user and admin accounts
    let dbUser: any = null;
    try {
      dbUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: rawTarget, mode: 'insensitive' } },
            { phone: rawTarget },
          ],
        },
      });
    } catch (err) {
      this.logger.warn(`Database query failed in login: ${err}`);
    }

    let user: any = null;
    if (dbUser) {
      user = {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email || rawTarget,
        phone: dbUser.phone || undefined,
        passwordHash: dbUser.passwordHash,
        role: dbUser.role,
        status: dbUser.status,
        emailVerified: dbUser.emailVerified ?? false,
        phoneVerified: dbUser.phoneVerified ?? false,
        dateOfBirth: dbUser.dateOfBirth || null,
        timeOfBirth: dbUser.timeOfBirth || null,
        placeOfBirth: dbUser.placeOfBirth || null,
        zodiacSign: dbUser.zodiacSign || 'Aries',
        gender: dbUser.gender || null,
        gotra: dbUser.gotra || null,
        isProfileComplete: Boolean(dbUser.dateOfBirth && dbUser.placeOfBirth && dbUser.timeOfBirth) || Boolean(dbUser.isProfileComplete),
        walletBalance: dbUser.walletBalance,
        savedKundlis: dbUser.savedKundlis || [],
        savedReadings: dbUser.savedReadings || [],
        createdAt: dbUser.createdAt?.toISOString?.() || new Date().toISOString(),
      };
    } else {
      // 2. Fallback to in-memory seeded users (for test fixtures & seeds)
      user = this.users.get(lower);
      if (!user) {
        for (const u of this.users.values()) {
          if (
            (u.email && u.email.toLowerCase() === lower) ||
            (u.phone && (u.phone === rawTarget || u.phone === dto.identifier?.trim()))
          ) {
            user = u;
            break;
          }
        }
      }
    }

    if (!user) {
      this.logger.warn(
        `🔒 [Auth] Login rejected: Account '${rawTarget}' does not exist in database (Account not found or permanently deleted).`,
      );
      throw new UnauthorizedException('Invalid email or password.');
    }

    // In fallback mode, verify that the user still exists in users.json on disk.
    // If the account was permanently deleted, purge from memory and reject immediately.
    if (!dbUser && user) {
      try {
        if (fs.existsSync(this.usersFilePath)) {
          const raw = fs.readFileSync(this.usersFilePath, 'utf-8');
          const diskList: any[] = JSON.parse(raw);
          const foundOnDisk = diskList.some(
            (item: any) =>
              (item.id && item.id === user.id) ||
              (item.email && item.email.toLowerCase() === lower) ||
              (item.phone && (item.phone === rawTarget || item.phone === user.phone)),
          );
          if (!foundOnDisk) {
            this.users.delete(lower);
            if (user.id) this.users.delete(user.id);
            if (user.phone) this.users.delete(user.phone);
            this.logger.warn(
              `🔒 [Auth] Login rejected: Account '${rawTarget}' has been permanently deleted.`,
            );
            throw new UnauthorizedException('Invalid email or password.');
          }
        }
      } catch (err) {
        if (err instanceof UnauthorizedException) throw err;
      }
    }

    if (user.status !== 'ACTIVE') {
      if (user.status === 'DELETED') {
        throw new UnauthorizedException(
          'This account has been deleted. Please sign up to create an account.',
        );
      }
      if (user.status === 'SUSPENDED') {
        throw new UnauthorizedException(
          'Your account has been suspended. Please contact support.',
        );
      }
      throw new UnauthorizedException('Your account is not active.');
    }

    if (user.role === 'USER' && user.email && !user.emailVerified) {
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'EMAIL_NOT_VERIFIED',
        message: 'Your email address is not verified yet. Please verify to sign in.',
        email: user.email,
      });
    }

    if (user.role === 'USER' && !user.email && user.phone && !user.phoneVerified) {
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'PHONE_NOT_VERIFIED',
        message: 'Your mobile number is not verified yet. Please verify to sign in.',
        phone: user.phone,
      });
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    // Ensure seeded or in-memory user exists in database to satisfy relational foreign keys
    if (user && this.prisma?.user) {
      try {
        const dbUserSync = await this.prisma.user.findFirst({
          where: {
            OR: [
              ...(user.email ? [{ email: { equals: user.email, mode: 'insensitive' as const } }] : []),
              { id: user.id },
            ],
          },
        });
        if (!dbUserSync) {
          const created = await this.prisma.user.create({
            data: {
              id: user.id,
              name: user.name,
              email: user.email,
              phone: user.phone || null,
              passwordHash: user.passwordHash,
              role: user.role,
              status: user.status,
              walletBalance: user.walletBalance || 0,
            },
          });
          user.id = created.id;
        } else {
          user.id = dbUserSync.id;
        }
      } catch (err: any) {
        this.logger.warn(`User sync non-fatal warning: ${err.message}`);
      }
    }

    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    });

    const { passwordHash: _, ...safeUser } = user;
    const finalSafeUser = {
      ...safeUser,
      isProfileComplete: safeUser.isProfileComplete ?? Boolean(safeUser.dateOfBirth && safeUser.placeOfBirth && safeUser.timeOfBirth),
    };
    return {
      message: 'Login successful! May celestial blessings guide your day.',
      user: finalSafeUser,
      accessToken,
    };
  }

  async getProfile(userIdOrEmail: string) {
    try {
      const dbUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { id: userIdOrEmail },
            { email: { equals: userIdOrEmail.trim(), mode: 'insensitive' } },
          ],
        },
      });

      if (dbUser) {
        const { passwordHash: _, ...safeUser } = dbUser;
        return {
          ...safeUser,
          isProfileComplete: Boolean((safeUser as any).isProfileComplete) || Boolean(safeUser.dateOfBirth && safeUser.placeOfBirth && safeUser.timeOfBirth),
        };
      }
    } catch (err) {
      this.logger.warn(`Database query failed in getProfile: ${err}`);
    }

    let user: UserRecord | undefined;
    for (const u of this.users.values()) {
      if (u.id === userIdOrEmail || u.email === userIdOrEmail.trim().toLowerCase()) {
        user = u;
        break;
      }
    }

    if (!user) {
      throw new UnauthorizedException('User profile not found.');
    }

    const { passwordHash: _, ...safeUser } = user;
    return {
      ...safeUser,
      isProfileComplete: Boolean(safeUser.isProfileComplete) || Boolean(safeUser.dateOfBirth && safeUser.placeOfBirth && safeUser.timeOfBirth),
    };
  }

  async updateProfile(
    userId: string,
    updateData: {
      name?: string;
      phone?: string;
      dateOfBirth?: string;
      timeOfBirth?: string;
      placeOfBirth?: string;
      zodiacSign?: string;
      gender?: string;
      gotra?: string;
      isProfileComplete?: boolean;
    },
  ) {
    let updated: any = null;
    try {
      updated = await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(updateData.name ? { name: updateData.name.trim() } : {}),
          ...(updateData.phone !== undefined ? { phone: updateData.phone ? updateData.phone.trim() : undefined } : {}),
          ...(updateData.dateOfBirth ? { dateOfBirth: updateData.dateOfBirth.trim() } : {}),
          ...(updateData.timeOfBirth ? { timeOfBirth: updateData.timeOfBirth.trim() } : {}),
          ...(updateData.placeOfBirth ? { placeOfBirth: updateData.placeOfBirth.trim() } : {}),
          ...(updateData.zodiacSign ? { zodiacSign: updateData.zodiacSign.trim() } : {}),
          ...(updateData.gender ? { gender: updateData.gender.trim() } : {}),
          ...(updateData.gotra ? { gotra: updateData.gotra.trim() } : {}),
          isProfileComplete: updateData.isProfileComplete ?? true,
        },
      });
    } catch (err) {
      this.logger.warn(`Database update failed in updateProfile: ${err}`);
    }

    for (const [key, u] of this.users.entries()) {
      if (u.id === userId || (u.email && u.email.toLowerCase() === userId.toLowerCase()) || (u.phone && u.phone === userId)) {
        this.users.set(key, {
          ...u,
          ...(updateData.name ? { name: updateData.name.trim() } : {}),
          ...(updateData.phone !== undefined ? { phone: updateData.phone ? updateData.phone.trim() : undefined } : {}),
          ...(updateData.dateOfBirth ? { dateOfBirth: updateData.dateOfBirth.trim() } : {}),
          ...(updateData.timeOfBirth ? { timeOfBirth: updateData.timeOfBirth.trim() } : {}),
          ...(updateData.placeOfBirth ? { placeOfBirth: updateData.placeOfBirth.trim() } : {}),
          ...(updateData.zodiacSign ? { zodiacSign: updateData.zodiacSign.trim() } : {}),
          ...(updateData.gender ? { gender: updateData.gender.trim() } : {}),
          ...(updateData.gotra ? { gotra: updateData.gotra.trim() } : {}),
          isProfileComplete: updateData.isProfileComplete ?? true,
        });
        break;
      }
    }

    // Persist immediately to fallback users.json
    this.saveFallbackUsers();

    if (updated) {
      const { passwordHash: _, ...safeUser } = updated;
      return {
        ...safeUser,
        isProfileComplete: Boolean(safeUser.isProfileComplete) || Boolean(safeUser.dateOfBirth && safeUser.placeOfBirth && safeUser.timeOfBirth),
      };
    }

    return await this.getProfile(userId);
  }

  deleteUser(userIdOrEmail: string) {
    const lower = userIdOrEmail.toLowerCase();
    for (const [key, u] of this.users.entries()) {
      if (u.id === userIdOrEmail || (u.email && u.email.toLowerCase() === lower)) {
        this.users.delete(key);
      }
    }
    this.emailOtps.delete(lower);
    for (const [otpKey, otpVal] of this.emailOtps.entries()) {
      if (
        otpVal.userRecord?.id === userIdOrEmail ||
        otpVal.pendingRegistration?.email?.toLowerCase() === lower ||
        otpVal.pendingRegistration?.phone === userIdOrEmail
      ) {
        this.emailOtps.delete(otpKey);
      }
    }
    this.mobileOtps.delete(userIdOrEmail);
    this.deletePendingInvitation(lower);
    this.saveFallbackUsers();
    this.savePendingRegistrations();
  }

  async forgotPassword(dto: ForgotPasswordEmailDto) {
    const rawEmail = dto.email?.trim().toLowerCase();
    if (!rawEmail) {
      throw new BadRequestException('Please provide a valid email address.');
    }

    // 1. Look up user in PostgreSQL
    let user: any = null;
    try {
      user = await this.prisma.user.findFirst({
        where: {
          email: { equals: rawEmail, mode: 'insensitive' },
        },
      });
    } catch (err) {
      this.logger.warn(`Database lookup in forgotPassword: ${err}`);
    }

    // Fallback to in-memory users
    if (!user) {
      user = this.users.get(rawEmail);
      if (!user) {
        for (const u of this.users.values()) {
          if (u.email && u.email.toLowerCase() === rawEmail) {
            user = u;
            break;
          }
        }
      }
    }

    if (!user) {
      this.logger.log(`Password reset requested for non-existent email: ${rawEmail}`);
      return {
        message: 'If this email is registered with AstroVD, a password reset link has been dispatched.',
      };
    }

    // Generate secure random token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store in DB
    try {
      await this.prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });

      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    } catch (err) {
      this.logger.warn(`Database token insert in forgotPassword: ${err}`);
    }

    // In-memory fallback
    this.resetTokens.set(tokenHash, {
      userId: user.id,
      email: user.email,
      expiresAt,
    });

    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
    const resetUrl = `${frontendBase}/reset-password?token=${rawToken}`;

    // Dispatch email via Gmail SMTP
    try {
      await this.emailService.sendPasswordResetEmail({
        toEmail: user.email || rawEmail,
        userName: user.name,
        resetUrl,
      });
    } catch (err: any) {
      this.logger.error(`Error sending reset email: ${err.message}`);
    }

    this.logger.log(`[PASSWORD RESET LINK] For ${user.email || rawEmail}: ${resetUrl}`);

    return {
      message: 'If this email is registered with AstroVD, a password reset link has been dispatched.',
    };
  }

  async resetPassword(dto: ResetPasswordEmailDto) {
    const rawToken = dto.token?.trim();
    if (!rawToken) {
      throw new BadRequestException('Reset token is required.');
    }
    if (!dto.newPassword || dto.newPassword.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters long.');
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const now = new Date();

    let tokenRecord: any = null;
    let userId: string | null = null;

    try {
      tokenRecord = await this.prisma.passwordResetToken.findFirst({
        where: {
          tokenHash,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        include: { user: true },
      });
      if (tokenRecord) {
        userId = tokenRecord.userId;
      }
    } catch (err) {
      this.logger.warn(`Database lookup in resetPassword: ${err}`);
    }

    // In-memory fallback check
    if (!userId) {
      const memRecord = this.resetTokens.get(tokenHash);
      if (memRecord && memRecord.expiresAt > now) {
        userId = memRecord.userId;
      }
    }

    if (!userId) {
      throw new BadRequestException(
        'Invalid or expired password reset link. Please request a new recovery link.',
      );
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(dto.newPassword, salt);

    // Update in DB
    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash: newPasswordHash,
          tokenVersion: { increment: 1 },
        },
      });

      if (tokenRecord) {
        await this.prisma.passwordResetToken.update({
          where: { id: tokenRecord.id },
          data: { consumedAt: now },
        });
      }
    } catch (err) {
      this.logger.warn(`Database update in resetPassword: ${err}`);
    }

    // Invalidate in-memory token
    this.resetTokens.delete(tokenHash);

    // Update in-memory user if present
    for (const [key, u] of this.users.entries()) {
      if (u.id === userId) {
        this.users.set(key, {
          ...u,
          passwordHash: newPasswordHash,
        });
        this.saveFallbackUsers();
        break;
      }
    }

    this.logger.log(`Password reset successfully for user ID: ${userId}`);

    return {
      message: 'Your password has been reset successfully. You can now sign in with your new password.',
    };
  }

  async forgotPasswordMobile(dto: ForgotPasswordMobileDto) {
    const rawPhone = dto.phone?.trim();
    if (!rawPhone) {
      throw new BadRequestException('Please provide a valid mobile number.');
    }

    let user: any = null;
    try {
      user = await this.prisma.user.findFirst({
        where: { phone: rawPhone },
      });
    } catch (err) {
      this.logger.warn(`Database lookup in forgotPasswordMobile: ${err}`);
    }

    if (!user) {
      for (const u of this.users.values()) {
        if (u.phone && u.phone === rawPhone) {
          user = u;
          break;
        }
      }
    }

    // 6-digit verification code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    try {
      await this.prisma.otpVerification.create({
        data: {
          identifier: rawPhone,
          otpHash,
          type: 'PASSWORD_RESET',
          expiresAt,
        },
      });
    } catch (err) {
      this.logger.warn(`Database otpVerification insert: ${err}`);
    }

    this.mobileOtps.set(rawPhone, { otp, expiresAt });
    this.logger.log(`[SMS OTP RECOVERY] Phone: ${rawPhone} | Code: ${otp}`);

    return {
      message: 'A 6-digit recovery code has been sent to your registered mobile number.',
    };
  }

  async resetPasswordMobile(dto: ResetPasswordMobileDto) {
    const rawPhone = dto.phone?.trim();
    const rawOtp = dto.otp?.trim();
    if (!rawPhone || !rawOtp) {
      throw new BadRequestException('Phone and verification code are required.');
    }
    if (!dto.newPassword || dto.newPassword.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters long.');
    }

    const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
    const now = new Date();

    let otpValid = false;
    let otpRecord: any = null;

    try {
      otpRecord = await this.prisma.otpVerification.findFirst({
        where: {
          identifier: rawPhone,
          otpHash,
          type: 'PASSWORD_RESET',
          consumedAt: null,
          expiresAt: { gt: now },
        },
      });
      if (otpRecord) {
        otpValid = true;
      }
    } catch (err) {
      this.logger.warn(`Database check in resetPasswordMobile: ${err}`);
    }

    if (!otpValid) {
      const memOtp = this.mobileOtps.get(rawPhone);
      if (memOtp && memOtp.otp === rawOtp && memOtp.expiresAt > now) {
        otpValid = true;
      }
    }

    if (!otpValid) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(dto.newPassword, salt);

    try {
      await this.prisma.user.updateMany({
        where: { phone: rawPhone },
        data: {
          passwordHash: newPasswordHash,
          tokenVersion: { increment: 1 },
        },
      });

      if (otpRecord) {
        await this.prisma.otpVerification.update({
          where: { id: otpRecord.id },
          data: { consumedAt: now },
        });
      }
    } catch (err) {
      this.logger.warn(`Database update in resetPasswordMobile: ${err}`);
    }

    this.mobileOtps.delete(rawPhone);

    for (const [key, u] of this.users.entries()) {
      if (u.phone === rawPhone) {
        this.users.set(key, { ...u, passwordHash: newPasswordHash });
        this.saveFallbackUsers();
        break;
      }
    }

    return {
      message: 'Your password has been reset successfully. Please sign in with your new password.',
    };
  }

  async verifyResetMobileOtp(dto: VerifyResetMobileOtpDto) {
    const rawPhone = dto.phone?.trim();
    const rawOtp = dto.otp?.trim();
    const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
    const now = new Date();

    let valid = false;
    try {
      const record = await this.prisma.otpVerification.findFirst({
        where: {
          identifier: rawPhone,
          otpHash,
          type: 'PASSWORD_RESET',
          consumedAt: null,
          expiresAt: { gt: now },
        },
      });
      if (record) valid = true;
    } catch (err) {
      this.logger.warn(`Database lookup in verifyResetMobileOtp: ${err}`);
    }

    if (!valid) {
      const memOtp = this.mobileOtps.get(rawPhone);
      if (memOtp && memOtp.otp === rawOtp && memOtp.expiresAt > now) {
        valid = true;
      }
    }

    if (!valid) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    return {
      message: 'Verification code verified successfully.',
      resetToken: rawOtp,
    };
  }

  async verifyEmailOtp(dto: { email: string; otp: string }) {
    const rawEmail = dto.email?.trim().toLowerCase();
    const rawOtp = dto.otp?.trim();
    if (!rawEmail || !rawOtp) {
      throw new BadRequestException('Email and verification code are required.');
    }
    const now = new Date();
    const memOtp = this.emailOtps.get(rawEmail);

    let isValid = false;
    if (memOtp && memOtp.otp === rawOtp && memOtp.expiresAt >= now) {
      isValid = true;
    }

    if (!isValid) {
      const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
      try {
        const dbOtp = await this.prisma.otpVerification.findFirst({
          where: {
            identifier: rawEmail,
            otpHash,
            type: 'EMAIL_VERIFICATION',
            consumedAt: null,
            expiresAt: { gt: now },
          },
        });
        if (dbOtp) {
          isValid = true;
        }
      } catch (err) {
        this.logger.warn(`Database lookup in verifyEmailOtp: ${err}`);
      }
    }

    // Invalid or expired OTPs must never create or activate the account!
    if (!isValid) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    // Check if user already exists in DB
    let dbUser: any = null;
    try {
      dbUser = await this.prisma.user.findFirst({
        where: { email: { equals: rawEmail, mode: 'insensitive' } },
      });
    } catch {}

    const pending = memOtp?.pendingRegistration;

    if (!dbUser && pending) {
      // Create the completely new USER account in PostgreSQL with default USER role and ACTIVE status
      try {
        dbUser = await this.prisma.user.create({
          data: {
            name: pending.name,
            email: pending.email,
            phone: pending.phone || null,
            passwordHash: pending.passwordHash,
            role: 'USER',
            status: 'ACTIVE',
            emailVerified: true,
            phoneVerified: Boolean(pending.phone),
            welcomeBonusClaimed: true,
            dateOfBirth: pending.dateOfBirth || null,
            timeOfBirth: pending.timeOfBirth || null,
            placeOfBirth: pending.placeOfBirth || null,
            zodiacSign: pending.zodiacSign || 'Aries',
            walletBalance: pending.walletBalance ?? 150.0,
            savedKundlis: [],
            savedReadings: [],
          },
        });
      } catch (err: any) {
        if (err.code === 'P2002') {
          throw new ConflictException('An account with this email already exists.');
        }
        const msg = String(err?.message || '');
        const isDbOffline =
          err?.name === 'PrismaClientInitializationError' ||
          msg.includes('Database offline') ||
          msg.includes("Can't reach database") ||
          msg.includes('ECONNREFUSED');
        if (!isDbOffline) {
          this.logger.error(`Failed creating user in database upon OTP verification: ${err.message}`);
          throw new InternalServerErrorException('Failed to create account. Please try again.');
        }
        this.logger.warn(`Database offline during verifyEmailOtp (${msg}). Creating account in JSON fallback store.`);
      }
    } else if (dbUser) {
      try {
        dbUser = await this.prisma.user.update({
          where: { id: dbUser.id },
          data: { emailVerified: true, status: 'ACTIVE' },
        });
      } catch (err: any) {
        this.logger.warn(`Database update in verifyEmailOtp: ${err.message}`);
      }
    }

    const finalUserId = dbUser?.id || `usr-${Date.now()}`;
    const finalName = dbUser?.name || pending?.name || 'Devotee';
    const finalEmail = dbUser?.email || pending?.email || rawEmail;
    const finalPhone = dbUser?.phone || pending?.phone || undefined;
    const finalPasswordHash = dbUser?.passwordHash || pending?.passwordHash || '';
    const finalRole = dbUser?.role || 'USER';
    const finalStatus = dbUser?.status || 'ACTIVE';

    const userRecord: UserRecord = {
      id: finalUserId,
      name: finalName,
      email: finalEmail,
      phone: finalPhone,
      passwordHash: finalPasswordHash,
      role: finalRole,
      status: finalStatus,
      dateOfBirth: dbUser?.dateOfBirth || pending?.dateOfBirth,
      timeOfBirth: dbUser?.timeOfBirth || pending?.timeOfBirth,
      placeOfBirth: dbUser?.placeOfBirth || pending?.placeOfBirth,
      zodiacSign: dbUser?.zodiacSign || pending?.zodiacSign || 'Aries',
      walletBalance: dbUser?.walletBalance ?? pending?.walletBalance ?? 150.0,
      savedKundlis: dbUser?.savedKundlis || [],
      savedReadings: dbUser?.savedReadings || [],
      createdAt: dbUser?.createdAt?.toISOString?.() || new Date().toISOString(),
      emailVerified: true,
      phoneVerified: Boolean(finalPhone),
    };

    // Store in fallback store
    this.users.set(rawEmail, userRecord);
    if (finalPhone) {
      this.users.set(finalPhone, userRecord);
    }
    this.saveFallbackUsers();

    // Consume OTP
    this.emailOtps.delete(rawEmail);
    this.savePendingRegistrations();

    try {
      await this.prisma.otpVerification.updateMany({
        where: { identifier: rawEmail, type: 'EMAIL_VERIFICATION', consumedAt: null },
        data: { consumedAt: now },
      });
    } catch {}

    const accessToken = this.jwtService.sign({
      sub: finalUserId,
      email: finalEmail,
      name: finalName,
      role: finalRole,
      status: finalStatus,
    });

    const { passwordHash: _, ...safeUser } = userRecord;

    return {
      message: 'Email verified successfully! Welcome to AstroVD.',
      accessToken,
      user: safeUser,
    };
  }

  async resendEmailOtp(dto: { email: string }) {
    const rawEmail = dto.email?.trim().toLowerCase();
    if (!rawEmail) {
      throw new BadRequestException('Email is required.');
    }

    const memOtp = this.emailOtps.get(rawEmail);
    const pendingUser = memOtp?.pendingRegistration;

    let existingUser: any = null;
    try {
      existingUser = await this.prisma.user.findFirst({
        where: { email: { equals: rawEmail, mode: 'insensitive' } },
      });
    } catch {}

    if (existingUser && existingUser.emailVerified) {
      throw new BadRequestException('This account is already verified. Please sign in.');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    this.emailOtps.set(rawEmail, {
      otp,
      expiresAt,
      pendingRegistration: pendingUser,
      userRecord: memOtp?.userRecord,
    });
    this.savePendingRegistrations();

    try {
      await this.prisma.otpVerification.deleteMany({
        where: { identifier: rawEmail, type: 'EMAIL_VERIFICATION' },
      });
      await this.prisma.otpVerification.create({
        data: {
          identifier: rawEmail,
          otpHash,
          type: 'EMAIL_VERIFICATION',
          expiresAt,
        },
      });
    } catch {}

    this.logger.log(`[RESEND EMAIL OTP] For ${rawEmail}: ${otp}`);

    let deliveryStatus = 'SENT';
    try {
      await this.emailService.sendVerificationOtpEmail({
        toEmail: rawEmail,
        userName: pendingUser?.name || existingUser?.name || 'Devotee',
        otp,
      });
    } catch (err: any) {
      this.logger.error(`Error resending email OTP: ${err.message}`);
      deliveryStatus = 'FAILED';
    }

    return {
      message: 'A new verification code has been dispatched to your email!',
      deliveryStatus,
    };
  }

  async verifyMobileOtp(dto: { phone: string; otp: string }) {
    const rawPhone = dto.phone?.trim();
    const rawOtp = dto.otp?.trim();
    if (!rawPhone || !rawOtp) {
      throw new BadRequestException('Phone and verification code are required.');
    }
    const now = new Date();
    let isValid = false;

    const memOtp = this.mobileOtps.get(rawPhone);
    if (memOtp && memOtp.otp === rawOtp && memOtp.expiresAt >= now) {
      isValid = true;
    }

    if (!isValid) {
      const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
      try {
        const dbOtp = await this.prisma.otpVerification.findFirst({
          where: {
            identifier: rawPhone,
            otpHash,
            type: 'MOBILE_VERIFICATION',
            consumedAt: null,
            expiresAt: { gt: now },
          },
        });
        if (dbOtp) isValid = true;
      } catch (err) {
        this.logger.warn(`Database lookup in verifyMobileOtp: ${err}`);
      }
    }

    if (!isValid) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    let pending: PendingRegistration | undefined;
    for (const val of this.emailOtps.values()) {
      if (val.pendingRegistration?.phone === rawPhone) {
        pending = val.pendingRegistration;
        break;
      }
    }

    let dbUser: any = null;
    try {
      dbUser = await this.prisma.user.findFirst({
        where: { phone: rawPhone },
      });
    } catch {}

    if (!dbUser && pending) {
      try {
        dbUser = await this.prisma.user.create({
          data: {
            name: pending.name,
            email: pending.email,
            phone: rawPhone,
            passwordHash: pending.passwordHash,
            role: 'USER',
            status: 'ACTIVE',
            emailVerified: Boolean(pending.email && !pending.email.endsWith('@mobile.astrovd.com')),
            phoneVerified: true,
            welcomeBonusClaimed: true,
            dateOfBirth: pending.dateOfBirth || null,
            timeOfBirth: pending.timeOfBirth || null,
            placeOfBirth: pending.placeOfBirth || null,
            zodiacSign: pending.zodiacSign || 'Aries',
            walletBalance: pending.walletBalance ?? 150.0,
            savedKundlis: [],
            savedReadings: [],
          },
        });
      } catch (err: any) {
        if (err.code === 'P2002') {
          throw new ConflictException('An account with this phone number already exists.');
        }
        const msg = String(err?.message || '');
        const isDbOffline =
          err?.name === 'PrismaClientInitializationError' ||
          msg.includes('Database offline') ||
          msg.includes("Can't reach database") ||
          msg.includes('ECONNREFUSED');
        if (!isDbOffline) {
          this.logger.error(`Failed creating mobile user in database upon OTP verification: ${err.message}`);
          throw new InternalServerErrorException('Failed to create account. Please try again.');
        }
        this.logger.warn(`Database offline during verifyMobileOtp (${msg}). Creating account in JSON fallback store.`);
      }
    } else if (dbUser) {
      try {
        dbUser = await this.prisma.user.update({
          where: { id: dbUser.id },
          data: { phoneVerified: true, status: 'ACTIVE' },
        });
      } catch (err: any) {
        this.logger.warn(`Database update in verifyMobileOtp: ${err.message}`);
      }
    }

    const finalUserId = dbUser?.id || `usr-${Date.now()}`;
    const finalName = dbUser?.name || pending?.name || 'Devotee';
    const finalEmail = dbUser?.email || pending?.email || `${rawPhone.replace(/\D/g, '')}@mobile.astrovd.com`;
    const finalPasswordHash = dbUser?.passwordHash || pending?.passwordHash || '';
    const finalRole = dbUser?.role || 'USER';
    const finalStatus = dbUser?.status || 'ACTIVE';

    const userRecord: UserRecord = {
      id: finalUserId,
      name: finalName,
      email: finalEmail,
      phone: rawPhone,
      passwordHash: finalPasswordHash,
      role: finalRole,
      status: finalStatus,
      dateOfBirth: dbUser?.dateOfBirth || pending?.dateOfBirth,
      timeOfBirth: dbUser?.timeOfBirth || pending?.timeOfBirth,
      placeOfBirth: dbUser?.placeOfBirth || pending?.placeOfBirth,
      zodiacSign: dbUser?.zodiacSign || pending?.zodiacSign || 'Aries',
      walletBalance: dbUser?.walletBalance ?? pending?.walletBalance ?? 150.0,
      savedKundlis: dbUser?.savedKundlis || [],
      savedReadings: dbUser?.savedReadings || [],
      createdAt: dbUser?.createdAt?.toISOString?.() || new Date().toISOString(),
      emailVerified: dbUser?.emailVerified ?? false,
      phoneVerified: true,
    };

    this.users.set(rawPhone, userRecord);
    if (finalEmail) this.users.set(finalEmail, userRecord);
    this.saveFallbackUsers();

    this.mobileOtps.delete(rawPhone);
    if (pending?.email) {
      this.emailOtps.delete(pending.email.toLowerCase());
      this.savePendingRegistrations();
    }

    try {
      await this.prisma.otpVerification.updateMany({
        where: { identifier: rawPhone, type: 'MOBILE_VERIFICATION', consumedAt: null },
        data: { consumedAt: now },
      });
    } catch {}

    const accessToken = this.jwtService.sign({
      sub: finalUserId,
      email: finalEmail,
      name: finalName,
      role: finalRole,
      status: finalStatus,
    });

    const { passwordHash: _, ...safeUser } = userRecord;

    return {
      message: 'Mobile number verified successfully! Welcome to AstroVD.',
      accessToken,
      user: safeUser,
    };
  }

  async resendMobileOtp(dto: { phone: string }) {
    const rawPhone = dto.phone?.trim();
    if (!rawPhone) {
      throw new BadRequestException('Phone number is required.');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    this.mobileOtps.set(rawPhone, { otp, expiresAt });

    try {
      await this.prisma.otpVerification.deleteMany({
        where: { identifier: rawPhone, type: 'MOBILE_VERIFICATION' },
      });
      await this.prisma.otpVerification.create({
        data: {
          identifier: rawPhone,
          otpHash,
          type: 'MOBILE_VERIFICATION',
          expiresAt,
        },
      });
    } catch {}

    this.logger.log(`[RESEND SMS OTP] For ${rawPhone}: ${otp}`);

    return {
      message: 'A new verification code has been dispatched to your mobile number!',
      deliveryStatus: 'SENT',
    };
  }

  async verifyOtp(dto: { email?: string; phone?: string; code?: string; otp?: string; channel?: string }) {
    const code = (dto.code || dto.otp || '').trim();
    if (dto.channel === 'PHONE' || (!dto.email && dto.phone)) {
      return await this.verifyMobileOtp({ phone: dto.phone!, otp: code });
    }
    return await this.verifyEmailOtp({ email: dto.email || '', otp: code });
  }

  async resendCode(dto: { email?: string; phone?: string; channel?: string }) {
    if (dto.channel === 'PHONE' || (!dto.email && dto.phone)) {
      return await this.resendMobileOtp({ phone: dto.phone! });
    }
    return await this.resendEmailOtp({ email: dto.email || '' });
  }

  /**
   * Create a SUPERADMIN account in PostgreSQL database.
   * Refuses to run if email or phone is already taken by another user.
   */
  async bootstrapSuperadmin(dto: BootstrapSuperadminDto) {
    const rawEmail = dto.email.trim().toLowerCase();

    // 1. Reject email if already used by another account
    let existingUser: any = null;
    try {
      existingUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: rawEmail, mode: 'insensitive' } },
            ...(dto.phone ? [{ phone: dto.phone.trim() }] : []),
          ],
        },
      });
    } catch {}

    if (existingUser || this.users.has(rawEmail)) {
      throw new ConflictException(
        `An account with email '${rawEmail}' already exists. Cannot promote or duplicate an existing account.`,
      );
    }

    // 3. Hash password using bcryptjs
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    // 4. Create first SUPERADMIN account in PostgreSQL
    let createdSuperadmin: any = null;
    try {
      createdSuperadmin = await this.prisma.user.create({
        data: {
          name: dto.name?.trim() || 'Super Admin',
          email: rawEmail,
          phone: dto.phone?.trim() || null,
          passwordHash,
          role: Role.SUPERADMIN,
          status: AccountStatus.ACTIVE,
          emailVerified: true,
          phoneVerified: Boolean(dto.phone),
          walletBalance: 99999.0,
          savedKundlis: [],
          savedReadings: [],
        },
      });
    } catch (err: any) {
      this.logger.error(`Database error creating bootstrap Superadmin: ${err.message}`);
      throw new InternalServerErrorException(
        'Failed to bootstrap Superadmin in database. Please check database connection.',
      );
    }

    const safeRecord: UserRecord = {
      id: createdSuperadmin.id,
      name: createdSuperadmin.name,
      email: rawEmail,
      phone: createdSuperadmin.phone || undefined,
      passwordHash,
      role: Role.SUPERADMIN,
      status: AccountStatus.ACTIVE,
      walletBalance: 99999.0,
      savedKundlis: [],
      savedReadings: [],
      createdAt: createdSuperadmin.createdAt?.toISOString?.() || new Date().toISOString(),
      emailVerified: true,
      phoneVerified: Boolean(dto.phone),
    };

    this.users.set(rawEmail, safeRecord);
    this.saveFallbackUsers();

    // 5. Record immutable audit log
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'SUPERADMIN_BOOTSTRAPPED',
          targetId: createdSuperadmin.id,
          targetEmail: rawEmail,
          details: {
            role: Role.SUPERADMIN,
            email: rawEmail,
            bootstrappedAt: new Date().toISOString(),
          },
        },
      });
    } catch {}

    this.logger.log(`🛡️ First Superadmin bootstrapped in database: ${rawEmail}`);

    const { passwordHash: _, ...safeUser } = safeRecord;
    return {
      message: 'First Superadmin account bootstrapped successfully into the database. You can now log in.',
      user: safeUser,
    };
  }

  /**
   * Verifies the 6-digit invitation OTP code before setting the password.
   * Keeps the invitation PENDING; does not create an active account in DB yet.
   */
  async verifyInvitationOtp(dto: { email: string; otp: string }) {
    const rawEmail = dto.email?.trim().toLowerCase();
    const rawOtp = dto.otp?.trim();

    if (!rawEmail || !rawOtp) {
      throw new BadRequestException('Email address and 6-digit verification code are required.');
    }

    const pending = this.getPendingInvitation(rawEmail);
    const now = new Date();

    let isValid = false;
    if (pending && pending.otp === rawOtp && new Date(pending.expiresAt) >= now) {
      isValid = true;
    }

    if (!isValid) {
      const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
      try {
        const dbOtp = await this.prisma.otpVerification.findFirst({
          where: {
            identifier: rawEmail,
            otpHash,
            type: 'EMAIL_VERIFICATION',
            consumedAt: null,
            expiresAt: { gt: now },
          },
        });
        if (dbOtp && pending) {
          isValid = true;
        }
      } catch {}
    }

    if (!isValid || !pending) {
      throw new BadRequestException('Invalid or expired invitation verification code.');
    }

    return {
      valid: true,
      message: 'Invitation verification code confirmed. Please set your password to activate your account.',
      email: rawEmail,
      role: pending.role,
      name: pending.name,
    };
  }

  /**
   * Public resend endpoint for an invitee on the /accept-invitation page.
   * Dispatches a fresh 6-digit OTP code with 24h validity.
   */
  async resendInvitationOtp(dto: { email: string }) {
    const rawEmail = dto.email?.trim().toLowerCase();
    if (!rawEmail) {
      throw new BadRequestException('Email address is required.');
    }

    const pending = this.getPendingInvitation(rawEmail);
    if (!pending) {
      throw new NotFoundException(`No pending invitation found for email '${rawEmail}'.`);
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 60 * 1000); // 1 minute (same as signup OTP)
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    this.createPendingInvitation({
      ...pending,
      otp,
      expiresAt,
    });

    try {
      await this.prisma.otpVerification.deleteMany({
        where: { identifier: rawEmail, type: 'EMAIL_VERIFICATION' },
      });
      await this.prisma.otpVerification.create({
        data: {
          identifier: rawEmail,
          otpHash,
          type: 'EMAIL_VERIFICATION',
          expiresAt,
        },
      });
    } catch {}

    if (this.emailService) {
      try {
        await this.emailService.sendInvitationEmail({
          toEmail: rawEmail,
          role: pending.role,
          otp,
          inviterName: pending.invitedBy || 'AstroVD Administrator',
        });
      } catch (err: any) {
        this.logger.error(`Error resending invitation email to ${rawEmail}: ${err.message}`);
      }
    }

    return {
      message: `A fresh 6-digit verification code has been dispatched to ${rawEmail}.`,
    };
  }

  /**
   * Accepts an invitation, validates the 6-digit OTP, allows invitee to set their own password,
   * and creates/activates their account with the bound role (ADMIN or USER).
   * Enforces that the role is strictly bound on the backend and cannot be tampered with.
   */
  async acceptInvitation(dto: AcceptInvitationDto) {
    const rawEmail = dto.email.trim().toLowerCase();
    const rawOtp = dto.otp.trim();

    if (!rawEmail || !rawOtp) {
      throw new BadRequestException('Email and verification code are required.');
    }

    const pending = this.getPendingInvitation(rawEmail);
    const now = new Date();

    if (dto.password && dto.password.length > 0 && dto.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long.');
    }

    let isValid = false;
    if (pending && pending.otp === rawOtp && new Date(pending.expiresAt) >= now) {
      isValid = true;
    }

    // Check DB OtpVerification as fallback
    if (!isValid) {
      const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
      try {
        const dbOtp = await this.prisma.otpVerification.findFirst({
          where: {
            identifier: rawEmail,
            otpHash,
            type: 'EMAIL_VERIFICATION',
            consumedAt: null,
            expiresAt: { gt: now },
          },
        });
        if (dbOtp && pending) {
          isValid = true;
        }
      } catch {}
    }

    if (!isValid || !pending) {
      throw new BadRequestException('Invalid or expired invitation verification code.');
    }

    // Check duplicate
    let existingInDb: any = null;
    try {
      existingInDb = await this.prisma.user.findFirst({
        where: { email: { equals: rawEmail, mode: 'insensitive' } },
      });
    } catch {}

    if (existingInDb) {
      throw new ConflictException(`An account with email '${rawEmail}' already exists.`);
    }

    // Role is strictly bound to the invitation on the backend!
    const boundRole: Role = pending.role === 'ADMIN' ? Role.ADMIN : Role.USER;

    const salt = await bcrypt.genSalt(10);
    const finalPassword =
      (dto.password && dto.password.trim().length >= 8)
        ? dto.password.trim()
        : (pending.password && pending.password.trim().length >= 8)
        ? pending.password.trim()
        : 'Password@2026';
    const passwordHash = await bcrypt.hash(finalPassword, salt);

    let dbUser: any = null;
    try {
      dbUser = await this.prisma.user.create({
        data: {
          name: dto.name?.trim() || pending.name || (boundRole === Role.ADMIN ? 'Administrator' : 'Devotee'),
          email: rawEmail,
          passwordHash,
          role: boundRole,
          status: AccountStatus.ACTIVE,
          emailVerified: true,
          walletBalance: pending.walletBalance,
          savedKundlis: [],
          savedReadings: [],
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to activate invited account in database: ${err.message}`);
      throw new InternalServerErrorException('Failed to activate account in database. Please try again.');
    }

    const userRecord: UserRecord = {
      id: dbUser.id,
      name: dbUser.name,
      email: rawEmail,
      passwordHash,
      role: boundRole,
      status: AccountStatus.ACTIVE,
      walletBalance: dbUser.walletBalance,
      savedKundlis: [],
      savedReadings: [],
      createdAt: dbUser.createdAt?.toISOString?.() || new Date().toISOString(),
      emailVerified: true,
    };

    this.users.set(rawEmail, userRecord);
    this.saveFallbackUsers();

    // Consume OTP & remove invitation
    this.deletePendingInvitation(rawEmail);

    try {
      await this.prisma.otpVerification.updateMany({
        where: { identifier: rawEmail, type: 'EMAIL_VERIFICATION', consumedAt: null },
        data: { consumedAt: now },
      });
      await this.prisma.auditLog.create({
        data: {
          action: boundRole === Role.ADMIN ? 'ADMIN_INVITATION_ACCEPTED' : 'USER_INVITATION_ACCEPTED',
          targetId: dbUser.id,
          targetEmail: rawEmail,
          details: {
            role: boundRole,
            invitedBy: pending.invitedBy,
          },
        },
      });
    } catch {}

    const accessToken = this.jwtService.sign({
      sub: dbUser.id,
      email: rawEmail,
      name: dbUser.name,
      role: boundRole,
      status: AccountStatus.ACTIVE,
    });

    this.logger.log(`🎉 Invitation accepted and account activated: ${rawEmail} (${boundRole})`);

    const { passwordHash: _, ...safeUser } = userRecord;
    return {
      message: `Welcome to AstroVD! Your ${boundRole} account has been activated successfully.`,
      accessToken,
      user: safeUser,
    };
  }
}

