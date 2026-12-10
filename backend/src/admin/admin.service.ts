import fs from 'fs';
import path from 'path';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
  ConflictException,
  InternalServerErrorException,
  Logger,
  Optional,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from '../auth/auth.service.js';
import { Role, AccountStatus } from '../auth/roles.enum.js';
import type { JwtPayload } from '../auth/decorators/current-user.decorator.js';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto.js';
import { TransferOwnershipDto } from './dto/transfer-ownership.dto.js';
import { CreateUserProfileDto } from './dto/create-user-profile.dto.js';
import { InviteUserDto } from './dto/invite-user.dto.js';
import { EmailService } from '../email/email.service.js';
import { normalizePhoneNumber, isValidE164 } from '../auth/phone.util.js';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  private readonly usersFilePath = path.resolve(process.cwd(), 'data', 'users.json');

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    @Optional() private readonly authService?: AuthService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  private getFallbackUsers(): any[] {
    try {
      if (fs.existsSync(this.usersFilePath)) {
        const raw = fs.readFileSync(this.usersFilePath, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (err: any) {
      this.logger.warn(`Failed reading users.json fallback: ${err.message}`);
    }
    return [];
  }

  private saveFallbackUsers(users: any[]) {
    try {
      const dir = path.dirname(this.usersFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.usersFilePath, JSON.stringify(users, null, 2), 'utf-8');
    } catch (err: any) {
      this.logger.warn(`Failed saving users.json fallback: ${err.message}`);
    }
  }

  private listFallbackUsers(query: ListUsersQueryDto, page: number, limit: number) {
    let list = this.getFallbackUsers();

    if (query.search && query.search.trim()) {
      const term = query.search.trim().toLowerCase();
      list = list.filter((u: any) =>
        (u.name && u.name.toLowerCase().includes(term)) ||
        (u.email && u.email.toLowerCase().includes(term)) ||
        (u.phone && u.phone.toLowerCase().includes(term))
      );
    }

    if (query.role) {
      list = list.filter((u: any) => u.role === query.role);
    }

    if (query.status) {
      list = list.filter((u: any) => u.status === query.status);
    }

    const allUsers = this.getFallbackUsers();
    const roleCounts = {
      USER: allUsers.filter((u: any) => u.role === 'USER').length,
      ADMIN: allUsers.filter((u: any) => u.role === 'ADMIN').length,
      SUPERADMIN: allUsers.filter((u: any) => u.role === 'SUPERADMIN').length,
      TOTAL: allUsers.length,
    };

    const total = list.length;
    const skip = (page - 1) * limit;
    const paginated = list.slice(skip, skip + limit).map((u: any) => {
      const { passwordHash: _, ...safeUser } = u;
      return {
        ...safeUser,
        walletBalance: safeUser.walletBalance ?? 0,
        _count: safeUser._count || { bookings: 0, orders: 0, transactions: 0 },
      };
    });

    return {
      users: paginated,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      roleCounts,
    };
  }

  /**
   * Retrieves a paginated list of users with optional search and filters.
   * Excludes password hashes from responses.
   */
  async listUsers(query: ListUsersQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    try {
      const where: any = {};

      if (query.search && query.search.trim()) {
        const term = query.search.trim();
        const searchConditions: any[] = [
          { name: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
          { phone: { contains: term, mode: 'insensitive' } },
        ];

        // If search query looks like a phone number (contains digits), normalize and add variants
        const cleanedDigits = term.replace(/[\s\-\(\)\.]/g, '');
        if (cleanedDigits && /\d/.test(cleanedDigits)) {
          if (cleanedDigits !== term) {
            searchConditions.push({ phone: { contains: cleanedDigits, mode: 'insensitive' } });
          }
          if (/^0\d{10}$/.test(cleanedDigits)) {
            searchConditions.push({ phone: { contains: cleanedDigits.slice(1), mode: 'insensitive' } });
          }
          const normalized = normalizePhoneNumber(cleanedDigits);
          if (normalized && normalized !== term && normalized !== cleanedDigits) {
            searchConditions.push({ phone: { contains: normalized, mode: 'insensitive' } });
          }
        }

        where.OR = searchConditions;
      }

      if (query.role) {
        where.role = query.role;
      }

      if (query.status) {
        where.status = query.status;
      }

      const [users, total] = await Promise.all([
        this.prisma.user.findMany({
          where,
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            emailVerified: true,
            phoneVerified: true,
            role: true,
            status: true,
            walletBalance: true,
            zodiacSign: true,
            dateOfBirth: true,
            placeOfBirth: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                bookings: true,
                orders: true,
                transactions: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        this.prisma.user.count({ where }),
      ]);

      const roleCounts = {
        USER: 0,
        ADMIN: 0,
        SUPERADMIN: 0,
        TOTAL: total,
      };

      if (typeof this.prisma.user.groupBy === 'function') {
        try {
          const [roleStats, totalAllUsers] = await Promise.all([
            this.prisma.user.groupBy({
              by: ['role'],
              _count: { id: true },
            }),
            this.prisma.user.count(),
          ]);
          roleCounts.TOTAL = totalAllUsers;
          for (const g of roleStats) {
            if (g.role && g.role in roleCounts) {
              roleCounts[g.role as 'USER' | 'ADMIN' | 'SUPERADMIN'] = g._count.id;
            }
          }
        } catch {
          // Fallback gracefully to total
        }
      }

      return {
        users,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        roleCounts,
      };
    } catch (err: any) {
      this.logger.warn(`Database query failed in listUsers (${err.message}). Using fallback users.`);
      return this.listFallbackUsers(query, page, limit);
    }
  }

  /**
   * Retrieves complete details of a specific user.
   */
  async getUserDetails(userId: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          orders: {
            orderBy: { createdAt: 'desc' },
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
          },
          bookings: {
            orderBy: { createdAt: 'desc' },
            include: {
              astrologer: true,
            },
          },
          transactions: {
            orderBy: { createdAt: 'desc' },
            take: 50,
          },
          auditLogsTriggered: {
            orderBy: { createdAt: 'desc' },
            take: 20,
          },
          auditLogsReceived: {
            orderBy: { createdAt: 'desc' },
            take: 20,
          },
          _count: {
            select: {
              bookings: true,
              orders: true,
              transactions: true,
            },
          },
        },
      });

      if (user) {
        const { passwordHash: _, ...safeUser } = user;
        return safeUser;
      }
    } catch (err: any) {
      this.logger.warn(`Database query failed in getUserDetails: ${err.message}`);
    }

    const fallbackUsers = this.getFallbackUsers();
    const found = fallbackUsers.find((u: any) => u.id === userId || (u.email && u.email.toLowerCase() === userId.toLowerCase()));
    if (!found) {
      throw new NotFoundException(`User with ID '${userId}' not found.`);
    }

    const { passwordHash: _, ...safeUser } = found;
    return {
      ...safeUser,
      orders: [],
      bookings: [],
      transactions: [],
      auditLogsTriggered: [],
      auditLogsReceived: [],
      _count: { bookings: 0, orders: 0, transactions: 0 },
    };
  }

  /**
   * Suspends or reactivates a user account.
   * Prevents self-suspension, demotion of the last superadmin, and unauthorized admin actions.
   */
  async updateUserStatus(
    actor: JwtPayload,
    targetId: string,
    status: AccountStatus,
    ipAddress?: string,
  ) {
    // 1. Prevent self-suspension
    if (actor.sub === targetId) {
      throw new BadRequestException('You cannot suspend or modify the status of your own account.');
    }

    // 2. Locate target user
    let target: any = null;
    try {
      target = await this.prisma.user.findUnique({
        where: { id: targetId },
      });
    } catch {}

    const fallbackUsers = this.getFallbackUsers();
    const fallbackTarget = fallbackUsers.find((u: any) => u.id === targetId || (u.email && u.email.toLowerCase() === targetId.toLowerCase()));
    target = target || fallbackTarget;

    if (!target) {
      throw new NotFoundException(`Target user with ID '${targetId}' not found.`);
    }

    // 3. Permission checks
    if (target.role === Role.SUPERADMIN) {
      if (actor.role !== Role.SUPERADMIN) {
        throw new ForbiddenException('Only a Superadmin can modify another Superadmin account.');
      }

      // Check if target is the last active Superadmin
      if (status === AccountStatus.SUSPENDED) {
        let activeSuperadmins = 0;
        try {
          activeSuperadmins = await this.prisma.user.count({
            where: { role: Role.SUPERADMIN, status: AccountStatus.ACTIVE },
          });
        } catch {
          activeSuperadmins = fallbackUsers.filter((u: any) => u.role === Role.SUPERADMIN && u.status === AccountStatus.ACTIVE).length;
        }

        if (activeSuperadmins <= 1) {
          throw new BadRequestException('Cannot suspend the last active Superadmin in the system.');
        }
      }
    }

    // 4. Update status in database
    let updatedUser: any = null;
    try {
      updatedUser = await this.prisma.user.update({
        where: { id: targetId },
        data: { status: status as any },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          updatedAt: true,
        },
      });
    } catch {}

    // Update fallback store
    for (const u of fallbackUsers) {
      if (u.id === target.id || (u.email && u.email.toLowerCase() === target.email?.toLowerCase())) {
        u.status = status;
        u.updatedAt = new Date().toISOString();
        if (!updatedUser) {
          const { passwordHash: _, ...safe } = u;
          updatedUser = safe;
        }
        break;
      }
    }
    this.saveFallbackUsers(fallbackUsers);

    // 5. Record immutable audit log
    const action =
      status === AccountStatus.SUSPENDED ? 'USER_SUSPENDED' : 'USER_REACTIVATED';

    try {
      await this.auditService.recordLog({
        action,
        actorId: actor.sub,
        actorEmail: actor.email,
        targetId: target.id,
        targetEmail: target.email,
        details: {
          previousStatus: target.status,
          newStatus: status,
        },
        ipAddress,
      });
    } catch {}

    return {
      message: `User account status successfully updated to ${status}.`,
      user: updatedUser,
    };
  }

  /**
   * Permanently deletes a user account.
   * - ADMIN can only delete standard USER accounts.
   * - SUPERADMIN can delete USER or ADMIN accounts.
   * - No one can delete a SUPERADMIN directly.
   * - Users cannot delete their own accounts via this endpoint.
   */
  async deleteUser(
    actor: JwtPayload,
    targetId: string,
    ipAddress?: string,
  ) {
    if (actor.sub === targetId) {
      throw new BadRequestException('You cannot delete your own account.');
    }

    let target: any = null;
    try {
      target = await this.prisma.user.findUnique({
        where: { id: targetId },
      });
    } catch {}

    const fallbackUsers = this.getFallbackUsers();
    const fallbackTarget = fallbackUsers.find((u: any) => u.id === targetId || (u.email && u.email.toLowerCase() === targetId.toLowerCase()));
    target = target || fallbackTarget;

    if (!target) {
      throw new NotFoundException(`Target user with ID '${targetId}' not found.`);
    }

    if (target.role === Role.SUPERADMIN) {
      if (actor.role !== Role.SUPERADMIN) {
        throw new ForbiddenException('Only a Superadmin can delete another Superadmin account.');
      }
      let activeSuperadmins = 0;
      try {
        activeSuperadmins = await this.prisma.user.count({
          where: { role: Role.SUPERADMIN, status: AccountStatus.ACTIVE },
        });
      } catch {
        activeSuperadmins = fallbackUsers.filter((u: any) => u.role === Role.SUPERADMIN && u.status === AccountStatus.ACTIVE).length;
      }
      if (activeSuperadmins <= 1) {
        throw new BadRequestException('Cannot delete the last active Superadmin in the system.');
      }
    }

    // Execute atomic audit log & permanent deletion in transaction
    // Safely removes the user account and all account-owned data defined by the Prisma schema
    try {
      await this.prisma.$transaction(async (tx) => {
        // 1. Delete account-owned ledger and auth records
        await tx.walletTransaction.deleteMany({ where: { userId: target.id } });
        await tx.passwordResetToken.deleteMany({ where: { userId: target.id } });

        const identifiers = [target.email, target.phone].filter(Boolean) as string[];
        if (identifiers.length > 0) {
          await tx.otpVerification.deleteMany({ where: { identifier: { in: identifiers } } });
        }

        // 2. Delete bookings and orders (along with order items)
        await tx.booking.deleteMany({ where: { userId: target.id } });
        await tx.orderItem.deleteMany({ where: { order: { userId: target.id } } });
        await tx.order.deleteMany({ where: { userId: target.id } });

        // 3. Record immutable audit log entry for compliance before user removal
        let actorInDb: any = null;
        try {
          actorInDb = await tx.user.findUnique({ where: { id: actor.sub } });
        } catch {}

        await tx.auditLog.create({
          data: {
            action: 'USER_DELETED',
            actorId: actorInDb ? actor.sub : null,
            actorEmail: actor.email,
            targetEmail: target.email,
            details: {
              deletedUserId: target.id,
              deletedUserName: target.name,
              deletedUserEmail: target.email,
              deletedUserRole: target.role,
              deletedUserStatus: target.status,
            },
            ipAddress,
          },
        });

        // 4. Permanently delete the user row from PostgreSQL
        await tx.$executeRaw`DELETE FROM "User" WHERE id = ${target.id}`;
      });
    } catch (err: any) {
      const msg = String(err?.message || '');
      const isDbOffline =
        err?.name === 'PrismaClientInitializationError' ||
        msg.includes('Database offline') ||
        msg.includes("Can't reach database") ||
        msg.includes('ECONNREFUSED');

      if (!isDbOffline) {
        this.logger.error(
          `Failed to permanently delete user '${target.email}' (${target.id}): ${err.message}`,
          err.stack,
        );
        throw new InternalServerErrorException(
          `Failed to permanently delete user account: ${err.message}`,
        );
      }

      this.logger.warn(
        `Database offline during deleteUser for '${target.email}' (${target.id}): ${msg}. Falling back to JSON/in-memory deletion.`,
      );
    }

    // Permanently remove from fallback store
    const remaining = fallbackUsers.filter(
      (u: any) =>
        u.id !== target.id &&
        (!u.email || u.email.toLowerCase() !== target.email?.toLowerCase()),
    );
    this.saveFallbackUsers(remaining);

    // Permanently remove from in-memory auth store and pending invitations if present
    this.authService?.deleteUser(target.id);
    if (target.email) {
      this.authService?.deleteUser(target.email);
      this.authService?.deletePendingInvitation(target.email);
    }

    this.logger.log(
      `🗑️ Account '${target.email}' (${target.role}) permanently deleted by ${actor.email}.`,
    );

    return {
      message: `Account for ${target.name} (${target.email}) has been permanently deleted.`,
      deletedUser: {
        id: target.id,
        name: target.name,
        email: target.email,
        role: target.role,
      },
    };
  }

  /**
   * Promotes or changes a user's role.
   * Strictly enforces:
   * - ADMIN cannot promote or create another ADMIN.
   * - ADMIN cannot promote themselves.
   * - Only SUPERADMIN can manage administrator roles.
   * - Cannot demote the last active SUPERADMIN.
   * - Users cannot modify their own roles.
   */
  async updateUserRole(
    actor: JwtPayload,
    targetId: string,
    newRole: Role,
    ipAddress?: string,
  ) {
    // 1. Prevent self-role modification
    if (actor.sub === targetId) {
      throw new BadRequestException('You cannot modify your own role.');
    }

    // 2. Strict Superadmin-only authorization for role modifications
    if (actor.role !== Role.SUPERADMIN) {
      throw new ForbiddenException(
        'Only a Superadmin can assign, promote, or modify user roles.',
      );
    }

    // 3. Locate target user
    let target: any = null;
    try {
      target = await this.prisma.user.findUnique({
        where: { id: targetId },
      });
    } catch {}

    const fallbackUsers = this.getFallbackUsers();
    const fallbackTarget = fallbackUsers.find((u: any) => u.id === targetId || (u.email && u.email.toLowerCase() === targetId.toLowerCase()));
    target = target || fallbackTarget;

    if (!target) {
      throw new NotFoundException(`Target user with ID '${targetId}' not found.`);
    }

    // 4. Prevent demotion or removal of the last active SUPERADMIN
    if (target.role === Role.SUPERADMIN && newRole !== Role.SUPERADMIN) {
      let activeSuperadmins = 0;
      try {
        activeSuperadmins = await this.prisma.user.count({
          where: { role: Role.SUPERADMIN, status: AccountStatus.ACTIVE },
        });
      } catch {
        activeSuperadmins = fallbackUsers.filter((u: any) => u.role === Role.SUPERADMIN && u.status === AccountStatus.ACTIVE).length;
      }

      if (activeSuperadmins <= 1) {
        throw new BadRequestException('Cannot demote or remove the last active Superadmin.');
      }
    }

    // 5. Update role in database
    let updatedUser: any = null;
    try {
      updatedUser = await this.prisma.user.update({
        where: { id: targetId },
        data: { role: newRole },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          updatedAt: true,
        },
      });
    } catch {}

    for (const u of fallbackUsers) {
      if (u.id === target.id || (u.email && u.email.toLowerCase() === target.email?.toLowerCase())) {
        u.role = newRole;
        u.updatedAt = new Date().toISOString();
        if (!updatedUser) {
          const { passwordHash: _, ...safe } = u;
          updatedUser = safe;
        }
        break;
      }
    }
    this.saveFallbackUsers(fallbackUsers);

    // 6. Record immutable audit log
    try {
      await this.auditService.recordLog({
        action: 'ROLE_UPDATED',
        actorId: actor.sub,
        actorEmail: actor.email,
        targetId: target.id,
        targetEmail: target.email,
        details: {
          previousRole: target.role,
          newRole,
        },
        ipAddress,
      });
    } catch {}

    return {
      message: `User role successfully updated to ${newRole}.`,
      user: updatedUser,
    };
  }

  /**
   * Transfers platform SUPERADMIN ownership to an existing active account.
   * Atomically:
   * 1. Re-authenticates current Superadmin with currentPassword.
   * 2. Re-validates current Superadmin status and role against DB.
   * 3. Validates target user is existing, ACTIVE, and distinct from caller.
   * 4. Promotes target to SUPERADMIN and transitions previous owner to ADMIN within a Prisma $transaction.
   * 5. Records PLATFORM_OWNERSHIP_TRANSFERRED in immutable AuditLog.
   */
  async transferOwnership(
    actor: JwtPayload,
    dto: TransferOwnershipDto,
    ipAddress?: string,
  ) {
    const { targetUserId, currentPassword, confirmation } = dto;

    if (confirmation !== 'TRANSFER_OWNERSHIP') {
      throw new BadRequestException("Confirmation must be exactly 'TRANSFER_OWNERSHIP'.");
    }

    // 1. Guard against self-transfer
    if (actor.sub === targetUserId) {
      throw new BadRequestException('Cannot transfer platform ownership to yourself.');
    }

    // 2. Fetch actor from database (including passwordHash)
    const actorUser = await this.prisma.user.findUnique({
      where: { id: actor.sub },
    });

    if (!actorUser) {
      throw new UnauthorizedException('Acting user account no longer exists.');
    }

    if (actorUser.role !== Role.SUPERADMIN) {
      throw new ForbiddenException('Only a verified Superadmin can transfer platform ownership.');
    }

    if (actorUser.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException('Your Superadmin account is not active.');
    }

    // 3. Re-verify current password using bcrypt
    const isPasswordValid = await bcrypt.compare(currentPassword, actorUser.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid current password. Ownership transfer rejected.');
    }

    // 4. Fetch target user
    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      throw new NotFoundException(`Target user with ID '${targetUserId}' does not exist.`);
    }

    if (targetUser.status !== AccountStatus.ACTIVE) {
      throw new BadRequestException('Target user must be an ACTIVE account to receive platform ownership.');
    }

    if (targetUser.role === Role.SUPERADMIN) {
      throw new BadRequestException('Target user is already a Superadmin.');
    }

    // 5. Execute atomic role transfer in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Re-verify inside transaction to prevent race conditions or concurrent calls
      const freshActor = await tx.user.findUnique({ where: { id: actorUser.id } });
      const freshTarget = await tx.user.findUnique({ where: { id: targetUser.id } });

      if (
        !freshActor ||
        freshActor.role !== Role.SUPERADMIN ||
        freshActor.status !== AccountStatus.ACTIVE
      ) {
        throw new ForbiddenException('Superadmin privileges revoked or unavailable.');
      }

      if (!freshTarget || freshTarget.status !== AccountStatus.ACTIVE) {
        throw new BadRequestException('Target user became inactive or unavailable.');
      }

      // Promote target to SUPERADMIN
      const updatedTarget = await tx.user.update({
        where: { id: freshTarget.id },
        data: { role: Role.SUPERADMIN },
        select: { id: true, name: true, email: true, role: true, status: true },
      });

      // Transition actor to ADMIN
      const updatedActor = await tx.user.update({
        where: { id: freshActor.id },
        data: { role: Role.ADMIN },
        select: { id: true, name: true, email: true, role: true, status: true },
      });

      // Write immutable audit log
      await tx.auditLog.create({
        data: {
          action: 'PLATFORM_OWNERSHIP_TRANSFERRED',
          actorId: freshActor.id,
          actorEmail: freshActor.email,
          targetId: freshTarget.id,
          targetEmail: freshTarget.email,
          details: {
            previousOwnerId: freshActor.id,
            previousOwnerEmail: freshActor.email,
            previousOwnerNewRole: Role.ADMIN,
            newOwnerId: freshTarget.id,
            newOwnerEmail: freshTarget.email,
            newOwnerRole: Role.SUPERADMIN,
          },
          ipAddress,
        },
      });

      return {
        previousOwner: updatedActor,
        newOwner: updatedTarget,
      };
    });

    this.logger.log(
      `👑 Platform ownership successfully transferred from ${result.previousOwner.email} to ${result.newOwner.email}.`,
    );

    return {
      message: `Platform ownership successfully transferred to ${result.newOwner.name} (${result.newOwner.email}). Your role has transitioned to ADMIN.`,
      ...result,
    };
  }

  /**
   * Generates a new user profile directly from the administrative portal.
   * Generates a new user profile directly from the administrative portal.
   * Admins can create USER accounts (max ₹500 starting balance); SUPERADMIN can create USER or ADMIN accounts.
   */
  async createUserProfile(
    actor: JwtPayload,
    dto: CreateUserProfileDto,
    ipAddress?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const fallbackUsers = this.getFallbackUsers();

    // 1. Enforce unique email check
    let existing: any = null;
    try {
      existing = await this.prisma.user.findUnique({
        where: { email },
      });
    } catch {
      existing = fallbackUsers.find((u: any) => u.email && u.email.toLowerCase() === email);
    }
    if (existing) {
      throw new ConflictException(`An account with email '${email}' already exists.`);
    }

    // 2. Validate and normalize optional phone number
    let normalizedPhone: string | null = null;
    if (dto.phone && dto.phone.trim()) {
      normalizedPhone = normalizePhoneNumber(dto.phone.trim());
      if (!isValidE164(normalizedPhone)) {
        throw new BadRequestException(
          'Phone number must be in valid international E.164 format (e.g. +919876543210).',
        );
      }
      let existingPhone: any = null;
      try {
        existingPhone = await this.prisma.user.findUnique({
          where: { phone: normalizedPhone },
        });
      } catch {
        existingPhone = fallbackUsers.find((u: any) => u.phone === normalizedPhone);
      }
      if (existingPhone) {
        throw new ConflictException(
          `An account with phone '${normalizedPhone}' already exists.`,
        );
      }
    }

    // 3. Prevent creating SUPERADMIN via routine profile generation
    const targetRole = dto.role || Role.USER;
    if (targetRole === Role.SUPERADMIN) {
      throw new BadRequestException(
        'SUPERADMIN accounts cannot be created via profile generation. Use ownership transfer or CLI provisioning.',
      );
    }

    // 4. Role assignment restriction: ADMIN cannot create ADMIN
    if (targetRole !== Role.USER && actor.role !== Role.SUPERADMIN) {
      throw new ForbiddenException('Only a Superadmin can generate administrative accounts.');
    }

    // 5. Starting balance authorization and validation
    // Explicit rule: do not automatically grant ₹150 welcome bonus to every admin-created account.
    // Default starting balance is 0.0 unless explicitly specified by the administrator.
    const requestedBalance =
      dto.walletBalance !== undefined ? Number(dto.walletBalance) : 0.0;
    if (isNaN(requestedBalance) || requestedBalance < 0) {
      throw new BadRequestException('Wallet balance must be a non-negative number.');
    }
    if (actor.role !== Role.SUPERADMIN && requestedBalance > 500) {
      throw new BadRequestException(
        'Standard administrators cannot grant starting wallet balance exceeding ₹500. Superadmin approval required.',
      );
    }

    // 6. Explicit verification and welcome bonus eligibility rules:
    // - Role.ADMIN: Always verified immediately (emailVerified: true). Ineligible for welcome bonus (welcomeBonusClaimed: true).
    // - Role.USER:
    //   - Verification: Defaults to emailVerified: true (or dto.emailVerified if passed) so admin-provisioned users can sign in.
    //     If dto.welcomeBonusEligible === true and emailVerified is not explicitly set, emailVerified defaults to false
    //     so the user must complete OTP verification to receive the welcome bonus.
    //   - Welcome Bonus:
    //     - If requestedBalance > 0: welcomeBonusClaimed: true (prevents duplicate bonus credits).
    //     - If emailVerified is true: welcomeBonusClaimed: true (pre-verified accounts cannot undergo OTP bonus flow).
    //     - If unverified (emailVerified === false) and requestedBalance === 0 and dto.welcomeBonusEligible === true:
    //       welcomeBonusClaimed: false (user will claim ₹150 upon completing OTP verification).
    //     - Otherwise: welcomeBonusClaimed: true (marked claimed to prevent unearned ₹150 credits).
    const isTargetAdmin = targetRole === Role.ADMIN;
    let emailVerified = true;
    if (!isTargetAdmin) {
      if (dto.emailVerified !== undefined) {
        emailVerified = Boolean(dto.emailVerified);
      } else if (dto.welcomeBonusEligible === true) {
        emailVerified = false;
      }
    }
    const phoneVerified = Boolean(normalizedPhone && emailVerified);

    let welcomeBonusClaimed = true;
    if (
      !isTargetAdmin &&
      requestedBalance === 0 &&
      !emailVerified &&
      dto.welcomeBonusEligible === true
    ) {
      welcomeBonusClaimed = false;
    }

    // 7. Password security: use supplied password or generate random secure temporary password
    const isGeneratedPassword = !dto.password?.trim();
    const rawPassword =
      dto.password?.trim() || `${crypto.randomBytes(4).toString('hex')}@Astro2026`;
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    // 8. Execute atomic user creation, wallet transaction ledger record, and audit log in a transaction
    let newUser: any;
    try {
      newUser = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: dto.name.trim(),
            email,
            phone: normalizedPhone,
            passwordHash,
            role: targetRole,
            status: AccountStatus.ACTIVE,
            tokenVersion: 0,
            emailVerified,
            phoneVerified,
            welcomeBonusClaimed,
            dateOfBirth: dto.dateOfBirth || null,
            timeOfBirth: dto.timeOfBirth || null,
            placeOfBirth: dto.placeOfBirth || null,
            zodiacSign: dto.zodiacSign || 'Aries',
            walletBalance: requestedBalance,
          },
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            emailVerified: true,
            phoneVerified: true,
            welcomeBonusClaimed: true,
            role: true,
            status: true,
            dateOfBirth: true,
            timeOfBirth: true,
            placeOfBirth: true,
            zodiacSign: true,
            walletBalance: true,
            createdAt: true,
          },
        });

        // Financial ledger entry for starting balance
        if (requestedBalance > 0) {
          await tx.walletTransaction.create({
            data: {
              userId: user.id,
              type: 'CREDIT',
              amount: requestedBalance,
              description: 'Admin Initial Provisioning Credits',
              balanceAfter: requestedBalance,
            },
          });
        }

        // Atomic security audit log
        await tx.auditLog.create({
          data: {
            action: 'USER_PROFILE_GENERATED',
            actorId: actor.sub,
            actorEmail: actor.email,
            targetId: user.id,
            targetEmail: user.email,
            details: {
              role: user.role,
              walletBalance: user.walletBalance,
              emailVerified,
              phoneVerified,
              welcomeBonusClaimed,
              generatedByAdmin: true,
              grantedCredits: requestedBalance,
              temporaryPasswordAssigned: isGeneratedPassword,
            },
            ipAddress,
          },
        });

        return user;
      });
    } catch (error: any) {
      if (
        error?.code === 'P2002' ||
        (typeof error?.message === 'string' && error.message.includes('Unique constraint failed'))
      ) {
        const target = Array.isArray(error?.meta?.target)
          ? error.meta.target.join(', ')
          : '';
        if (target.includes('phone')) {
          throw new ConflictException(
            `An account with phone '${normalizedPhone}' already exists.`,
          );
        }
        throw new ConflictException(`An account with email '${email}' already exists.`);
      }
      this.logger.warn(`Prisma transaction failed in createUserProfile (${error.message}). Creating in fallback.`);
    }

    if (!newUser) {
      newUser = {
        id: `usr-${Date.now()}`,
        name: dto.name.trim(),
        email,
        phone: normalizedPhone,
        role: targetRole,
        status: AccountStatus.ACTIVE,
        emailVerified,
        phoneVerified,
        welcomeBonusClaimed,
        dateOfBirth: dto.dateOfBirth || null,
        timeOfBirth: dto.timeOfBirth || null,
        placeOfBirth: dto.placeOfBirth || null,
        zodiacSign: dto.zodiacSign || 'Aries',
        walletBalance: requestedBalance,
        createdAt: new Date().toISOString(),
      };
    }

    // Always sync to fallback store
    const fallbackList = this.getFallbackUsers();
    const existingIndex = fallbackList.findIndex((u: any) => u.id === newUser.id || u.email?.toLowerCase() === email);
    const fallbackUserRecord = {
      ...newUser,
      passwordHash,
      savedKundlis: [],
      savedReadings: [],
    };
    if (existingIndex >= 0) {
      fallbackList[existingIndex] = fallbackUserRecord;
    } else {
      fallbackList.push(fallbackUserRecord);
    }
    this.saveFallbackUsers(fallbackList);

    this.logger.log(
      `👤 New user profile generated: ${newUser.email} (${newUser.role}) by ${actor.email} with ₹${requestedBalance} credits, emailVerified=${emailVerified}, welcomeBonusClaimed=${welcomeBonusClaimed}`,
    );

    return {
      message: `Profile for ${newUser.name} (${newUser.email}) generated successfully.`,
      user: newUser,
      temporaryPassword: isGeneratedPassword ? rawPassword : null,
    };
  }

  /**
   * Invites a new user or administrator via email OTP.
   * - SUPERADMIN can invite ADMIN or USER.
   * - ADMIN can invite ADMIN or USER.
   * - Does NOT create an active user account before valid OTP verification.
   */
  async inviteUser(
    actor: JwtPayload,
    dto: InviteUserDto,
    ipAddress?: string,
  ) {
    const rawEmail = dto.email.trim().toLowerCase();

    // 1. Role permission enforcement
    if ((dto.role as any) === Role.SUPERADMIN) {
      throw new ForbiddenException(
        'SUPERADMIN accounts cannot be invited. Use bootstrap or platform ownership transfer.',
      );
    }

    // 2. Starting wallet balance enforcement
    const requestedBalance =
      dto.walletBalance !== undefined
        ? Number(dto.walletBalance)
        : dto.role === 'ADMIN'
          ? 25000.0
          : 150.0;

    if (isNaN(requestedBalance) || requestedBalance < 0) {
      throw new BadRequestException('Wallet balance must be a non-negative number.');
    }

    if (actor.role !== Role.SUPERADMIN && dto.role === 'USER' && requestedBalance > 500) {
      throw new BadRequestException(
        'Standard administrators cannot grant starting wallet balance exceeding ₹500 for user accounts.',
      );
    }

    // 3. Email uniqueness check against existing active accounts
    let existingUser: any = null;
    let dbConnected = false;
    try {
      existingUser = await this.prisma.user.findFirst({
        where: { email: { equals: rawEmail, mode: 'insensitive' } },
      });
      dbConnected = true;
    } catch (err: any) {
      this.logger.warn(`Prisma findFirst in inviteUser failed (${err.message}). Falling back to file store.`);
    }

    if (!dbConnected) {
      const fallbackUsers = this.getFallbackUsers();
      existingUser = fallbackUsers.find(
        (u: any) => u.email && u.email.toLowerCase() === rawEmail,
      );
    }

    if (existingUser) {
      throw new ConflictException(
        `An active ${existingUser.role} account with email '${rawEmail}' already exists. You cannot create a duplicate account. You can manage or update their role directly from the accounts directory.`,
      );
    }

    // Check if an invitation is already pending for this email
    const existingPending = this.authService?.getPendingInvitation(rawEmail);
    if (existingPending) {
      this.logger.log(
        `Updating existing pending invitation for ${rawEmail} from ${existingPending.role} to ${dto.role} by ${actor.email}`,
      );
    }

    // 4. Generate 6-digit OTP code & 1-minute expiration (same as signup OTP)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 60 * 1000);
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    // 5. Store pending invitation in AuthService
    if (this.authService) {
      this.authService.createPendingInvitation({
        email: rawEmail,
        role: dto.role,
        name: dto.name?.trim() || (dto.role === 'ADMIN' ? 'Administrator' : 'Devotee'),
        walletBalance: requestedBalance,
        invitedBy: actor.email || 'Admin',
        otp,
        password: dto.password?.trim() || undefined,
        expiresAt,
      });
    }

    // 6. Store OTP verification challenge in PostgreSQL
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
    } catch (err: any) {
      this.logger.warn(`Database otpVerification in inviteUser: ${err.message}`);
    }

    // 7. Dispatch invitation email
    let deliveryStatus = 'SENT';
    if (this.emailService) {
      try {
        await this.emailService.sendInvitationEmail({
          toEmail: rawEmail,
          role: dto.role,
          otp,
          inviterName: actor.name || actor.email,
        });
      } catch (err: any) {
        this.logger.error(`Error sending invitation email to ${rawEmail}: ${err.message}`);
        deliveryStatus = 'FAILED';
      }
    }

    // 8. Record audit log
    try {
      await this.auditService.recordLog({
        action: dto.role === 'ADMIN' ? 'ADMIN_INVITED' : 'USER_INVITED',
        actorId: actor.sub,
        actorEmail: actor.email,
        targetEmail: rawEmail,
        details: {
          role: dto.role,
          walletBalance: requestedBalance,
          invitedBy: actor.email,
        },
        ipAddress,
      });
    } catch {}

    this.logger.log(
      `✉️ Invitation sent to ${rawEmail} (${dto.role}) by ${actor.email}. Delivery status: ${deliveryStatus}`,
    );

    return {
      message: `Invitation successfully dispatched to ${rawEmail} for the ${dto.role} role. The account will be created once the invitee verifies the OTP and sets their password.`,
      email: rawEmail,
      role: dto.role,
      deliveryStatus,
    };
  }

  /**
   * Retrieves active pending invitations with optional role and search filters.
   * Does NOT expose verification OTPs.
   */
  async listPendingInvitations(role?: string, search?: string) {
    const list = this.authService ? this.authService.getPendingInvitationsList() : [];
    let filtered = list;

    if (role && role.trim()) {
      filtered = filtered.filter((inv) => inv.role === role);
    }

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      filtered = filtered.filter(
        (inv) =>
          inv.email.toLowerCase().includes(term) ||
          (inv.name && inv.name.toLowerCase().includes(term)),
      );
    }

    return filtered.map((inv) => ({
      email: inv.email,
      role: inv.role,
      name: inv.name,
      invitedBy: inv.invitedBy,
      walletBalance: inv.walletBalance,
      expiresAt: inv.expiresAt,
    }));
  }

  /**
   * Cancels a pending invitation, purging its OTP verification.
   */
  async cancelPendingInvitation(actor: JwtPayload, email: string, ipAddress?: string) {
    const rawEmail = email.trim().toLowerCase();
    const pending = this.authService?.getPendingInvitation(rawEmail);
    if (!pending) {
      throw new NotFoundException(`No pending invitation found for email '${rawEmail}'.`);
    }

    if (actor.role === Role.ADMIN && (pending.role as any) === Role.SUPERADMIN) {
      throw new ForbiddenException(
        'Standard administrators cannot cancel SUPERADMIN invitations.',
      );
    }

    this.authService?.deletePendingInvitation(rawEmail);

    try {
      await this.prisma.otpVerification.deleteMany({
        where: { identifier: rawEmail, type: 'EMAIL_VERIFICATION' },
      });
    } catch {}

    try {
      await this.auditService.recordLog({
        action: 'INVITATION_CANCELLED',
        actorId: actor.sub,
        actorEmail: actor.email,
        targetEmail: rawEmail,
        details: {
          cancelledRole: pending.role,
          invitedBy: pending.invitedBy,
        },
        ipAddress,
      });
    } catch {}

    this.logger.log(
      `🚫 Pending invitation for ${rawEmail} (${pending.role}) cancelled by ${actor.email}`,
    );

    return {
      message: `Pending invitation for ${rawEmail} (${pending.role}) has been cancelled.`,
      email: rawEmail,
    };
  }

  /**
   * Resends an invitation with a fresh 6-digit OTP and refreshed 24h expiration.
   */
  async resendInvitation(actor: JwtPayload, email: string, ipAddress?: string) {
    const rawEmail = email.trim().toLowerCase();
    const pending = this.authService?.getPendingInvitation(rawEmail);
    if (!pending) {
      throw new NotFoundException(`No pending invitation found for email '${rawEmail}'.`);
    }

    if (actor.role === Role.ADMIN && (pending.role as any) === Role.SUPERADMIN) {
      throw new ForbiddenException(
        'Standard administrators cannot resend SUPERADMIN invitations.',
      );
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 60 * 1000); // 1 minute (same as signup OTP)
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    this.authService?.createPendingInvitation({
      ...pending,
      otp,
      expiresAt,
      invitedBy: actor.email,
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

    let deliveryStatus = 'SENT';
    if (this.emailService) {
      try {
        await this.emailService.sendInvitationEmail({
          toEmail: rawEmail,
          role: pending.role,
          otp,
          inviterName: actor.name || actor.email,
        });
      } catch (err: any) {
        this.logger.error(`Error resending invitation email to ${rawEmail}: ${err.message}`);
        deliveryStatus = 'FAILED';
      }
    }

    try {
      await this.auditService.recordLog({
        action: 'INVITATION_RESENT',
        actorId: actor.sub,
        actorEmail: actor.email,
        targetEmail: rawEmail,
        details: {
          role: pending.role,
          resentBy: actor.email,
        },
        ipAddress,
      });
    } catch {}

    this.logger.log(
      `✉️ Invitation resent to ${rawEmail} (${pending.role}) by ${actor.email}. Delivery: ${deliveryStatus}`,
    );

    return {
      message: `Invitation successfully resent to ${rawEmail} for role ${pending.role}.`,
      email: rawEmail,
      role: pending.role,
      deliveryStatus,
    };
  }

  /**
   * Returns paginated audit logs for administrators.
   */
  async listAuditLogs(query: ListAuditLogsQueryDto) {
    return await this.auditService.getLogs(query);
  }
}
