import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { SERVICES_CATALOGUE, PUBLISHED_TIME_SLOTS, ServiceCatalogueItem, ConsultationPricingConfig, DEFAULT_CONSULTATION_PRICING, generateWorkingHourSlots, isWithinGurujiWorkingHours, parseTimeToMinutes } from './services.data.js';
import { BookAppointmentDto } from './dto/book-appointment.dto.js';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto.js';
import { CustomerBookingsQueryDto } from './dto/customer-bookings-query.dto.js';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { ListServicesQueryDto } from './dto/list-services-query.dto.js';
import { RescheduleBookingDto } from './dto/reschedule-booking.dto.js';
import { UpdateMeetLinkDto } from './dto/update-meet-link.dto.js';
import { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import { CreateSlotDto } from './dto/create-slot.dto.js';
import { UpdateSlotDto } from './dto/update-slot.dto.js';
import { BlockDateDto } from './dto/block-date.dto.js';
import { InitializeScheduleDto } from './dto/initialize-schedule.dto.js';
import { ConfigureDateSlotsDto } from './dto/configure-date-slots.dto.js';
import { UpdateDefaultSlotConfigDto } from './dto/update-default-slot-config.dto.js';
import { UpdateBlockedWeekdaysDto } from './dto/update-blocked-weekdays.dto.js';
import { UpdateJoinWindowDto } from './dto/update-join-window.dto.js';
import { normalizePhoneNumber, isValidE164 } from '../auth/phone.util.js';
import type { JwtPayload } from '../auth/decorators/current-user.decorator.js';
import { EmailService } from '../email/email.service.js';
import { EventsService } from '../events/events.service.js';

export const SERVICE_CODE_MAP: Record<string, string> = {
  general_consultation: 'CNS',
  astrological_consultation: 'AST',
  kundali_analysis: 'KND',
  vedic_matchmaking: 'VDU',
  tarot_reading: 'TRT',
  vastu_consultation: 'VST',
  career_astrology: 'CAR',
  health_medical_astrology: 'HLT',
  financial_wealth_astrology: 'FIN',
  palmistry_session: 'PLM',
  numerology_guidance: 'NUM',
  gemstone_recommendation: 'GEM',
  prashna_kundali: 'PRB',
  free_kundli: 'FRK',
  free_birth_chart_baby_girl: 'FRK',
  spiritual_healing: 'SHL',
  rudraksha_consultation: 'RDK',
  navgraha_shanti: 'NVG',
  dosha_nivaran: 'DSH',
  life_guidance: 'LIF',
  puja_consultation: 'PUJ',
};

export function getServiceCode(serviceId?: string): string {
  if (!serviceId) return 'CNS';
  const clean = String(serviceId).toLowerCase().trim();
  if (SERVICE_CODE_MAP[clean]) return SERVICE_CODE_MAP[clean];
  const alpha = clean.replace(/[^a-z0-9]/gi, '').toUpperCase();
  return (alpha.slice(0, 3) || 'CNS').padEnd(3, 'X');
}

export function getUuidPrefix(uuidStr?: string): string {
  if (!uuidStr) return 'AVD';
  const clean = String(uuidStr).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.slice(0, 3) || 'AVD';
}

export function buildBookingRef(uuidStr: string, serviceId: string, sequenceNum: number): string {
  const prefix = getUuidPrefix(uuidStr);
  const code = getServiceCode(serviceId);
  return `#BOOK-${prefix}-${code}-${sequenceNum}`;
}

export const DEFAULT_GURUJI_MEET_LINK =
  process.env.MEETING_LINK ||
  process.env.GURUJI_MEET_LINK ||
  'https://meet.google.com/bef-dybz-ziu';

const LEGACY_INVALID_MEET_LINKS = new Set([
  'https://meet.google.com/zrg-vfdz-jky',
  'https://meet.google.com/meet/hui-smdn-gtp',
]);

export function formatGoogleMeetLink(bookingId?: string): string {
  if (bookingId && bookingId.trim().startsWith('http')) {
    const trimmed = bookingId.trim();
    if (!LEGACY_INVALID_MEET_LINKS.has(trimmed)) {
      return trimmed;
    }
  }
  const configured =
    process.env.MEETING_LINK ||
    process.env.GURUJI_MEET_LINK ||
    process.env.NEXT_PUBLIC_GURUJI_MEET_LINK;
  if (configured && configured.trim().startsWith('http')) {
    return configured.trim();
  }
  return DEFAULT_GURUJI_MEET_LINK;
}

export function extractMeetingLink(notes?: string | null, bookingId?: string): string {
  if (notes) {
    const match = notes.match(/MeetLink:\s*(https?:\/\/[^\s|]+)/i);
    if (match && match[1]) {
      const extracted = match[1].trim();
      if (!LEGACY_INVALID_MEET_LINKS.has(extracted)) {
        return extracted;
      }
    }
  }
  return formatGoogleMeetLink(bookingId);
}

const SNAPSHOT_DELIMITER = '__SLOT_SNAPSHOT__:';

function encodeBlockedReason(reason: string | undefined, publishedTimes: string[]): string {
  const baseReason = reason?.trim() || 'Sanctuary Closed / Panditji Unavailable';
  const snapshotJson = JSON.stringify(publishedTimes);
  return `${baseReason} ${SNAPSHOT_DELIMITER}${snapshotJson}`;
}

function decodeBlockedReason(storedReason: string | null | undefined): { cleanReason: string; publishedTimes: string[] } {
  if (!storedReason) {
    return { cleanReason: 'Sanctuary Closed / Panditji Unavailable', publishedTimes: [] };
  }
  const idx = storedReason.indexOf(SNAPSHOT_DELIMITER);
  if (idx === -1) {
    return { cleanReason: storedReason.trim(), publishedTimes: [] };
  }
  const cleanReason = storedReason.substring(0, idx).trim();
  const rawJson = storedReason.substring(idx + SNAPSHOT_DELIMITER.length).trim();
  try {
    const publishedTimes = JSON.parse(rawJson);
    return { cleanReason, publishedTimes: Array.isArray(publishedTimes) ? publishedTimes : [] };
  } catch {
    return { cleanReason, publishedTimes: [] };
  }
}

export function getBookingTimestamp(dateStr?: string, timeStr?: string): number {
  if (!dateStr) return 0;
  const parts = dateStr.split('-').map(Number);
  const year = parts[0] || 2026;
  const month = parts[1] || 1;
  const day = parts[2] || 1;
  const minutes = parseTimeToMinutes(timeStr || '10:00 AM');
  const hours = minutes >= 0 ? Math.floor(minutes / 60) : 0;
  const mins = minutes >= 0 ? minutes % 60 : 0;
  return new Date(year, month - 1, day, hours, mins, 0).getTime();
}

export function normalizeDateStr(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  // Match DD-MM-YYYY or DD/MM/YYYY
  const ddmmyyyy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (ddmmyyyy) {
    const day = ddmmyyyy[1].padStart(2, '0');
    const month = ddmmyyyy[2].padStart(2, '0');
    const year = ddmmyyyy[3];
    return `${year}-${month}-${day}`;
  }
  // Match YYYY-MM-DD or YYYY/MM/DD
  const yyyymmdd = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed);
  if (yyyymmdd) {
    const year = yyyymmdd[1];
    const month = yyyymmdd[2].padStart(2, '0');
    const day = yyyymmdd[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return trimmed;
}

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);
  private readonly appointmentsFilePath = path.resolve(process.cwd(), 'data', 'appointments.json');
  private readonly servicesFilePath = path.resolve(process.cwd(), 'data', 'services.json');
  private readonly consultationPricingFilePath = path.resolve(process.cwd(), 'data', 'consultation-pricing.json');
  private readonly defaultSlotConfigFilePath = path.resolve(process.cwd(), 'data', 'default-slot-config.json');
  private readonly blockedWeekdaysFilePath = path.resolve(process.cwd(), 'data', 'blocked-weekdays.json');
  private readonly globalMeetingLinkFilePath = path.resolve(process.cwd(), 'data', 'meeting-link.json');
  private readonly joinWindowConfigFilePath = path.resolve(process.cwd(), 'data', 'join-window-config.json');
  private fallbackBookings: any[] = [];
  private servicesCatalogue: ServiceCatalogueItem[] = [];
  private consultationPricing: ConsultationPricingConfig = JSON.parse(JSON.stringify(DEFAULT_CONSULTATION_PRICING));
  private defaultSlotConfig = {
    slotCount: PUBLISHED_TIME_SLOTS.length,
    durationMinutes: 45,
    startTime: '10:00 AM',
    gapMinutes: 15,
    timeSlots: [...PUBLISHED_TIME_SLOTS],
  };
  private blockedWeekdaysConfig: { blockedWeekdays: number[]; reason: string } = {
    blockedWeekdays: [],
    reason: 'Weekly Sanctuary Off',
  };
  private globalMeetingLink: string = formatGoogleMeetLink();
  private joinWindowConfig: { lockEnabled: boolean; unlockMinutesBefore: number } = {
    lockEnabled: true,
    unlockMinutesBefore: 5,
  };
  private cachedPublicServices: any = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly eventsService?: EventsService,
  ) {
    this.initFallbackBookings();
    this.initServicesCatalogue();
    this.initConsultationPricing();
    this.initDefaultSlotConfig();
    this.initBlockedWeekdays();
    this.initGlobalMeetingLink();
    this.initJoinWindowConfig();
    this.ensureBookingRefsBackfilled().catch(() => {});
  }

  private initJoinWindowConfig() {
    try {
      if (fs.existsSync(this.joinWindowConfigFilePath)) {
        const raw = fs.readFileSync(this.joinWindowConfigFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.joinWindowConfig = {
            lockEnabled: parsed.lockEnabled !== false,
            unlockMinutesBefore: Number.isFinite(Number(parsed.unlockMinutesBefore))
              ? Math.max(0, Math.min(1440, Number(parsed.unlockMinutesBefore)))
              : 5,
          };
        }
      }
    } catch (e: any) {
      this.logger.warn(`Could not load join-window-config.json: ${e.message}`);
    }
  }

  private saveJoinWindowConfig() {
    try {
      const dir = path.dirname(this.joinWindowConfigFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(
        this.joinWindowConfigFilePath,
        JSON.stringify(this.joinWindowConfig, null, 2),
        'utf-8',
      );
    } catch (e: any) {
      this.logger.warn(`Could not save join-window-config.json: ${e.message}`);
    }
  }

  private initGlobalMeetingLink() {
    try {
      if (fs.existsSync(this.globalMeetingLinkFilePath)) {
        const raw = fs.readFileSync(this.globalMeetingLinkFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.meetLink === 'string' && /^https?:\/\/.+/i.test(parsed.meetLink.trim())) {
          this.globalMeetingLink = parsed.meetLink.trim();
        }
      }
    } catch (e: any) {
      this.logger.warn(`Could not load meeting-link.json: ${e.message}`);
    }
  }

  private saveGlobalMeetingLink() {
    try {
      const dir = path.dirname(this.globalMeetingLinkFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(
        this.globalMeetingLinkFilePath,
        JSON.stringify({ meetLink: this.globalMeetingLink }, null, 2),
        'utf-8',
      );
    } catch (e: any) {
      this.logger.warn(`Could not save meeting-link.json: ${e.message}`);
    }
  }

  private initBlockedWeekdays() {
    try {
      if (fs.existsSync(this.blockedWeekdaysFilePath)) {
        const raw = fs.readFileSync(this.blockedWeekdaysFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.blockedWeekdays)) {
          this.blockedWeekdaysConfig = {
            blockedWeekdays: Array.from(
              new Set(
                parsed.blockedWeekdays
                  .map((n: any) => Number(n))
                  .filter((n: number) => Number.isInteger(n) && n >= 0 && n <= 6),
              ),
            ),
            reason: typeof parsed.reason === 'string' && parsed.reason.trim()
              ? parsed.reason.trim()
              : 'Weekly Sanctuary Off',
          };
        }
      }
    } catch (e: any) {
      this.logger.warn(`Could not load blocked-weekdays.json: ${e.message}`);
    }
  }

  private saveBlockedWeekdays() {
    try {
      const dir = path.dirname(this.blockedWeekdaysFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(
        this.blockedWeekdaysFilePath,
        JSON.stringify(this.blockedWeekdaysConfig, null, 2),
        'utf-8',
      );
    } catch (e: any) {
      this.logger.warn(`Could not save blocked-weekdays.json: ${e.message}`);
    }
  }

  private isWeekdayBlocked(dateStr: string): { isBlocked: boolean; reason: string | null } {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { isBlocked: false, reason: null };
    const [y, m, d] = dateStr.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (this.blockedWeekdaysConfig.blockedWeekdays.includes(weekday)) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return {
        isBlocked: true,
        reason: this.blockedWeekdaysConfig.reason || `Weekly Off (${dayNames[weekday]})`,
      };
    }
    return { isBlocked: false, reason: null };
  }

  private initDefaultSlotConfig() {
    try {
      if (fs.existsSync(this.defaultSlotConfigFilePath)) {
        const raw = fs.readFileSync(this.defaultSlotConfigFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.timeSlots) &&
          parsed.timeSlots.length > 0 &&
          Number.isFinite(Number(parsed.durationMinutes))
        ) {
          this.defaultSlotConfig = {
            slotCount: Number(parsed.slotCount) || parsed.timeSlots.length,
            durationMinutes: Number(parsed.durationMinutes) || 45,
            startTime: String(parsed.startTime || parsed.timeSlots[0] || '10:00 AM'),
            gapMinutes: Number.isFinite(Number(parsed.gapMinutes)) ? Number(parsed.gapMinutes) : 15,
            timeSlots: parsed.timeSlots,
          };
        }
      }
    } catch (e: any) {
      this.logger.warn(`Could not load default-slot-config.json: ${e.message}`);
    }
  }

  private saveDefaultSlotConfig() {
    try {
      const dir = path.dirname(this.defaultSlotConfigFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(
        this.defaultSlotConfigFilePath,
        JSON.stringify(this.defaultSlotConfig, null, 2),
        'utf-8',
      );
    } catch (e: any) {
      this.logger.warn(`Could not save default-slot-config.json: ${e.message}`);
    }
  }

  private getDefaultSlotTimes(): string[] {
    return this.defaultSlotConfig.timeSlots.length > 0
      ? this.defaultSlotConfig.timeSlots
      : PUBLISHED_TIME_SLOTS;
  }

  private getDefaultSlotDuration(): number {
    return this.defaultSlotConfig.durationMinutes || 45;
  }

  private async getNextDbSequence(tx: any): Promise<number> {
    try {
      const res: any = await tx.$queryRawUnsafe("SELECT nextval('booking_ref_seq') AS seq");
      const seqVal = Number(res?.[0]?.seq);
      if (Number.isFinite(seqVal) && seqVal > 0) return seqVal;
    } catch (e) {
      try {
        const count = await tx.booking.count();
        return 1000 + count + 1;
      } catch {}
    }
    return this.getNextFallbackSequence();
  }

  private getNextFallbackSequence(): number {
    const seqFile = path.resolve(process.cwd(), 'data', 'booking-sequence.json');
    let seq = 1000;
    try {
      if (fs.existsSync(seqFile)) {
        const data = JSON.parse(fs.readFileSync(seqFile, 'utf-8'));
        if (typeof data.lastSequence === 'number') {
          seq = data.lastSequence;
        }
      } else {
        this.initFallbackBookings();
        seq = Math.max(1000, 1000 + this.fallbackBookings.length);
      }
    } catch {}
    seq += 1;
    try {
      const dir = path.dirname(seqFile);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(seqFile, JSON.stringify({ lastSequence: seq }, null, 2), 'utf-8');
    } catch (e) {
      this.logger.error('Failed to save booking-sequence.json', e);
    }
    return seq;
  }

  async ensureBookingRefsBackfilled() {
    try {
      const unassigned = await (this.prisma as any).booking.findMany({
        where: { bookingRef: null },
        orderBy: { createdAt: 'asc' },
      });
      if (unassigned && unassigned.length > 0) {
        let currentSeq = 1000;
        try {
          const res: any = await this.prisma.$queryRawUnsafe("SELECT last_value FROM booking_ref_seq");
          if (res?.[0]?.last_value) {
            currentSeq = Number(res[0].last_value);
          }
        } catch {}

        for (const b of unassigned) {
          currentSeq += 1;
          const ref = buildBookingRef(b.id, b.serviceType, currentSeq);
          await (this.prisma as any).booking.update({
            where: { id: b.id },
            data: { bookingRef: ref },
          });
        }
        try {
          await this.prisma.$executeRawUnsafe(`SELECT setval('booking_ref_seq', ${currentSeq})`);
        } catch {}
        this.logger.log(`Backfilled ${unassigned.length} database bookings with human-readable bookingRef`);
      }
    } catch (e: any) {
      // Ignored if DB offline or column pending
    }

    try {
      this.initFallbackBookings();
      let changed = false;
      let seq = 1000;
      this.fallbackBookings.forEach((b) => {
        if (!b.bookingRef) {
          seq += 1;
          b.bookingRef = buildBookingRef(b.id, b.serviceType || 'general_consultation', seq);
          changed = true;
        }
      });
      if (changed) {
        this.saveFallbackBookings();
      }
    } catch (e: any) {
      // Ignored
    }
  }

  private initFallbackBookings() {
    try {
      if (fs.existsSync(this.appointmentsFilePath)) {
        const raw = fs.readFileSync(this.appointmentsFilePath, 'utf-8');
        this.fallbackBookings = JSON.parse(raw);
      } else {
        const dir = path.dirname(this.appointmentsFilePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        this.fallbackBookings = [];
        this.saveFallbackBookings();
      }
    } catch {
      this.fallbackBookings = [];
    }
  }

  private saveFallbackBookings() {
    try {
      const dir = path.dirname(this.appointmentsFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.appointmentsFilePath, JSON.stringify(this.fallbackBookings, null, 2), 'utf-8');
    } catch (e) {
      this.logger.error('Failed to save fallback appointments', e);
    }
  }

  /**
   * Initialize dynamic services catalogue from disk or seed with all 29 canonical services.
   */
  private initServicesCatalogue() {
    try {
      const dir = path.dirname(this.servicesFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(this.servicesFilePath)) {
        const raw = fs.readFileSync(this.servicesFilePath, 'utf-8');
        const parsed: ServiceCatalogueItem[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((s) => s.id));
          const missingCanonical = SERVICES_CATALOGUE.filter((c) => !existingIds.has(c.id)).map((c) => ({
            ...c,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }));

          this.servicesCatalogue = [
            ...parsed.map((s) => ({
              ...s,
              isActive: s.isActive !== undefined ? s.isActive : true,
            })),
            ...missingCanonical,
          ];

          if (missingCanonical.length > 0) {
            this.saveServicesCatalogue();
          }
          return;
        }
      }

      // First-time seed with all 29 canonical services
      this.servicesCatalogue = SERVICES_CATALOGUE.map((item) => ({
        ...item,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
      this.saveServicesCatalogue();
    } catch (err) {
      this.logger.error('Failed to initialize dynamic services catalogue, using fallback', err);
      this.servicesCatalogue = SERVICES_CATALOGUE.map((item) => ({ ...item, isActive: true }));
    }
  }

  private saveServicesCatalogue() {
    this.cachedPublicServices = null;
    try {
      const dir = path.dirname(this.servicesFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        this.servicesFilePath,
        JSON.stringify(this.servicesCatalogue, null, 2),
        'utf-8',
      );
    } catch (e) {
      this.logger.error('Failed to save services catalogue', e);
    }
  }

  private initConsultationPricing() {
    try {
      const dir = path.dirname(this.consultationPricingFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(this.consultationPricingFilePath)) {
        const raw = fs.readFileSync(this.consultationPricingFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.video && parsed.call && parsed['in-person']) {
          this.consultationPricing = parsed;
          return;
        }
      }
      this.consultationPricing = JSON.parse(JSON.stringify(DEFAULT_CONSULTATION_PRICING));
      this.saveConsultationPricing();
    } catch (err) {
      this.logger.warn('Failed to initialize consultation pricing, using defaults', err);
      this.consultationPricing = JSON.parse(JSON.stringify(DEFAULT_CONSULTATION_PRICING));
    }
  }

  private saveConsultationPricing() {
    try {
      const dir = path.dirname(this.consultationPricingFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        this.consultationPricingFilePath,
        JSON.stringify(this.consultationPricing, null, 2),
        'utf-8',
      );
    } catch (e) {
      this.logger.warn('Failed to persist consultation pricing', e);
    }
  }

  getConsultationPricing(): ConsultationPricingConfig {
    return this.consultationPricing;
  }

  async updateAdminConsultationPricing(
    actor: JwtPayload,
    payload: Partial<ConsultationPricingConfig>,
    ipAddress?: string,
  ): Promise<ConsultationPricingConfig> {
    const next: ConsultationPricingConfig = {
      video: Array.isArray(payload?.video) && payload.video.length > 0 ? payload.video : this.consultationPricing.video,
      call: Array.isArray(payload?.call) && payload.call.length > 0 ? payload.call : this.consultationPricing.call,
      'in-person':
        Array.isArray(payload?.['in-person']) && payload['in-person'].length > 0
          ? payload['in-person']
          : this.consultationPricing['in-person'],
    };

    (['video', 'call', 'in-person'] as const).forEach((mode) => {
      next[mode] = next[mode].map((opt) => ({
        ...opt,
        minutes: Math.max(5, Number(opt.minutes) || 30),
        price: Math.max(0, Number(opt.price) || 0),
        label: opt.label || `${opt.minutes} min`,
        labelHi: opt.labelHi || `${opt.minutes} मिनट`,
        subtitle: opt.subtitle || 'Consultation Session',
        subtitleHi: opt.subtitleHi || 'परामर्श सत्र',
      }));
    });

    this.consultationPricing = next;
    this.saveConsultationPricing();

    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'CONSULTATION_PRICING_UPDATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: 'consultation-pricing',
          details: next as unknown as Prisma.InputJsonObject,
          ipAddress: ipAddress || null,
        },
      });
    } catch (e) {
      this.logger.warn('Failed to write audit log for CONSULTATION_PRICING_UPDATED', e);
    }

    this.eventsService?.emitServicesChanged({
      action: 'UPDATED',
      id: 'consultation-pricing',
      service: next,
    });

    return this.consultationPricing;
  }

  /**
   * Return services catalogue, optionally filtered by category, search, sorting, and pagination.
   * By default returns only ACTIVE services for public seekers.
   */
  getServices(
    queryOrCategory?: string | ListServicesQueryDto,
    includeInactive = false,
  ): any {
    const isDefaultPublic =
      !includeInactive &&
      (!queryOrCategory ||
        (typeof queryOrCategory === 'string' &&
          (queryOrCategory === 'all' || queryOrCategory === 'ALL' || !queryOrCategory.trim())));

    let list = [...(this.servicesCatalogue.length > 0 ? this.servicesCatalogue : SERVICES_CATALOGUE)];
    if (!includeInactive) {
      list = list.filter((s) => s.isActive !== false);
    }

    if (typeof queryOrCategory === 'string') {
      if (!queryOrCategory || queryOrCategory === 'all' || queryOrCategory === 'ALL') {
        return list;
      }
      return list.filter(
        (s) => s.categoryKey.toLowerCase() === queryOrCategory.toLowerCase(),
      );
    }

    const query = queryOrCategory;
    if (!query) {
      return list;
    }

    // Category filter
    const cat = query.category || query.categoryKey;
    if (cat && cat !== 'all' && cat !== 'ALL') {
      list = list.filter((s) => s.categoryKey.toLowerCase() === cat.toLowerCase());
    }

    // Search filter
    const searchTerm = (query.search || query.q || '').trim().toLowerCase();
    if (searchTerm) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(searchTerm) ||
          s.desc.toLowerCase().includes(searchTerm) ||
          s.categoryTag.toLowerCase().includes(searchTerm) ||
          s.pandit.toLowerCase().includes(searchTerm) ||
          s.id.toLowerCase().includes(searchTerm),
      );
    }

    // Sorting
    if (query.sort === 'price-low' || query.sort === 'price_asc') {
      list.sort((a, b) => a.priceNumber - b.priceNumber);
    } else if (query.sort === 'price-high' || query.sort === 'price_desc') {
      list.sort((a, b) => b.priceNumber - a.priceNumber);
    } else if (query.sort === 'duration') {
      list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    }

    // If neither page nor limit was provided, return unpaginated array
    if (query.page === undefined && query.limit === undefined) {
      return list;
    }

    const totalCount = list.length;
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 9));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const startIndex = (page - 1) * limit;
    const sliced = startIndex < totalCount ? list.slice(startIndex, startIndex + limit) : [];

    return {
      services: sliced,
      totalCount,
      totalRecords: totalCount,
      totalPages,
      currentPage: page,
      page,
      limit,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  /**
   * Return all active service categories (built-in + custom) with live service counts.
   */
  getServiceCategories() {
    const baseList = this.servicesCatalogue.length > 0 ? this.servicesCatalogue : SERVICES_CATALOGUE;
    const active = baseList.filter((s) => s.isActive !== false);

    const defaults: Array<{ id: string; labelEn: string; labelHi: string }> = [
      { id: 'astrology', labelEn: 'Vedic Astrology & Kundli', labelHi: 'वैदिक ज्योतिष एवं कुंडली' },
      { id: 'pooja', labelEn: 'Pooja & Vedic Rituals', labelHi: 'पूजा एवं वैदिक अनुष्ठान' },
      { id: 'occult', labelEn: 'Occult & Vastu', labelHi: 'वास्तु एवं तंत्र मार्गदर्शन' },
      { id: 'education', labelEn: 'Vedic Education', labelHi: 'वैदिक शिक्षा एवं ज्ञान' },
    ];

    const formatCategoryLabel = (key: string, tag?: string) => {
      const source = (tag && tag.trim().length > 0 ? tag : key).trim();
      return source
        .replace(/[_-]+/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    };

    const counts = new Map<string, { count: number; sampleTag?: string }>();
    for (const srv of active) {
      const key = (srv.categoryKey || 'astrology').trim().toLowerCase();
      const prev = counts.get(key);
      counts.set(key, {
        count: (prev?.count || 0) + 1,
        sampleTag: prev?.sampleTag || srv.categoryTag,
      });
    }

    const categories: Array<{ id: string; slug: string; labelEn: string; labelHi: string; count: number }> = [
      {
        id: 'all',
        slug: 'all',
        labelEn: 'All Services',
        labelHi: 'सभी सेवाएं',
        count: active.length,
      },
    ];

    const seen = new Set<string>(['all']);
    for (const def of defaults) {
      seen.add(def.id);
      const count = counts.get(def.id)?.count || 0;
      categories.push({
        id: def.id,
        slug: def.id,
        labelEn: def.labelEn,
        labelHi: def.labelHi,
        count,
      });
    }

    for (const [key, info] of counts.entries()) {
      if (seen.has(key)) continue;
      seen.add(key);
      const label = formatCategoryLabel(key, info.sampleTag);
      categories.push({
        id: key,
        slug: key,
        labelEn: label,
        labelHi: label,
        count: info.count,
      });
    }

    return categories;
  }

  /**
   * Return a single service by stable ID or slug.
   * By default rejects inactive services. Set allowInactive=true for internal/historical lookups.
   */
  getServiceById(serviceId: string, allowInactive = false): ServiceCatalogueItem {
    const list = this.servicesCatalogue.length > 0 ? this.servicesCatalogue : SERVICES_CATALOGUE;
    const service = list.find((s) => s.id === serviceId);
    if (!service) {
      throw new NotFoundException(`Service with ID "${serviceId}" does not exist in catalogue.`);
    }
    if (!allowInactive && service.isActive === false) {
      throw new NotFoundException(`Service with ID "${serviceId}" is currently deactivated.`);
    }
    return service;
  }

  /**
   * Admin: List all services with filtering by status and search query.
   */
  listAdminServices(query?: ListServicesQueryDto): {
    totalCount: number;
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    services: ServiceCatalogueItem[];
  } {
    let list = [...(this.servicesCatalogue.length > 0 ? this.servicesCatalogue : SERVICES_CATALOGUE)];

    // Status filter: support both status ('ACTIVE' | 'INACTIVE') and isActive ('true' | 'false')
    if (query?.status && query.status !== 'ALL') {
      const wantActive = query.status.toUpperCase() === 'ACTIVE' || query.status === 'true';
      list = list.filter((s) => (s.isActive !== false) === wantActive);
    } else if (query?.isActive !== undefined && query.isActive !== 'ALL') {
      const wantActive = query.isActive === 'true' || query.isActive === (true as any);
      list = list.filter((s) => (s.isActive !== false) === wantActive);
    }

    // Category filter: support both category and categoryKey
    const categoryFilter = query?.categoryKey || query?.category;
    if (categoryFilter && categoryFilter !== 'ALL' && categoryFilter !== 'all') {
      list = list.filter((s) => s.categoryKey.toLowerCase() === categoryFilter.toLowerCase());
    }

    if (query?.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.id.toLowerCase().includes(q) ||
          s.title.toLowerCase().includes(q) ||
          s.desc.toLowerCase().includes(q) ||
          s.pandit.toLowerCase().includes(q) ||
          s.categoryTag.toLowerCase().includes(q),
      );
    }

    // Deterministic sorting
    list.sort((a, b) => a.title.localeCompare(b.title));

    const totalCount = list.length;
    const isPaginated = query?.page !== undefined || query?.limit !== undefined;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const sliced = isPaginated ? list.slice((page - 1) * limit, (page - 1) * limit + limit) : list;

    return {
      totalCount,
      totalRecords: totalCount,
      totalPages: isPaginated ? totalPages : 1,
      currentPage: page,
      page,
      limit: isPaginated ? limit : totalCount,
      hasNextPage: isPaginated ? page * limit < totalCount : false,
      hasPreviousPage: isPaginated ? page > 1 : false,
      services: sliced,
    };
  }

  /**
   * Admin: Create a new service catalogue entry.
   */
  async createAdminService(
    actor: JwtPayload,
    dto: CreateServiceDto,
    ipAddress?: string,
  ): Promise<ServiceCatalogueItem> {
    const rawId = (dto.id || dto.title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    const generatedId = rawId || `service_${Date.now()}`;

    // Check if ID already exists
    if (this.servicesCatalogue.some((s) => s.id === generatedId)) {
      throw new ConflictException(`A service with identifier "${generatedId}" already exists.`);
    }

    const priceNumber = Number(dto.priceNumber) || 0;
    const priceString =
      dto.price?.trim() || (priceNumber === 0 ? '100% FREE' : `₹${priceNumber.toLocaleString('en-IN')}`);

    const newService: ServiceCatalogueItem = {
      id: generatedId,
      title: dto.title.trim(),
      categoryKey: dto.categoryKey.trim().toLowerCase(),
      categoryTag: (dto.categoryTag || dto.categoryKey.replace(/[_-]+/g, ' ').toUpperCase()).trim(),
      pandit: dto.pandit.trim(),
      desc: dto.desc.trim(),
      price: priceString,
      priceNumber,
      durationMinutes: dto.durationMinutes || 30,
      image: dto.image?.trim() || '/services/consultation.jpg',
      badge: dto.badge?.trim() || undefined,
      isSpecial: dto.isSpecial || false,
      languages: dto.languages?.trim() || undefined,
      format: dto.format?.trim() || undefined,
      priceNote: dto.priceNote?.trim() || undefined,
      timeExtensionNote: dto.timeExtensionNote?.trim() || undefined,
      shastricSignificance: dto.shastricSignificance?.trim() || undefined,
      rating: dto.rating?.trim() || undefined,
      reviewCount: dto.reviewCount?.trim() || undefined,
      consultationPricing: dto.consultationPricing || undefined,
      consultationModes: dto.consultationModes || undefined,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.servicesCatalogue.unshift(newService);
    this.saveServicesCatalogue();

    // Audit logging
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'SERVICE_CREATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: newService.id,
          details: {
            title: newService.title,
            price: newService.price,
            categoryKey: newService.categoryKey,
          },
          ipAddress: ipAddress || null,
        },
      });
    } catch (e) {
      this.logger.warn('Failed to write audit log for SERVICE_CREATED', e);
    }

    this.eventsService?.emitServicesChanged({
      action: 'CREATED',
      id: newService.id,
      service: newService,
    });

    return newService;
  }

  /**
   * Admin: Update an existing service catalogue entry.
   */
  async updateAdminService(
    actor: JwtPayload,
    id: string,
    dto: UpdateServiceDto,
    ipAddress?: string,
  ): Promise<ServiceCatalogueItem> {
    const index = this.servicesCatalogue.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new NotFoundException(`Service with ID "${id}" was not found.`);
    }

    const current = this.servicesCatalogue[index];
    const priceNumber = dto.priceNumber !== undefined ? Number(dto.priceNumber) : current.priceNumber;
    const priceString =
      dto.price !== undefined
        ? dto.price.trim()
        : dto.priceNumber !== undefined
        ? priceNumber === 0
          ? '100% FREE'
          : `₹${priceNumber.toLocaleString('en-IN')}`
        : current.price;

    const updated: ServiceCatalogueItem = {
      ...current,
      title: dto.title !== undefined ? dto.title.trim() : current.title,
      categoryKey: dto.categoryKey !== undefined ? dto.categoryKey.trim().toLowerCase() : current.categoryKey,
      categoryTag: dto.categoryTag !== undefined ? dto.categoryTag.trim() : current.categoryTag,
      pandit: dto.pandit !== undefined ? dto.pandit.trim() : current.pandit,
      desc: dto.desc !== undefined ? dto.desc.trim() : current.desc,
      price: priceString,
      priceNumber,
      durationMinutes: dto.durationMinutes !== undefined ? dto.durationMinutes : current.durationMinutes,
      image: dto.image !== undefined ? dto.image.trim() : current.image,
      badge: dto.badge !== undefined ? (dto.badge.trim() || undefined) : current.badge,
      isSpecial: dto.isSpecial !== undefined ? dto.isSpecial : current.isSpecial,
      languages: dto.languages !== undefined ? (dto.languages.trim() || undefined) : current.languages,
      format: dto.format !== undefined ? (dto.format.trim() || undefined) : current.format,
      priceNote: dto.priceNote !== undefined ? (dto.priceNote.trim() || undefined) : current.priceNote,
      timeExtensionNote: dto.timeExtensionNote !== undefined ? (dto.timeExtensionNote.trim() || undefined) : current.timeExtensionNote,
      shastricSignificance: dto.shastricSignificance !== undefined ? (dto.shastricSignificance.trim() || undefined) : current.shastricSignificance,
      rating: dto.rating !== undefined ? (dto.rating.trim() || undefined) : current.rating,
      reviewCount: dto.reviewCount !== undefined ? (dto.reviewCount.trim() || undefined) : current.reviewCount,
      consultationPricing: dto.consultationPricing !== undefined ? dto.consultationPricing : current.consultationPricing,
      consultationModes: dto.consultationModes !== undefined ? dto.consultationModes : current.consultationModes,
      isActive: dto.isActive !== undefined ? dto.isActive : current.isActive,
      updatedAt: new Date().toISOString(),
    };

    this.servicesCatalogue[index] = updated;
    this.saveServicesCatalogue();

    // Audit logging
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'SERVICE_UPDATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: id,
          details: {
            changes: { ...dto } as Prisma.InputJsonObject,
            title: updated.title,
          },
          ipAddress: ipAddress || null,
        },
      });
    } catch (e) {
      this.logger.warn('Failed to write audit log for SERVICE_UPDATED', e);
    }

    this.eventsService?.emitServicesChanged({
      action: 'UPDATED',
      id: updated.id,
      service: updated,
    });

    return updated;
  }

  /**
   * Admin: Toggle active/inactive status of a service.
   */
  async toggleServiceStatus(
    actor: JwtPayload,
    id: string,
    isActive: boolean,
    ipAddress?: string,
  ): Promise<ServiceCatalogueItem> {
    const index = this.servicesCatalogue.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new NotFoundException(`Service with ID "${id}" was not found.`);
    }

    this.servicesCatalogue[index] = {
      ...this.servicesCatalogue[index],
      isActive,
      updatedAt: new Date().toISOString(),
    };
    this.saveServicesCatalogue();

    try {
      await this.prisma.auditLog.create({
        data: {
          action: isActive ? 'SERVICE_ACTIVATED' : 'SERVICE_DEACTIVATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: id,
          details: { isActive },
          ipAddress: ipAddress || null,
        },
      });
    } catch (e) {
      this.logger.warn('Failed to write audit log for SERVICE status toggle', e);
    }

    this.eventsService?.emitServicesChanged({
      action: 'STATUS_CHANGED',
      id,
      service: this.servicesCatalogue[index],
    });

    return this.servicesCatalogue[index];
  }

  /**
   * Admin: Permanently delete a service with safety guard.
   * If existing historical bookings reference this serviceType, deletion is rejected with a clear recommendation to deactivate instead.
   */
  async deleteAdminService(
    actor: JwtPayload,
    id: string,
    ipAddress?: string,
  ): Promise<{ success: boolean; message: string; deletedId: string }> {
    const index = this.servicesCatalogue.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new NotFoundException(`Service with ID "${id}" was not found.`);
    }

    const service = this.servicesCatalogue[index];

    // Safety guard: Check if historical or active bookings reference this service
    let bookingCount = 0;
    try {
      bookingCount = await this.prisma.booking.count({
        where: { serviceType: id },
      });
    } catch {
      this.initFallbackBookings();
      bookingCount = this.fallbackBookings.filter(
        (b) => b.serviceType === id || b.serviceTitle === service.title,
      ).length;
    }

    if (bookingCount > 0) {
      throw new BadRequestException(
        'This service is currently booked, so you cannot delete it. Please deactivate it instead.',
      );
    }

    this.servicesCatalogue.splice(index, 1);
    this.saveServicesCatalogue();

    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'SERVICE_DELETED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: id,
          details: {
            title: service.title,
            categoryKey: service.categoryKey,
          },
          ipAddress: ipAddress || null,
        },
      });
    } catch (e) {
      this.logger.warn('Failed to write audit log for SERVICE_DELETED', e);
    }

    this.eventsService?.emitServicesChanged({
      action: 'DELETED',
      id,
    });

    return {
      success: true,
      message: `Service "${service.title}" (${id}) was permanently deleted.`,
      deletedId: id,
    };
  }

  /**
   * Calculate published time slots for a service and date, querying PostgreSQL AppointmentSlot & BlockedDate.
   */
  async getAvailableSlots(serviceId: string, rawDate: string, requestedDuration?: number) {
    this.initFallbackBookings();
    this.initFallbackAvailability();
    const service = this.getServiceById(serviceId); // Validate service exists
    const dateStr = normalizeDateStr(rawDate);

    // Validate date format YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateStr)) {
      throw new BadRequestException('Date must be formatted as YYYY-MM-DD');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const isPastDate = dateStr < todayStr;
    const durationMinutes =
      requestedDuration && requestedDuration >= 10 && requestedDuration <= 240
        ? requestedDuration
        : undefined;

    // Check sanctuary block right away in persistent fallback registry
    if (this.fallbackAvailability.blockedDates[dateStr]) {
      return {
        serviceId,
        date: dateStr,
        durationMinutes: durationMinutes || service.durationMinutes || 30,
        isBlocked: true,
        blockedReason: this.fallbackAvailability.blockedDates[dateStr] || 'Panditji is not accepting consultations on this date.',
        slots: [],
      };
    }

    try {
      // Check if date or recurring weekday is blocked in sanctuary registry
      const weekdayBlock = this.isWeekdayBlocked(dateStr);
      const blockedDate = await this.prisma.blockedDate.findUnique({
        where: { date: dateStr },
      });
      if (blockedDate || weekdayBlock.isBlocked) {
        const cleanReason = blockedDate
          ? decodeBlockedReason(blockedDate.reason).cleanReason
          : weekdayBlock.reason;
        return {
          serviceId,
          date: dateStr,
          durationMinutes: durationMinutes || service.durationMinutes || 30,
          isBlocked: true,
          blockedReason: cleanReason || 'Panditji is not accepting consultations on this date.',
          slots: [],
        };
      }

      // Query database-backed slots for this date
      let dbSlots = await this.prisma.appointmentSlot.findMany({
        where: {
          date: dateStr,
        },
        orderBy: { startTime: 'asc' },
      });

      let effectiveDuration: number =
        durationMinutes || (dbSlots.length > 0 ? dbSlots[0]?.durationMinutes : null) || this.getDefaultSlotDuration() || service.durationMinutes || 45;

      // Auto-seed missing standard slots into DB for persistence if date is not in past
      if (!isPastDate) {
        const defaultTimes = this.getDefaultSlotTimes();
        const existingTimes = new Set(dbSlots.map((s: any) => s.startTime));
        const missingCanonical = defaultTimes.filter((time) => !existingTimes.has(time));
        if (dbSlots.length === 0 || (missingCanonical.length > 0 && dbSlots.length <= 1)) {
          const slotsToSeed = dbSlots.length === 0 ? defaultTimes : missingCanonical;
          try {
            await this.prisma.appointmentSlot.createMany({
              data: slotsToSeed.map((time) => ({
                date: dateStr,
                startTime: time,
                durationMinutes: effectiveDuration,
                isPublished: true,
              })),
              skipDuplicates: true,
            });
            dbSlots = await this.prisma.appointmentSlot.findMany({
              where: { date: dateStr },
              orderBy: { startTime: 'asc' },
            });
          } catch (seedErr) {
            // Silently ignore duplicate conflicts during auto-seeding
          }
        }
      }

      // If still empty (e.g. past date or duplicate handling), create in-memory standard slots
      if (dbSlots.length === 0) {
        dbSlots = this.getDefaultSlotTimes().map((time, idx) => ({
          id: `slot-${idx}`,
          date: dateStr,
          startTime: time,
          durationMinutes: effectiveDuration,
          isPublished: true,
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        })) as any;
      }

      // Sort slot times chronologically (10:00 AM before 11:00 AM before 02:00 PM etc.)
      dbSlots = dbSlots.sort((a, b) => {
        const aMin = parseTimeToMinutes(a.startTime);
        const bMin = parseTimeToMinutes(b.startTime);
        return aMin - bMin;
      });

      // Fetch existing non-cancelled bookings for this date
      const existingBookings = await this.prisma.booking.findMany({
        where: {
          scheduledDate: dateStr,
          status: { notIn: ['CANCELLED', 'REJECTED'] },
        },
        select: {
          id: true,
          scheduledTime: true,
          durationMinutes: true,
          serviceType: true,
          astrologerId: true,
        },
      });

      const fallbackOnDate = this.fallbackBookings.filter(
        (b) => b.scheduledDate === dateStr && !['CANCELLED', 'REJECTED'].includes(b.status),
      );

      const allBookings = [
        ...existingBookings.map((b) => ({
          time: b.scheduledTime,
          duration: b.durationMinutes || 30,
        })),
        ...fallbackOnDate.map((b) => ({
          time: b.scheduledTime,
          duration: b.durationMinutes || 30,
        })),
      ];

      const bookedIntervals = allBookings
        .map((b) => {
          const start = parseTimeToMinutes(b.time);
          return start >= 0 ? { start, end: start + (b.duration || 30) } : null;
        })
        .filter((iv) => iv !== null);

      const bookedTimesExact = new Set(allBookings.map((b) => b.time));

      const slots = dbSlots.map((slot, idx) => {
        const time = slot.startTime;
        const slotStart = parseTimeToMinutes(time);
        const slotEnd = slotStart + (slot.durationMinutes || effectiveDuration);
        const isColliding =
          bookedTimesExact.has(time) ||
          bookedIntervals.some(
            (b) => Math.max(slotStart, b.start) < Math.min(slotEnd, b.end),
          );

        if (isPastDate) {
          return {
            id: slot.id || `slot-${idx}`,
            time,
            durationMinutes: slot.durationMinutes || effectiveDuration,
            isAvailable: false,
            isPublished: slot.isPublished ?? true,
            isBooked: isColliding,
            status: 'PAST',
            reason: 'Date is in the past',
          };
        }

        // 1. When admin unpublishes from dashboard: shown as Unavailable
        if (slot.isPublished === false) {
          return {
            id: slot.id || `slot-${idx}`,
            time,
            durationMinutes: slot.durationMinutes || effectiveDuration,
            isAvailable: false,
            isPublished: false,
            isBooked: isColliding,
            status: 'UNAVAILABLE',
            reason: 'Unavailable',
          };
        }

        // 2. When booked by someone else: shown as Reserved / Already Reserved
        if (isColliding) {
          return {
            id: slot.id || `slot-${idx}`,
            time,
            durationMinutes: slot.durationMinutes || effectiveDuration,
            isAvailable: false,
            isPublished: true,
            isBooked: true,
            status: 'RESERVED',
            reason: 'Already Reserved',
          };
        }

        // 3. Otherwise: Available
        return {
          id: slot.id || `slot-${idx}`,
          time,
          durationMinutes: slot.durationMinutes || effectiveDuration,
          isAvailable: true,
          isPublished: true,
          isBooked: false,
          status: 'AVAILABLE',
          reason: 'Available',
        };
      });

      return {
        serviceId,
        date: dateStr,
        durationMinutes: effectiveDuration,
        isBlocked: false,
        slots,
      };
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      // Graceful fallback if database is temporarily offline
      this.initFallbackAvailability();
      this.initFallbackBookings();

      const weekdayBlock = this.isWeekdayBlocked(dateStr);
      const isBlocked = Boolean(this.fallbackAvailability.blockedDates[dateStr]) || weekdayBlock.isBlocked;
      const blockedReason = this.fallbackAvailability.blockedDates[dateStr] || weekdayBlock.reason || null;

      if (isBlocked) {
        return {
          serviceId,
          date: dateStr,
          durationMinutes: durationMinutes || service.durationMinutes || 45,
          isBlocked: true,
          blockedReason: blockedReason || 'Panditji is not accepting consultations on this date.',
          slots: [],
        };
      }

      let fallbackSlots = this.fallbackAvailability.slots[dateStr];
      if (!fallbackSlots || fallbackSlots.length === 0) {
        fallbackSlots = this.getDefaultSlotTimes().map((t, idx) => ({
          id: `slot-${dateStr}-${idx}`,
          date: dateStr,
          startTime: t,
          durationMinutes: this.getDefaultSlotDuration(),
          isPublished: true,
          notes: null,
        }));
        this.fallbackAvailability.slots[dateStr] = fallbackSlots;
        this.saveFallbackAvailability();
      }

      const fallbackOnDate = this.fallbackBookings.filter(
        (b) => b.scheduledDate === dateStr && !['CANCELLED', 'REJECTED'].includes(b.status),
      );
      const bookedIntervals = fallbackOnDate
        .map((b) => {
          const start = parseTimeToMinutes(b.scheduledTime);
          return start >= 0 ? { start, end: start + (b.durationMinutes || 45) } : null;
        })
        .filter((iv) => iv !== null);
      const bookedTimesExact = new Set(fallbackOnDate.map((b) => b.scheduledTime));

      const effectiveDuration = durationMinutes || service.durationMinutes || 45;

      const sortedFallbackSlots = [...fallbackSlots].sort(
        (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime),
      );

      return {
        serviceId,
        date: dateStr,
        durationMinutes: effectiveDuration,
        isBlocked: false,
        slots: sortedFallbackSlots.map((slot, idx) => {
          const time = slot.startTime;
          const slotStart = parseTimeToMinutes(time);
          const slotEnd = slotStart + (slot.durationMinutes || effectiveDuration);
          const isColliding =
            bookedTimesExact.has(time) ||
            bookedIntervals.some((b) => Math.max(slotStart, b.start) < Math.min(slotEnd, b.end));

          if (isPastDate) {
            return {
              id: slot.id || `slot-fallback-${idx}`,
              time,
              durationMinutes: slot.durationMinutes || effectiveDuration,
              isAvailable: false,
              isPublished: slot.isPublished ?? true,
              isBooked: isColliding,
              status: 'PAST',
              reason: 'Date is in the past',
            };
          }

          if (slot.isPublished === false) {
            return {
              id: slot.id || `slot-fallback-${idx}`,
              time,
              durationMinutes: slot.durationMinutes || effectiveDuration,
              isAvailable: false,
              isPublished: false,
              isBooked: isColliding,
              status: 'UNAVAILABLE',
              reason: 'Unavailable',
            };
          }

          if (isColliding) {
            return {
              id: slot.id || `slot-fallback-${idx}`,
              time,
              durationMinutes: slot.durationMinutes || effectiveDuration,
              isAvailable: false,
              isPublished: true,
              isBooked: true,
              status: 'RESERVED',
              reason: 'Already Reserved',
            };
          }

          return {
            id: slot.id || `slot-fallback-${idx}`,
            time,
            durationMinutes: slot.durationMinutes || effectiveDuration,
            isAvailable: true,
            isPublished: true,
            isBooked: false,
            status: 'AVAILABLE',
            reason: 'Available',
          };
        }),
      };
    }
  }

  /**
   * Ensure default Lead Astrologer exists in PostgreSQL for relational integrity.
   */
  private async getOrCreateLeadAstrologer() {
    let astrologer = await this.prisma.astrologer.findFirst({
      where: { name: { contains: 'Vishal Dubey' } },
    });

    if (!astrologer) {
      astrologer = await this.prisma.astrologer.create({
        data: {
          name: 'Dr. Pandit Vishal Dubey',
          title: 'PhD in Vedic Astrology & Certified Hypnotherapist',
          experienceYears: 24,
          specialties: [
            'Vedic Astrology',
            'Kundli Analysis',
            'Career & Wealth Guidance',
            'Matchmaking',
            'Planetary Dosha Rectification',
          ],
          languages: ['Hindi', 'English', 'Sanskrit'],
          rating: 5.0,
          reviewCount: 1420,
          pricePerMinute: 70,
          availability: 'Available',
          imageUrl: '/dr_vishal_dubey.jpg',
          bio: 'Gold Medalist Acharya with 24+ years experience in planetary dosha rectification, Vedic Kundli, and divine guidance.',
        },
      });
    }

    return astrologer;
  }

  /**
   * Book an appointment with database transaction and concurrency double-booking prevention.
   */
  async bookAppointment(actor: JwtPayload, dto: BookAppointmentDto, ipAddress?: string) {
    this.initFallbackBookings();
    this.initFallbackAvailability();
    // 1. Validate canonical service definition (price is derived server-side only)
    const service = this.getServiceById(dto.serviceId);
    const bookingDuration = dto.durationMinutes || service.durationMinutes || 30;

    // 2. Validate appointment date and time slot
    dto.scheduledDate = normalizeDateStr(dto.scheduledDate);
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dto.scheduledDate)) {
      throw new BadRequestException('Scheduled date must be in YYYY-MM-DD format.');
    }
    const todayStr = new Date().toISOString().split('T')[0];
    if (dto.scheduledDate < todayStr) {
      throw new BadRequestException('Appointment date cannot be in the past.');
    }

    // Check sanctuary block right away!
    if (this.fallbackAvailability.blockedDates[dto.scheduledDate]) {
      const reason = this.fallbackAvailability.blockedDates[dto.scheduledDate];
      throw new BadRequestException(
        `Panditji is not accepting consultations on ${dto.scheduledDate}: ${reason || 'Sanctuary Closed / Holiday'}`,
      );
    }

    // Check if slot on date was unpublished
    const fallbackSlotsForDate = this.fallbackAvailability.slots[dto.scheduledDate];
    if (fallbackSlotsForDate) {
      const slot = fallbackSlotsForDate.find((s) => s.startTime === dto.scheduledTime);
      if (slot && slot.isPublished === false) {
        throw new BadRequestException(
          `The requested time slot (${dto.scheduledTime}) on ${dto.scheduledDate} is currently unavailable.`,
        );
      }
    }

    // 3. Validate contact phone and customer name
    const rawPhone = (dto.customerPhone || dto.contactPhone || '').trim();
    if (!rawPhone) {
      throw new BadRequestException('Valid contact phone number is required.');
    }
    const normalizedPhone = normalizePhoneNumber(rawPhone);
    if (!isValidE164(normalizedPhone)) {
      throw new BadRequestException(
        'Please enter a valid 10-digit mobile or international E.164 phone number.',
      );
    }
    if (normalizedPhone === '+919876543210') {
      throw new BadRequestException(
        'Dummy contact number is not allowed. Please enter your authentic contact number.',
      );
    }

    const isBookingForSomeoneElse = Boolean(dto.isBookingForSomeoneElse);
    let customerName = (dto.customerName || '').trim();
    if (!customerName) {
      if (isBookingForSomeoneElse) {
        throw new BadRequestException('Customer name is required when booking for someone else.');
      }
    } else {
      if (customerName.length < 2) {
        throw new BadRequestException('Customer name must be at least 2 characters long.');
      }
      if (customerName.length > 100) {
        throw new BadRequestException('Customer name cannot exceed 100 characters.');
      }
      if (/^[0-9]+$/.test(customerName)) {
        throw new BadRequestException('Customer name cannot consist solely of numbers.');
      }
    }

    // 4. Try database booking first
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: actor.sub },
        select: { id: true, name: true, email: true, phone: true, status: true },
      });

      if (!user) {
        throw new NotFoundException('Authenticated user account was not found.');
      }
      if (user.status === 'SUSPENDED') {
        throw new ForbiddenException('Suspended accounts cannot book consultations.');
      }

      if (!customerName) {
        customerName = (user.name || actor.name || 'Devotee').trim();
      }

      // Check if date or recurring weekday is blocked in sanctuary registry
      const weekdayBlock = this.isWeekdayBlocked(dto.scheduledDate);
      const blockedDate = await this.prisma.blockedDate.findUnique({
        where: { date: dto.scheduledDate },
      });
      if (blockedDate || weekdayBlock.isBlocked) {
        throw new BadRequestException(
          `Panditji is not accepting consultations on ${dto.scheduledDate}: ${blockedDate?.reason || weekdayBlock.reason || 'Sanctuary Closed'}`,
        );
      }

      // Verify database-backed appointment slot exists and is published
      let slot = await this.prisma.appointmentSlot.findUnique({
        where: {
          date_startTime: {
            date: dto.scheduledDate,
            startTime: dto.scheduledTime,
          },
        },
      });

      // If slot record does not exist yet but is a standard time slot, auto-create it in DB
      if (!slot && this.getDefaultSlotTimes().includes(dto.scheduledTime)) {
        slot = await this.prisma.appointmentSlot.create({
          data: {
            date: dto.scheduledDate,
            startTime: dto.scheduledTime,
            durationMinutes: this.getDefaultSlotDuration(),
            isPublished: true,
          },
        });
      }

      if (!slot || !slot.isPublished) {
        throw new BadRequestException(
          `The requested time slot (${dto.scheduledTime}) on ${dto.scheduledDate} is not available for booking.`,
        );
      }

      // 5. Ensure lead astrologer exists
      const astrologer = await this.getOrCreateLeadAstrologer();

      // 6. Execute atomic booking within Serializable transaction to prevent concurrent double-booking
      const booking = await this.prisma.$transaction(
        async (tx) => {
          // Query inside transaction to check slot collision
          const existingSlot = await tx.booking.findFirst({
            where: {
              astrologerId: astrologer.id,
              scheduledDate: dto.scheduledDate,
              scheduledTime: dto.scheduledTime,
              status: { notIn: ['CANCELLED', 'REJECTED'] },
            },
          });

          if (existingSlot) {
            throw new ConflictException(
              `The time slot on ${dto.scheduledDate} at ${dto.scheduledTime} has just been reserved. Please select another slot.`,
            );
          }

          const isWalletPayment = dto.paymentMethod === 'WALLET';
          const initialStatus = isWalletPayment || service.priceNumber === 0 ? 'CONFIRMED' : 'PENDING';
          const mode = dto.consultationType || 'video';
          const formattedNotes = [
            `Service: ${service.title}`,
            `Mode: ${mode.toUpperCase()}`,
            `Customer: ${customerName}`,
            `Contact: ${normalizedPhone}`,
            isBookingForSomeoneElse ? `Booked for someone else by account owner: ${user.name || user.email}` : null,
            isWalletPayment ? 'Payment: WALLET_PAID' : null,
            `Extension Rate: ₹50/min`,
            dto.notes ? `Seeker Notes: ${dto.notes.trim()}` : null,
          ]
            .filter(Boolean)
            .join(' | ');

          let payer: any = null;
          const cost = service.priceNumber;
          if (dto.paymentMethod === 'WALLET') {
            payer = await tx.user.findUnique({
              where: { id: user.id },
              select: { id: true, walletBalance: true },
            });
            if (!payer || Number(payer.walletBalance || 0) < cost) {
              throw new BadRequestException(
                `Insufficient wallet balance (₹${payer?.walletBalance || 0}). Required: ₹${cost}`,
              );
            }
            await tx.user.update({
              where: { id: user.id },
              data: { walletBalance: { decrement: cost } },
              select: { walletBalance: true },
            });
          }

          const sequenceNum = await this.getNextDbSequence(tx);
          const bookingId = randomUUID();
          const bookingRef = buildBookingRef(bookingId, service.id, sequenceNum);

          const newBooking = await tx.booking.create({
            data: {
              id: bookingId,
              bookingRef,
              userId: user.id,
              astrologerId: astrologer.id,
              serviceType: service.id,
              scheduledDate: dto.scheduledDate,
              scheduledTime: dto.scheduledTime,
              durationMinutes: bookingDuration,
              totalCost: service.priceNumber,
              status: initialStatus,
              notes: formattedNotes,
              customerName,
              customerPhone: normalizedPhone,
              isBookingForSomeoneElse,
            },
            include: {
              astrologer: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          });

          if (dto.paymentMethod === 'WALLET') {
            await tx.walletTransaction.create({
              data: {
                userId: user.id,
                type: 'DEBIT',
                amount: service.priceNumber,
                balanceAfter: Math.max(0, Number(payer?.walletBalance || 0) - cost),
                description: `Consultation reservation: ${service.title}`,
                reference: `BOOKING_${newBooking.id}`,
              },
            });
          }

          // Update user phone if previously missing and NOT booking for someone else
          if (!user.phone && normalizedPhone && !isBookingForSomeoneElse) {
            await tx.user.update({
              where: { id: user.id },
              data: { phone: normalizedPhone },
            });
          }

          return newBooking;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      const meetLink = this.globalMeetingLink || formatGoogleMeetLink(booking.id);

      // Asynchronously trigger confirmation email with meeting link
      if (user.email) {
        this.emailService?.sendConsultationConfirmation?.({
            seekerEmail: user.email,
            seekerName: customerName,
            serviceTitle: service.title,
            astrologerName: astrologer.name,
            scheduledDate: booking.scheduledDate,
            scheduledTime: booking.scheduledTime,
            meetLink,
            price: service.priceNumber,
          })
          .catch((err) => {
            // Gracefully log without failing booking
          });
      }

      // 7. Append security audit log
      await this.prisma.auditLog.create({
        data: {
          action: 'BOOKING_CREATED',
          actorId: user.id,
          actorEmail: user.email,
          targetId: booking.id,
          details: {
            serviceId: service.id,
            serviceTitle: service.title,
            scheduledDate: dto.scheduledDate,
            scheduledTime: dto.scheduledTime,
            price: service.priceNumber,
            contactPhone: normalizedPhone,
            customerName,
            isBookingForSomeoneElse,
            meetLink,
          },
          ipAddress: ipAddress || null,
        },
      });

      this.eventsService?.emitBookingChanged({
        action: 'CREATED',
        bookingId: booking.id,
        userId: user.id,
        booking: {
          id: booking.id,
          bookingRef: (booking as any).bookingRef || null,
          userId: user.id,
          serviceId: service.id,
          serviceTitle: service.title,
          scheduledDate: booking.scheduledDate,
          scheduledTime: booking.scheduledTime,
          status: booking.status,
          customerName,
          meetLink,
        },
      });
      this.eventsService?.emitSlotsChanged({
        action: 'UPDATED',
        date: dto.scheduledDate,
        serviceId: service.id,
      });
      this.eventsService?.emitDashboardStatsChanged();

      return {
        success: true,
        message: 'Consultation appointment booked successfully!',
        booking: {
          id: booking.id,
          bookingRef: (booking as any).bookingRef || null,
          userId: user.id,
          serviceId: service.id,
          serviceTitle: service.title,
          servicePrice: service.price,
          scheduledDate: booking.scheduledDate,
          scheduledTime: booking.scheduledTime,
          status: booking.status,
          durationMinutes: booking.durationMinutes,
          totalCost: booking.totalCost,
          createdAt: booking.createdAt,
          contactPhone: normalizedPhone,
          customerName,
          customerPhone: normalizedPhone,
          isBookingForSomeoneElse,
          meetLink,
          astrologer: {
            id: astrologer.id,
            name: astrologer.name,
            title: astrologer.title,
            image: astrologer.imageUrl,
          },
          customer: {
            id: user.id,
            name: customerName,
            email: user.email,
            phone: normalizedPhone,
            accountOwnerName: user.name,
            accountOwnerEmail: user.email,
            accountOwnerPhone: user.phone,
            isBookingForSomeoneElse,
          },
        },
      };
    } catch (err: any) {
      if (
        err instanceof NotFoundException ||
        err instanceof ForbiddenException ||
        err instanceof BadRequestException ||
        err instanceof ConflictException
      ) {
        throw err;
      }

      this.logger.warn(`Database unreachable during appointment booking (${err.message}). Using persistent appointments.json fallback.`);
      return this.bookAppointmentFallback(actor, dto, service, normalizedPhone);
    }
  }

  private bookAppointmentFallback(
    actor: JwtPayload,
    dto: BookAppointmentDto,
    service: ServiceCatalogueItem,
    normalizedPhone: string,
  ) {
    this.initFallbackBookings();
    this.initFallbackAvailability();

    if (this.fallbackAvailability.blockedDates[dto.scheduledDate]) {
      throw new BadRequestException(
        `Panditji is not accepting consultations on ${dto.scheduledDate}: ${this.fallbackAvailability.blockedDates[dto.scheduledDate]}`,
      );
    }

    const fallbackSlotsForDate = this.fallbackAvailability.slots[dto.scheduledDate];
    if (fallbackSlotsForDate) {
      const slot = fallbackSlotsForDate.find((s) => s.startTime === dto.scheduledTime);
      if (slot && slot.isPublished === false) {
        throw new BadRequestException(
          `The requested time slot (${dto.scheduledTime}) on ${dto.scheduledDate} is currently unavailable.`,
        );
      }
    }

    const collision = this.fallbackBookings.find(
      (b) =>
        b.scheduledDate === dto.scheduledDate &&
        b.scheduledTime === dto.scheduledTime &&
        !['CANCELLED', 'REJECTED'].includes(b.status),
    );

    if (collision) {
      throw new ConflictException(
        `The time slot on ${dto.scheduledDate} at ${dto.scheduledTime} has just been reserved. Please select another slot.`,
      );
    }

    const bookingId = `AVD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const meetLink = this.globalMeetingLink || formatGoogleMeetLink(bookingId);
    const now = new Date().toISOString();
    const customerName = dto.customerName?.trim() || actor.name || 'Devotee';
    const customerEmail = actor.email;

    const isBookingForSomeoneElse = Boolean(dto.isBookingForSomeoneElse);
    const sequenceNum = this.getNextFallbackSequence();
    const bookingRef = buildBookingRef(bookingId, service.id, sequenceNum);

    const newBooking = {
      id: bookingId,
      bookingRef,
      userId: actor.sub,
      astrologerId: 'ast-vishal-dubey',
      serviceType: service.id,
      scheduledDate: dto.scheduledDate,
      scheduledTime: dto.scheduledTime,
      durationMinutes: service.durationMinutes || 45,
      totalCost: service.priceNumber,
      status: dto.paymentMethod === 'WALLET' || service.priceNumber === 0 ? 'CONFIRMED' : 'PENDING',
      notes: [
        `Service: ${service.title}`,
        `Mode: ${(dto.consultationType || 'video').toUpperCase()}`,
        `Customer: ${customerName}`,
        `Contact: ${normalizedPhone}`,
        isBookingForSomeoneElse ? `Booked for someone else by account owner: ${actor.name || actor.email}` : null,
        `Extension Rate: ₹50/min`,
        dto.notes ? `Seeker Notes: ${dto.notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join(' | '),
      contactPhone: normalizedPhone,
      customerName,
      customerPhone: normalizedPhone,
      isBookingForSomeoneElse,
      meetLink,
      createdAt: now,
      updatedAt: now,
      customerEmail,
    };

    this.fallbackBookings.unshift(newBooking);
    this.saveFallbackBookings();

    if (customerEmail) {
      this.emailService?.sendConsultationConfirmation?.({
          seekerEmail: customerEmail,
          seekerName: customerName,
          serviceTitle: service.title,
          astrologerName: 'Dr. Pandit Vishal Dubey',
          scheduledDate: newBooking.scheduledDate,
          scheduledTime: newBooking.scheduledTime,
          meetLink,
          price: service.priceNumber,
        })
        .catch(() => {});
    }

    this.eventsService?.emitBookingChanged({
      action: 'CREATED',
      bookingId: newBooking.id,
      userId: actor.sub,
      booking: newBooking,
    });
    this.eventsService?.emitSlotsChanged({
      action: 'UPDATED',
      date: dto.scheduledDate,
      serviceId: service.id,
    });
    this.eventsService?.emitDashboardStatsChanged();

    return {
      success: true,
      message: 'Consultation appointment booked successfully!',
      booking: {
        id: newBooking.id,
        bookingRef: newBooking.bookingRef,
        serviceId: service.id,
        serviceTitle: service.title,
        servicePrice: service.price,
        scheduledDate: newBooking.scheduledDate,
        scheduledTime: newBooking.scheduledTime,
        status: newBooking.status,
        durationMinutes: newBooking.durationMinutes,
        totalCost: newBooking.totalCost,
        createdAt: newBooking.createdAt,
        contactPhone: normalizedPhone,
        customerName,
        customerPhone: normalizedPhone,
        isBookingForSomeoneElse,
        meetLink,
        astrologer: {
          id: 'ast-vishal-dubey',
          name: 'Dr. Pandit Vishal Dubey',
          title: 'PhD in Vedic Astrology & Certified Hypnotherapist',
          image: '/dr_vishal_dubey.jpg',
        },
        customer: {
          id: actor.sub,
          name: customerName,
          email: customerEmail,
          phone: normalizedPhone,
          accountOwnerName: actor.name,
          accountOwnerEmail: actor.email,
          isBookingForSomeoneElse,
        },
      },
    };
  }

  /**
   * Helper to format booking objects consistently with structured payment info and custom meeting URLs.
   */
  private formatBookingPayload(b: any, userObj?: any, astrologerObj?: any) {
    const service =
      this.servicesCatalogue.find((s) => s.id === b.serviceType) ||
      SERVICES_CATALOGUE.find((s) => s.id === b.serviceType);
    const extractedFromNotes = b.notes ? b.notes.match(/MeetLink:\s*(https?:\/\/[^\s|]+)/i)?.[1]?.trim() : null;
    const explicitMeetLink =
      b.meetLink && b.meetLink.trim() && b.meetLink.trim() !== DEFAULT_GURUJI_MEET_LINK
        ? b.meetLink.trim()
        : null;
    const meetLink =
      explicitMeetLink ||
      (extractedFromNotes && !LEGACY_INVALID_MEET_LINKS.has(extractedFromNotes) ? extractedFromNotes : null) ||
      this.globalMeetingLink ||
      extractMeetingLink(b.notes, b.id);
    const customerName = b.customerName || userObj?.name || 'Customer';
    const customerPhone = b.customerPhone || userObj?.phone || b.contactPhone;
    const isWalletPayment = Boolean(b.notes?.includes('Paid via WALLET') || b.notes?.includes('Payment: WALLET_PAID'));
    const isVerifiedManual = Boolean(b.notes?.includes('Payment Verified:'));
    const hasRefund = Boolean(b.notes?.includes('REFUND_BOOKING_'));
    const paymentStatus =
      b.status === 'CONFIRMED' || b.status === 'COMPLETED'
        ? 'PAID'
        : b.status === 'CANCELLED' || b.status === 'REJECTED'
        ? hasRefund || isWalletPayment
          ? 'REFUNDED'
          : 'CANCELLED_UNPAID'
        : 'UNPAID';
    const paymentMethod = isWalletPayment
      ? 'WALLET'
      : isVerifiedManual
      ? 'VERIFIED_OFFLINE'
      : b.totalCost === 0
      ? 'COMPLIMENTARY'
      : 'PENDING_PAYMENT';

    const rawSuggestion = b.notes?.match(/GurujiSuggestion:\s*([^|]+)/i)?.[1]?.trim() || null;
    const gurujiSuggestion = rawSuggestion ? rawSuggestion.replace(/\s*;;\s*/g, '\n') : null;
    const rawMantra = b.notes?.match(/RecommendedMantra:\s*([^|]+)/i)?.[1]?.trim() || null;
    const recommendedMantra = rawMantra ? rawMantra.replace(/\s*;;\s*/g, '\n') : null;

    return {
      id: b.id,
      bookingRef: b.bookingRef || null,
      serviceId: b.serviceType,
      serviceTitle: service ? service.title : b.serviceType,
      serviceDesc: service?.desc,
      serviceImage: service ? service.image : '/services/consultation.jpg',
      servicePrice: service ? service.price : `₹${b.totalCost}`,
      pandit: service ? service.pandit : astrologerObj?.name || 'Dr. Pandit Vishal Dubey',
      scheduledDate: b.scheduledDate,
      scheduledTime: b.scheduledTime,
      durationMinutes: b.durationMinutes,
      totalCost: b.totalCost,
      status: b.status,
      notes: b.notes,
      gurujiSuggestion,
      recommendedMantra,
      customerName,
      customerPhone,
      isBookingForSomeoneElse: b.isBookingForSomeoneElse || false,
      accountOwnerName: userObj?.name,
      accountOwnerEmail: userObj?.email,
      accountOwnerPhone: userObj?.phone,
      meetLink,
      payment: {
        status: paymentStatus,
        method: paymentMethod,
        totalCost: b.totalCost,
        isWalletPayment,
        isVerifiedManual,
        hasRefund,
      },
      createdAt: b.createdAt,
      astrologer: astrologerObj || {
        id: 'ast-vishal-dubey',
        name: 'Dr. Pandit Vishal Dubey',
        title: 'PhD in Vedic Astrology',
        imageUrl: '/dr_vishal_dubey.jpg',
      },
      customer: {
        id: userObj?.id || b.userId,
        name: customerName,
        email: userObj?.email || b.customerEmail,
        phone: customerPhone,
        accountOwnerName: userObj?.name,
        accountOwnerEmail: userObj?.email,
        accountOwnerPhone: userObj?.phone,
        isBookingForSomeoneElse: b.isBookingForSomeoneElse || false,
      },
    };
  }

  /**
   * Return customer's own bookings only with database-level pagination.
   */
  async getCustomerBookings(userId: string, query?: CustomerBookingsQueryDto) {
    const currentPage = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const skip = (currentPage - 1) * limit;
    this.initFallbackBookings();

    try {
      const dbBookings = await this.prisma.booking.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          astrologer: {
            select: {
              id: true,
              name: true,
              title: true,
              imageUrl: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      const formattedDb = dbBookings.map((b) => this.formatBookingPayload(b, b.user, b.astrologer));
      const seenIds = new Set(formattedDb.map((b) => b.id));
      const userFallback = this.fallbackBookings
        .filter((b) => b.userId === userId && !seenIds.has(b.id))
        .map((b) =>
          this.formatBookingPayload(
            b,
            { id: b.userId, name: b.customerName, email: b.customerEmail, phone: b.customerPhone },
            b.astrologer,
          ),
        );

      const combined = [...formattedDb, ...userFallback].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
      );

      const totalRecords = combined.length;
      const paged = combined.slice(skip, skip + limit);
      const totalPages = totalRecords > 0 ? Math.ceil(totalRecords / limit) : 0;

      return {
        bookings: paged,
        totalRecords,
        totalPages,
        currentPage,
        limit,
        hasNextPage: totalPages > 0 && currentPage < totalPages,
        hasPreviousPage: currentPage > 1 && totalPages > 0,
      };
    } catch (err: any) {
      // Fallback to in-memory/JSON store
      const userFallback = this.fallbackBookings.filter((b) => b.userId === userId);
      const totalRecords = userFallback.length;
      const totalPages = totalRecords > 0 ? Math.ceil(totalRecords / limit) : 0;
      const pagedFallback = userFallback.slice(skip, skip + limit);
      const formatted = pagedFallback.map((b) =>
        this.formatBookingPayload(b, { id: b.userId, email: b.customerEmail, phone: b.customerPhone }, b.astrologer),
      );

      return {
        bookings: formatted,
        totalRecords,
        totalPages,
        currentPage,
        limit,
        hasNextPage: totalPages > 0 && currentPage < totalPages,
        hasPreviousPage: currentPage > 1 && totalPages > 0,
      };
    }
  }

  /**
   * Return single booking detail, enforcing customer privacy.
   */
  async joinBooking(actor: JwtPayload, bookingId: string) {
    const booking = await this.getBookingById(actor, bookingId);
    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    const scheduledDate: string = (booking as any).scheduledDate || '';
    const scheduledTime: string = (booking as any).scheduledTime || '';
    const serviceId: string = (booking as any).serviceType || (booking as any).serviceId || '';
    const service = this.getServiceById(serviceId);
    const durationMinutes = Number((booking as any).durationMinutes || service?.durationMinutes || 30);

    const dateMatch = scheduledDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const timeMatch = scheduledTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!dateMatch || !timeMatch) {
      throw new ForbiddenException('Join window is not open for this consultation.');
    }

    const year = parseInt(dateMatch[1], 10);
    const month = parseInt(dateMatch[2], 10);
    const day = parseInt(dateMatch[3], 10);
    let hours = parseInt(timeMatch[1], 10);
    const minutes = parseInt(timeMatch[2], 10);
    const period = (timeMatch[3] || '').toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
    const startMs = Date.UTC(year, month - 1, day, hours, minutes, 0, 0) - IST_OFFSET_MS;
    const unlockMinutes = this.joinWindowConfig.unlockMinutesBefore ?? 5;
    const windowStartMs = startMs - unlockMinutes * 60 * 1000;
    const windowEndMs = startMs + Math.max(15, durationMinutes) * 60 * 1000;
    const nowMs = Date.now();

    if (nowMs > windowEndMs) {
      throw new ForbiddenException('This consultation session has already ended.');
    }
    if (this.joinWindowConfig.lockEnabled && nowMs < windowStartMs) {
      throw new ForbiddenException(
        `Join opens ${unlockMinutes} minute${unlockMinutes === 1 ? '' : 's'} before your scheduled slot.`,
      );
    }

    const extractedFromNotes = (booking as any).notes
      ? (booking as any).notes.match(/MeetLink:\s*(https?:\/\/[^\s|]+)/i)?.[1]?.trim()
      : null;
    const explicitBookingLink =
      (booking as any).meetLink &&
      (booking as any).meetLink.trim() &&
      (booking as any).meetLink.trim() !== DEFAULT_GURUJI_MEET_LINK
        ? (booking as any).meetLink.trim()
        : null;
    const rawLink =
      explicitBookingLink ||
      (extractedFromNotes && !LEGACY_INVALID_MEET_LINKS.has(extractedFromNotes) ? extractedFromNotes : null) ||
      this.globalMeetingLink;
    const meetLink = formatGoogleMeetLink(rawLink);
    return { meetLink };
  }

  async getBookingById(actor: JwtPayload, bookingId: string) {
    try {
      const booking = await (this.prisma as any).booking.findFirst({
        where: {
          OR: [
            { id: bookingId },
            { bookingRef: bookingId },
          ],
        },
        include: {
          astrologer: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      if (!booking) {
        this.initFallbackBookings();
        const fb = this.fallbackBookings.find((item) => item.id === bookingId || item.bookingRef === bookingId);
        if (fb) {
          const isAdmin = actor.role === 'ADMIN' || actor.role === 'SUPERADMIN';
          if (!isAdmin && fb.userId !== actor.sub) {
            throw new ForbiddenException('You are not authorized to view another customer’s booking.');
          }
          return this.formatBookingPayload(
            fb,
            { id: fb.userId, name: fb.customerName, email: fb.customerEmail, phone: fb.customerPhone },
            fb.astrologer,
          );
        }
        throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
      }

      const isAdmin = actor.role === 'ADMIN' || actor.role === 'SUPERADMIN';
      if (!isAdmin && booking.userId !== actor.sub) {
        throw new ForbiddenException('You are not authorized to view another customer’s booking.');
      }

      return this.formatBookingPayload(booking, booking.user, booking.astrologer);
    } catch (err: any) {
      if (err instanceof NotFoundException || err instanceof ForbiddenException) {
        throw err;
      }

      this.initFallbackBookings();
      const b = this.fallbackBookings.find((item) => item.id === bookingId || item.bookingRef === bookingId);
      if (!b) {
        throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
      }

      const isAdmin = actor.role === 'ADMIN' || actor.role === 'SUPERADMIN';
      if (!isAdmin && b.userId !== actor.sub) {
        throw new ForbiddenException('You are not authorized to view another customer’s booking.');
      }

      return this.formatBookingPayload(b, { id: b.userId, email: b.customerEmail, phone: b.customerPhone }, b.astrologer);
    }
  }

  /**
   * Admin booking list with filtering, searching, and pagination.
   */
  async listAdminBookings(query: ListBookingsQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    let totalCount = 0;
    let formattedBookings: any[] = [];

    try {
      const where: Prisma.BookingWhereInput = {};

      if (query.status && query.status !== 'ALL') {
        where.status = query.status.toUpperCase();
      }

      if (query.serviceId && query.serviceId !== 'ALL') {
        where.serviceType = query.serviceId;
      }

      if (query.date) {
        where.scheduledDate = query.date;
      }

      if (query.search && query.search.trim()) {
        const search = query.search.trim();
        where.OR = [
          { id: { contains: search, mode: 'insensitive' } },
          { customerName: { contains: search, mode: 'insensitive' } },
          { customerPhone: { contains: search, mode: 'insensitive' } },
          { user: { name: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
          { user: { phone: { contains: search, mode: 'insensitive' } } },
          { notes: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [dbCount, dbBookings] = await Promise.all([
        this.prisma.booking.count({ where }),
        this.prisma.booking.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            astrologer: {
              select: {
                id: true,
                name: true,
                title: true,
              },
            },
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        }),
      ]);

      if (dbCount > 0) {
        totalCount = dbCount;
        formattedBookings = dbBookings.map((b) =>
          this.formatBookingPayload(b, b.user, b.astrologer),
        );
        return {
          totalCount,
          totalPages: Math.ceil(totalCount / limit) || 1,
          page,
          limit,
          bookings: formattedBookings,
        };
      }
    } catch (err: any) {
      this.logger.warn(`Prisma booking lookup failed (${err.message}). Using fallback bookings.`);
    }

    // If database returned 0 or was unreachable, serve from this.fallbackBookings (appointments.json)
    this.initFallbackBookings();
    let extraFallback = [...this.fallbackBookings];

    if (query.status && query.status !== 'ALL') {
      const targetStatus = query.status.toUpperCase();
      extraFallback = extraFallback.filter(
        (b) => (b.status || 'PENDING').toUpperCase() === targetStatus,
      );
    }

    if (query.serviceId && query.serviceId !== 'ALL') {
      extraFallback = extraFallback.filter((b) => b.serviceType === query.serviceId);
    }

    if (query.date) {
      extraFallback = extraFallback.filter((b) => b.scheduledDate === query.date);
    }

    if (query.search && query.search.trim()) {
      const s = query.search.trim().toLowerCase();
      extraFallback = extraFallback.filter(
        (b) =>
          (b.bookingRef && b.bookingRef.toLowerCase().includes(s)) ||
          (b.id && b.id.toLowerCase().includes(s)) ||
          (b.customerName && b.customerName.toLowerCase().includes(s)) ||
          (b.customerPhone && b.customerPhone.toLowerCase().includes(s)) ||
          (b.contactPhone && b.contactPhone.toLowerCase().includes(s)) ||
          (b.customerEmail && b.customerEmail.toLowerCase().includes(s)) ||
          (b.notes && b.notes.toLowerCase().includes(s)),
      );
    }

    totalCount = extraFallback.length;
    const paged = extraFallback.slice(skip, skip + limit);
    formattedBookings = paged.map((b) =>
      this.formatBookingPayload(
        b,
        { id: b.userId, name: b.customerName, email: b.customerEmail, phone: b.customerPhone || b.contactPhone },
        b.astrologer,
      ),
    );

    return {
      totalCount,
      totalPages: Math.ceil(totalCount / limit) || 1,
      page,
      limit,
      bookings: formattedBookings,
    };
  }

  /**
   * Update booking status enforcing valid lifecycle transitions.
   */
  async updateBookingStatus(
    actor: JwtPayload,
    bookingId: string,
    dto: UpdateBookingStatusDto,
    ipAddress?: string,
  ) {
    let booking = null;
    try {
      booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: { user: true },
      });
    } catch (e) {
      booking = null;
    }

    if (!booking) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        const currentStatus = (fb.status || 'PENDING').toUpperCase();
        const targetStatus = dto.status.toUpperCase();

        const isCompletedSuggestionUpdate =
          currentStatus === 'COMPLETED' &&
          targetStatus === 'COMPLETED' &&
          Boolean(dto.suggestionNotes?.trim() || dto.notes?.trim() || dto.recommendedMantra?.trim());

        const validTransitions: Record<string, string[]> = {
          PENDING_PAYMENT: ['APPROVED', 'CONFIRMED', 'CANCELLED', 'REJECTED'],
          PENDING: ['APPROVED', 'PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'REJECTED'],
          APPROVED: ['PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED'],
          CONFIRMED: ['COMPLETED', 'CANCELLED', 'REJECTED'],
          CANCELLED: ['REJECTED', 'PENDING'],
          REJECTED: ['CANCELLED', 'PENDING'],
        };
        const allowed = validTransitions[currentStatus] || [];
        if (!isCompletedSuggestionUpdate && !allowed.includes(targetStatus)) {
          throw new BadRequestException(
            `Invalid status transition from "${currentStatus}" to "${targetStatus}". Allowed: ${allowed.join(', ')}`,
          );
        }

        fb.status = targetStatus;
        const noteSegments: string[] = [];
        if (dto.notes?.trim() && !(dto.suggestionNotes?.trim() && dto.notes.trim().startsWith('GurujiSuggestion:'))) {
          noteSegments.push(`Status (${targetStatus}): ${dto.notes.trim().replace(/\|/g, '•')}`);
        }
        if (dto.suggestionNotes?.trim()) {
          noteSegments.push(
            `GurujiSuggestion: ${dto.suggestionNotes.trim().replace(/\|/g, '•').replace(/\r?\n+/g, ' ;; ')}`,
          );
        }
        if (dto.recommendedMantra?.trim()) {
          noteSegments.push(
            `RecommendedMantra: ${dto.recommendedMantra.trim().replace(/\|/g, '•').replace(/\r?\n+/g, ' ;; ')}`,
          );
        }
        if (noteSegments.length > 0) {
          const cleanedBase = (fb.notes || '')
            .split('|')
            .map((s: string) => s.trim())
            .filter(
              (s: string) =>
                s &&
                !(dto.suggestionNotes?.trim() && /^GurujiSuggestion:/i.test(s)) &&
                !(dto.recommendedMantra?.trim() && /^RecommendedMantra:/i.test(s)),
            )
            .join(' | ');
          fb.notes = `${cleanedBase ? cleanedBase + ' | ' : ''}${noteSegments.join(' | ')}`;
        }
        this.saveFallbackBookings();
        this.eventsService?.emitBookingChanged({
          action: targetStatus as any,
          bookingId: fb.id,
          userId: fb.userId || fb.customerEmail,
          booking: this.formatBookingPayload(fb),
        });
        this.eventsService?.emitSlotsChanged({
          date: fb.scheduledDate,
          serviceId: fb.serviceType,
        });
        this.eventsService?.emitDashboardStatsChanged();

        return {
          message: `Booking status successfully updated to ${targetStatus}.`,
          booking: this.formatBookingPayload(fb),
        };
      }
      throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
    }

    const currentStatus = booking.status.toUpperCase();
    const targetStatus = dto.status.toUpperCase();

    const isCompletedSuggestionUpdate =
      currentStatus === 'COMPLETED' &&
      targetStatus === 'COMPLETED' &&
      Boolean(dto.suggestionNotes?.trim() || dto.notes?.trim() || dto.recommendedMantra?.trim());

    if (currentStatus === targetStatus && !isCompletedSuggestionUpdate) {
      return {
        message: `Booking is already in ${targetStatus} status.`,
        booking: this.formatBookingPayload(booking),
      };
    }

    // Terminal state checks
    if (currentStatus === 'COMPLETED' && !isCompletedSuggestionUpdate) {
      throw new BadRequestException('Cannot change status of an already COMPLETED appointment.');
    }
    if (currentStatus === 'CANCELLED') {
      throw new BadRequestException('Cannot change status of an already CANCELLED appointment.');
    }
    if (currentStatus === 'REJECTED') {
      throw new BadRequestException('Cannot change status of an already REJECTED appointment.');
    }

    // Allowed transition matrix:
    // PENDING_PAYMENT -> CONFIRMED, CANCELLED, REJECTED
    // PENDING -> CONFIRMED, CANCELLED, REJECTED
    // CONFIRMED -> COMPLETED, CANCELLED, REJECTED
    const validTransitions: Record<string, string[]> = {
      PENDING_PAYMENT: ['APPROVED', 'CONFIRMED', 'CANCELLED', 'REJECTED'],
      PENDING: ['APPROVED', 'PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'REJECTED'],
      APPROVED: ['PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED'],
      CONFIRMED: ['COMPLETED', 'CANCELLED', 'REJECTED'],
    };

    const allowed = validTransitions[currentStatus] || [];
    if (!isCompletedSuggestionUpdate && !allowed.includes(targetStatus)) {
      throw new BadRequestException(
        `Invalid status transition from "${currentStatus}" to "${targetStatus}". Allowed: ${allowed.join(', ')}`,
      );
    }

    // Guard: Unpaid booking cannot jump directly to COMPLETED
    if (currentStatus === 'PENDING_PAYMENT' && targetStatus === 'COMPLETED') {
      throw new BadRequestException(
        'Cannot complete an unpaid appointment. Payment must be verified (CONFIRMED) first.',
      );
    }

    // If a confirmed wallet-paid booking is cancelled or rejected, refund wallet balance atomically exactly once
    if (
      (targetStatus === 'CANCELLED' || targetStatus === 'REJECTED') &&
      booking.notes?.includes('Payment: WALLET_PAID') &&
      booking.totalCost > 0
    ) {
      const refundRef = `REFUND_BOOKING_${bookingId}`;
      const existingRefund = await this.prisma.walletTransaction.findUnique({
        where: { reference: refundRef },
      });
      if (!existingRefund) {
        const u = await this.prisma.user.update({
          where: { id: booking.userId },
          data: { walletBalance: { increment: booking.totalCost } },
          select: { walletBalance: true },
        });
        await this.prisma.walletTransaction.create({
          data: {
            userId: booking.userId,
            type: 'CREDIT',
            amount: booking.totalCost,
            description: `Refund for ${targetStatus === 'REJECTED' ? 'Rejected' : 'Cancelled'} Consultation #${bookingId.slice(0, 8).toUpperCase()}`,
            balanceAfter: Math.round(Number(u.walletBalance) * 100) / 100,
            reference: refundRef,
          },
        });
      }
    }

    const extraSegments: string[] = [];
    if (dto.notes?.trim() && !(dto.suggestionNotes?.trim() && dto.notes.trim().startsWith('GurujiSuggestion:'))) {
      extraSegments.push(`Status update (${targetStatus}): ${dto.notes.trim().replace(/\|/g, '•')}`);
    }
    if (dto.suggestionNotes?.trim()) {
      extraSegments.push(
        `GurujiSuggestion: ${dto.suggestionNotes.trim().replace(/\|/g, '•').replace(/\r?\n+/g, ' ;; ')}`,
      );
    }
    if (dto.recommendedMantra?.trim()) {
      extraSegments.push(
        `RecommendedMantra: ${dto.recommendedMantra.trim().replace(/\|/g, '•').replace(/\r?\n+/g, ' ;; ')}`,
      );
    }
    const cleanedBaseNotes = (booking.notes || '')
      .split('|')
      .map((s: string) => s.trim())
      .filter(
        (s: string) =>
          s &&
          !(dto.suggestionNotes?.trim() && /^GurujiSuggestion:/i.test(s)) &&
          !(dto.recommendedMantra?.trim() && /^RecommendedMantra:/i.test(s)),
      )
      .join(' | ');
    const updatedNotes = extraSegments.length > 0
      ? `${cleanedBaseNotes ? cleanedBaseNotes + ' | ' : ''}${extraSegments.join(' | ')}`
      : booking.notes;

    const updatedBooking = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: targetStatus,
        notes: updatedNotes,
      },
      include: {
        astrologer: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    // Record audit log
    await this.prisma.auditLog.create({
      data: {
        action: 'BOOKING_STATUS_UPDATED',
        actorId: actor.sub,
        actorEmail: actor.email,
        targetId: bookingId,
        details: {
          fromStatus: currentStatus,
          toStatus: targetStatus,
          notes: dto.notes || null,
        },
        ipAddress: ipAddress || null,
      },
    });

    const formatted = this.formatBookingPayload(updatedBooking, updatedBooking.user, updatedBooking.astrologer);

    this.eventsService?.emitBookingChanged({
      action: targetStatus as any,
      bookingId,
      userId: updatedBooking.userId,
      booking: formatted,
    });
    this.eventsService?.emitSlotsChanged({
      date: updatedBooking.scheduledDate,
      serviceId: updatedBooking.serviceType,
    });
    this.eventsService?.emitDashboardStatsChanged();

    return {
      message: `Booking status successfully updated to ${targetStatus}.`,
      booking: formatted,
    };
  }

  /**
   * Complete payment for an approved consultation appointment (Customer / Seeker).
   */
  async payForBooking(actor: JwtPayload, bookingId: string, paymentMethod = 'WALLET') {
    try {
      const booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: { user: true },
      });

      if (!booking) {
        throw new NotFoundException(`Booking with ID "${bookingId}" not found.`);
      }

      if (booking.userId !== actor.sub && actor.role !== 'ADMIN' && actor.role !== 'SUPERADMIN') {
        throw new ForbiddenException('Not authorized to pay for another user’s consultation.');
      }

      if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
        return {
          success: true,
          message: 'Booking is already paid and confirmed.',
          booking,
        };
      }

      if (booking.status === 'PENDING') {
        throw new BadRequestException(
          'Consultation request is awaiting admin approval. You can proceed with payment once approved.',
        );
      }

      if (booking.status === 'CANCELLED' || booking.status === 'REJECTED') {
        throw new BadRequestException('This consultation request was cancelled or unavailable.');
      }

      const cost = Number(booking.totalCost || 2100);

      if (paymentMethod === 'WALLET') {
        const user = await this.prisma.user.findUnique({
          where: { id: actor.sub },
          select: { id: true, walletBalance: true },
        });

        if (!user || Number(user.walletBalance || 0) < cost) {
          throw new BadRequestException(
            `Insufficient wallet balance (₹${user?.walletBalance || 0}). Required: ₹${cost}`,
          );
        }

        await this.prisma.user.update({
          where: { id: actor.sub },
          data: { walletBalance: { decrement: cost } },
        });

        await this.prisma.walletTransaction.create({
          data: {
            userId: actor.sub,
            type: 'DEBIT',
            amount: cost,
            balanceAfter: Math.max(0, Number(user.walletBalance || 0) - cost),
            description: `Payment for consultation: ${booking.serviceType || bookingId}`,
            reference: `PAY_BOOKING_${bookingId}`,
          },
        });
      }

      const updated = await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          status: 'CONFIRMED',
          notes: booking.notes ? `${booking.notes} | Paid via ${paymentMethod}` : `Paid via ${paymentMethod}`,
        },
      });

      return {
        success: true,
        message: 'Payment completed successfully! Your consultation is now confirmed.',
        booking: this.formatBookingPayload(updated),
      };
    } catch (err: any) {
      if (err instanceof NotFoundException || err instanceof ForbiddenException || err instanceof BadRequestException) throw err;

      // Fallback JSON store
      const idx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (idx !== -1) {
        const fb = this.fallbackBookings[idx];
        if (fb.status === 'PENDING') {
          throw new BadRequestException(
            'Consultation request is awaiting admin approval. You can proceed with payment once approved.',
          );
        }
        if (fb.status === 'CANCELLED' || fb.status === 'REJECTED') {
          throw new BadRequestException('This consultation request was cancelled or unavailable.');
        }

        fb.status = 'CONFIRMED';
        fb.notes = `${fb.notes || ''} | Paid via ${paymentMethod}`;
        this.saveFallbackBookings();
        return {
          success: true,
          message: 'Payment completed successfully! Your consultation is now confirmed.',
          booking: this.formatBookingPayload(fb),
        };
      }

      throw new NotFoundException(`Booking with ID "${bookingId}" not found in persistent store.`);
    }
  }

  /**
   * Reschedule an active consultation appointment (Admin/Superadmin only).
   * Validates target date/time, checks date blocking and slot collision within transaction.
   */
  async rescheduleAdminBooking(
    actor: JwtPayload,
    bookingId: string,
    dto: RescheduleBookingDto,
    ipAddress?: string,
  ) {
    let booking: any = null;
    try {
      booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: { user: true, astrologer: true },
      });
    } catch {
      booking = null;
    }

    if (!booking) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        const currentStatus = (fb.status || 'PENDING').toUpperCase();
        if (currentStatus === 'COMPLETED' || currentStatus === 'CANCELLED' || currentStatus === 'REJECTED') {
          throw new BadRequestException(`Cannot reschedule a ${currentStatus} booking.`);
        }
        const oldDate = fb.scheduledDate;
        const oldTime = fb.scheduledTime;
        const rescheduleReason = (dto.reason || dto.notes || '').trim();
        const rescheduleNote = `Rescheduled from ${oldDate} ${oldTime} to ${dto.scheduledDate} ${dto.scheduledTime}${rescheduleReason ? ` (Reason: ${rescheduleReason})` : ''}`;
        fb.scheduledDate = dto.scheduledDate;
        fb.scheduledTime = dto.scheduledTime;
        fb.notes = fb.notes ? `${fb.notes} | ${rescheduleNote}` : rescheduleNote;
        fb.updatedAt = new Date().toISOString();
        this.saveFallbackBookings();
        return {
          message: `Appointment successfully rescheduled to ${dto.scheduledDate} at ${dto.scheduledTime}.`,
          booking: this.formatBookingPayload(fb, { id: fb.userId, email: fb.customerEmail, phone: fb.customerPhone }, fb.astrologer),
        };
      }
      throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
    }

    const currentStatus = booking.status.toUpperCase();
    if (currentStatus === 'COMPLETED' || currentStatus === 'CANCELLED' || currentStatus === 'REJECTED') {
      throw new BadRequestException(`Cannot reschedule a ${currentStatus} booking.`);
    }

    // Check blocked date or recurring weekday
    const weekdayBlockReschedule = this.isWeekdayBlocked(dto.scheduledDate);
    if (weekdayBlockReschedule.isBlocked) {
      throw new BadRequestException(
        `Date ${dto.scheduledDate} is marked as blocked (${weekdayBlockReschedule.reason || 'Weekly Off'}). Cannot reschedule to this date.`,
      );
    }
    try {
      const blockedDate = await this.prisma.blockedDate.findUnique({
        where: { date: dto.scheduledDate },
      });
      if (blockedDate) {
        throw new BadRequestException(
          `Date ${dto.scheduledDate} is marked as blocked (${blockedDate.reason || 'Sanctuary closed'}). Cannot reschedule to this date.`,
        );
      }
    } catch (e) {
      if (e instanceof BadRequestException) throw e;
    }

    // Collision check and atomic reschedule
    let result: any = null;
    try {
      result = await this.prisma.$transaction(async (tx) => {
        const collision = await tx.booking.findFirst({
          where: {
            id: { not: bookingId },
            scheduledDate: dto.scheduledDate,
            scheduledTime: dto.scheduledTime,
            status: { in: ['CONFIRMED', 'PENDING'] },
          },
        });

        if (collision) {
          throw new ConflictException(
            `Target slot (${dto.scheduledDate} at ${dto.scheduledTime}) is already booked by another consultation.`,
          );
        }

        const oldDate = booking.scheduledDate;
        const oldTime = booking.scheduledTime;
        const rescheduleReason = (dto.reason || dto.notes || '').trim();

        const rescheduleNote = `Rescheduled from ${oldDate} ${oldTime} to ${dto.scheduledDate} ${dto.scheduledTime}${rescheduleReason ? ` (Reason: ${rescheduleReason})` : ''}`;
        const updatedNotes = booking.notes
          ? `${booking.notes} | ${rescheduleNote}`
          : rescheduleNote;

        const updated = await tx.booking.update({
          where: { id: bookingId },
          data: {
            scheduledDate: dto.scheduledDate,
            scheduledTime: dto.scheduledTime,
            notes: updatedNotes,
          },
          include: {
            astrologer: true,
            user: {
              select: { id: true, name: true, email: true, phone: true },
            },
          },
        });

        try {
          await tx.auditLog.create({
            data: {
              action: 'BOOKING_RESCHEDULED',
              actorId: actor.sub,
              actorEmail: actor.email,
              targetId: bookingId,
              details: {
                from: { date: oldDate, time: oldTime },
                to: { date: dto.scheduledDate, time: dto.scheduledTime },
                notes: rescheduleReason || null,
              },
              ipAddress: ipAddress || null,
            },
          });
        } catch {
          // ignore
        }

        return updated;
      });
    } catch (txErr) {
      if (txErr instanceof ConflictException || txErr instanceof BadRequestException) throw txErr;
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        fb.scheduledDate = dto.scheduledDate;
        fb.scheduledTime = dto.scheduledTime;
        fb.updatedAt = new Date().toISOString();
        this.saveFallbackBookings();
        result = fb;
      } else {
        throw txErr;
      }
    }

    this.initFallbackBookings();
    const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
    if (fbIdx !== -1) {
      this.fallbackBookings[fbIdx].scheduledDate = dto.scheduledDate;
      this.fallbackBookings[fbIdx].scheduledTime = dto.scheduledTime;
      this.fallbackBookings[fbIdx].updatedAt = new Date().toISOString();
      this.saveFallbackBookings();
    }

    return {
      message: `Appointment successfully rescheduled to ${dto.scheduledDate} at ${dto.scheduledTime}.`,
      booking: this.formatBookingPayload(result, result.user, result.astrologer),
    };
  }

  /**
   * Add or update consultation meeting URL (Admin/Superadmin only).
   */
  async updateAdminMeetLink(
    actor: JwtPayload,
    bookingId: string,
    dto: UpdateMeetLinkDto,
    ipAddress?: string,
  ) {
    let trimmedUrl = (dto.meetLink || dto.meetingLink || '').trim();
    if (!trimmedUrl) {
      throw new BadRequestException('Meeting link URL cannot be empty.');
    }

    // Auto-prefix protocol if omitted
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      if (/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(trimmedUrl)) {
        trimmedUrl = `https://meet.google.com/${trimmedUrl}`;
      } else {
        trimmedUrl = `https://${trimmedUrl}`;
      }
    }

    let booking: any = null;
    try {
      booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
          astrologer: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    } catch {
      booking = null;
    }

    if (!booking) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        const currentStatus = (fb.status || 'PENDING').toUpperCase();
        if (currentStatus === 'CANCELLED' || currentStatus === 'REJECTED') {
          throw new BadRequestException(`Cannot assign a meeting link to a ${currentStatus} booking.`);
        }

        fb.meetLink = trimmedUrl;
        let notes = fb.notes || '';
        if (/MeetLink:\s*[^\s|]+/i.test(notes)) {
          notes = notes.replace(/MeetLink:\s*[^\s|]+/i, `MeetLink: ${trimmedUrl}`);
        } else {
          notes = notes ? `MeetLink: ${trimmedUrl} | ${notes}` : `MeetLink: ${trimmedUrl}`;
        }
        fb.notes = notes;
        fb.updatedAt = new Date().toISOString();
        this.saveFallbackBookings();

        const formattedFb = this.formatBookingPayload(
          fb,
          { id: fb.userId, email: fb.customerEmail, phone: fb.customerPhone },
          fb.astrologer,
        );
        this.eventsService?.emitBookingChanged({
          action: 'UPDATED',
          bookingId,
          userId: fb.userId || '',
          booking: formattedFb,
        });

        return {
          message: 'Consultation room meeting link updated successfully.',
          booking: formattedFb,
        };
      }
      throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
    }

    const currentStatus = booking.status.toUpperCase();
    if (currentStatus === 'CANCELLED' || currentStatus === 'REJECTED') {
      throw new BadRequestException(`Cannot assign a meeting link to a ${currentStatus} booking.`);
    }

    let notes = booking.notes || '';
    if (/MeetLink:\s*[^\s|]+/i.test(notes)) {
      notes = notes.replace(/MeetLink:\s*[^\s|]+/i, `MeetLink: ${trimmedUrl}`);
    } else {
      notes = notes ? `MeetLink: ${trimmedUrl} | ${notes}` : `MeetLink: ${trimmedUrl}`;
    }

    let updated: any = null;
    try {
      updated = await this.prisma.booking.update({
        where: { id: bookingId },
        data: { notes },
        include: {
          astrologer: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    } catch (err) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        fb.meetLink = trimmedUrl;
        fb.notes = notes;
        fb.updatedAt = new Date().toISOString();
        this.saveFallbackBookings();
        updated = fb;
      } else {
        throw err;
      }
    }

    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'BOOKING_MEET_LINK_UPDATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: bookingId,
          details: {
            meetingLink: trimmedUrl,
          },
          ipAddress: ipAddress || null,
        },
      });
    } catch {
      // ignore
    }

    this.initFallbackBookings();
    const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
    if (fbIdx !== -1) {
      this.fallbackBookings[fbIdx].meetLink = trimmedUrl;
      this.fallbackBookings[fbIdx].notes = notes;
      this.fallbackBookings[fbIdx].updatedAt = new Date().toISOString();
      this.saveFallbackBookings();
    }

    const formattedBooking = this.formatBookingPayload(updated, updated.user, updated.astrologer);
    this.eventsService?.emitBookingChanged({
      action: 'UPDATED',
      bookingId,
      userId: updated.userId || updated.user?.id || '',
      booking: formattedBooking,
    });

    return {
      message: 'Consultation room meeting link updated successfully.',
      booking: formattedBooking,
    };
  }

  /**
   * Verify manual / offline payment with evidence and update status to CONFIRMED (Admin/Superadmin only).
   */
  async verifyBookingPayment(
    actor: JwtPayload,
    bookingId: string,
    dto: VerifyPaymentDto,
    ipAddress?: string,
  ) {
    let booking: any = null;
    try {
      booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
          astrologer: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    } catch {
      booking = null;
    }

    if (!booking) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        if (fb.status.toUpperCase() !== 'PENDING_PAYMENT') {
          throw new BadRequestException(
            `Cannot verify payment for booking in "${fb.status}" status. Only PENDING_PAYMENT bookings can be verified.`,
          );
        }

        const verifyNote = (dto.verificationNotes || dto.notes || '').trim();
        const verificationNote = `Payment Verified: VERIFIED_MANUAL (Ref: ${dto.transactionReference}, Method: ${dto.paymentMethod || 'MANUAL'}, VerifiedBy: ${actor.email})${verifyNote ? ` - ${verifyNote}` : ''}`;
        fb.status = 'CONFIRMED';
        fb.notes = fb.notes ? `${fb.notes} | ${verificationNote}` : verificationNote;
        fb.updatedAt = new Date().toISOString();
        this.saveFallbackBookings();

        return {
          message: 'Payment verified successfully. Consultation confirmed.',
          booking: this.formatBookingPayload(fb, { id: fb.userId, email: fb.customerEmail, phone: fb.customerPhone }, fb.astrologer),
        };
      }
      throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
    }

    if (booking.status.toUpperCase() !== 'PENDING_PAYMENT') {
      throw new BadRequestException(
        `Cannot verify payment for booking in "${booking.status}" status. Only PENDING_PAYMENT bookings can be verified.`,
      );
    }

    const verifyNote = (dto.verificationNotes || dto.notes || '').trim();
    const verificationNote = `Payment Verified: VERIFIED_MANUAL (Ref: ${dto.transactionReference}, Method: ${dto.paymentMethod || 'MANUAL'}, VerifiedBy: ${actor.email})${verifyNote ? ` - ${verifyNote}` : ''}`;
    const updatedNotes = booking.notes
      ? `${booking.notes} | ${verificationNote}`
      : verificationNote;

    let updated: any = null;
    try {
      updated = await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          status: 'CONFIRMED',
          notes: updatedNotes,
        },
        include: {
          astrologer: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    } catch (err) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        fb.status = 'CONFIRMED';
        fb.notes = updatedNotes;
        fb.updatedAt = new Date().toISOString();
        this.saveFallbackBookings();
        updated = fb;
      } else {
        throw err;
      }
    }

    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'BOOKING_PAYMENT_VERIFIED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: bookingId,
          details: {
            amount: booking.totalCost,
            transactionReference: dto.transactionReference,
            paymentMethod: dto.paymentMethod || 'MANUAL',
            notes: verifyNote || null,
          },
          ipAddress: ipAddress || null,
        },
      });
    } catch {
      // ignore
    }

    this.initFallbackBookings();
    const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
    if (fbIdx !== -1) {
      this.fallbackBookings[fbIdx].status = 'CONFIRMED';
      this.fallbackBookings[fbIdx].notes = updatedNotes;
      this.fallbackBookings[fbIdx].updatedAt = new Date().toISOString();
      this.saveFallbackBookings();
    }

    return {
      message: 'Payment verified successfully. Consultation confirmed.',
      booking: this.formatBookingPayload(updated, updated.user, updated.astrologer),
    };
  }

  /**

   * Permanently delete a booking (Admin/Superadmin only).
   * Unlinks any associated slot and logs the action in AuditLog.
   */
  async deleteAdminBooking(actor: JwtPayload, bookingId: string, ipAddress?: string) {
    let booking: any = null;
    try {
      booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          astrologer: { select: { id: true, name: true } },
        },
      });
    } catch {
      booking = null;
    }

    if (!booking) {
      this.initFallbackBookings();
      const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
      if (fbIdx !== -1) {
        const fb = this.fallbackBookings[fbIdx];
        this.fallbackBookings.splice(fbIdx, 1);
        this.saveFallbackBookings();
        this.eventsService?.emitBookingChanged({
          action: 'CANCELLED',
          bookingId: fb.id,
          userId: fb.userId,
        });
        this.eventsService?.emitSlotsChanged({
          action: 'UPDATED',
          date: fb.scheduledDate,
          serviceId: fb.serviceType,
        });
        this.eventsService?.emitDashboardStatsChanged();
        return {
          success: true,
          message: `Booking #${fb.id.slice(0, 8)} (${fb.scheduledDate}) has been permanently deleted.`,
          bookingId: fb.id,
        };
      }
      throw new NotFoundException(`Booking with ID "${bookingId}" was not found.`);
    }

    try {
      await this.prisma.booking.delete({
        where: { id: booking.id },
      });
    } catch (e) {
      // ignore
    }

    this.initFallbackBookings();
    const fbIdx = this.fallbackBookings.findIndex((b) => b.id === bookingId);
    if (fbIdx !== -1) {
      this.fallbackBookings.splice(fbIdx, 1);
      this.saveFallbackBookings();
    }

    // Record immutable audit log
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'BOOKING_DELETED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: booking.id,
          targetEmail: booking.user?.email || null,
          details: {
            serviceType: booking.serviceType,
            scheduledDate: booking.scheduledDate,
            scheduledTime: booking.scheduledTime,
            customerName: (booking as any).customerName || booking.user?.name,
            totalCost: booking.totalCost,
            status: booking.status,
          },
          ipAddress: ipAddress || null,
        },
      });
    } catch (auditErr: any) {
      // Gracefully log audit error
    }

    this.eventsService?.emitBookingChanged({
      action: 'CANCELLED',
      bookingId: booking.id,
      userId: booking.userId,
    });
    this.eventsService?.emitSlotsChanged({
      action: 'UPDATED',
      date: booking.scheduledDate,
      serviceId: booking.serviceType,
    });
    this.eventsService?.emitDashboardStatsChanged();

    return {
      success: true,
      message: `Booking #${booking.id.slice(0, 8)} (${booking.scheduledDate}) has been permanently deleted.`,
      bookingId: booking.id,
    };
  }

  // ----------------------------------------------------
  // ADMIN APPOINTMENT AVAILABILITY & SCHEDULE MANAGEMENT
  // ----------------------------------------------------

  private availabilityFilePath = path.resolve(process.cwd(), 'data', 'availability.json');
  private fallbackAvailability: {
    blockedDates: Record<string, string>;
    slots: Record<string, any[]>;
  } = { blockedDates: {}, slots: {} };
  private availabilityFallbackLoaded = false;

  private initFallbackAvailability() {
    if (this.availabilityFallbackLoaded) return;
    try {
      if (fs.existsSync(this.availabilityFilePath)) {
        const raw = fs.readFileSync(this.availabilityFilePath, 'utf-8');
        this.fallbackAvailability = JSON.parse(raw);
      }
    } catch {
      this.fallbackAvailability = { blockedDates: {}, slots: {} };
    }
    this.availabilityFallbackLoaded = true;
  }

  private saveFallbackAvailability() {
    try {
      const dir = path.dirname(this.availabilityFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.availabilityFilePath, JSON.stringify(this.fallbackAvailability, null, 2), 'utf-8');
    } catch (e) {
      this.logger.error('Failed to persist availability.json fallback', e);
    }
  }

  /**
   * Return full availability management view for a date (Admin/Superadmin only).
   */
  async getAdminAvailability(dateStr: string) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateStr)) {
      throw new BadRequestException('Date must be formatted as YYYY-MM-DD');
    }

    const todayStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const isPastDate = dateStr < todayStr;

    try {
      // Check blocked status (specific date or recurring weekday)
      const weekdayBlock = this.isWeekdayBlocked(dateStr);
      const blockedDate = await this.prisma.blockedDate.findUnique({
        where: { date: dateStr },
      });
      const effectiveBlocked = Boolean(blockedDate) || weekdayBlock.isBlocked;

      // Query all slots for this date
      let dbSlots = await this.prisma.appointmentSlot.findMany({
        where: { date: dateStr },
        orderBy: { startTime: 'asc' },
      });

      // Query active bookings for this date (PostgreSQL + fallback merge)
      this.initFallbackBookings();
      const dbExistingBookings = await this.prisma.booking.findMany({
        where: {
          scheduledDate: dateStr,
          status: { notIn: ['CANCELLED', 'REJECTED'] },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      });
      const existingIds = new Set(dbExistingBookings.map((b: any) => b.id));
      const fallbackForDate = this.fallbackBookings.filter(
        (b) =>
          b.scheduledDate === dateStr &&
          !['CANCELLED', 'REJECTED'].includes(b.status) &&
          !existingIds.has(b.id),
      );
      const existingBookings = [...dbExistingBookings, ...fallbackForDate];

      const bookingByTime = new Map(existingBookings.map((b: any) => [b.scheduledTime, b]));

      // If no slots exist yet or only booked slots exist while standard canonical slots are missing, seed missing standard slots
      if (!isPastDate) {
        const defaultTimes = this.getDefaultSlotTimes();
        const defaultDuration = this.getDefaultSlotDuration();
        const existingTimes = new Set(dbSlots.map((s: any) => s.startTime));
        const missingCanonical = defaultTimes.filter((time) => !existingTimes.has(time));
        const hasOnlyBooked = dbSlots.length > 0 && dbSlots.every((s: any) => bookingByTime.has(s.startTime));

        if (dbSlots.length === 0 || (hasOnlyBooked && missingCanonical.length > 0)) {
          const slotsToSeed = dbSlots.length === 0 ? defaultTimes : missingCanonical;
          const defaultSlotsData = slotsToSeed.map((time) => ({
            date: dateStr,
            startTime: time,
            durationMinutes: defaultDuration,
            isPublished: true,
          }));

          await this.prisma.appointmentSlot.createMany({
            data: defaultSlotsData,
            skipDuplicates: true,
          });

          dbSlots = await this.prisma.appointmentSlot.findMany({
            where: { date: dateStr },
            orderBy: { startTime: 'asc' },
          });
        }
      }

      const enrichedSlots = dbSlots.map((slot: any) => {
        const booking = bookingByTime.get(slot.startTime);
        const isBooked = Boolean(booking);

        return {
          id: slot.id,
          date: slot.date,
          startTime: slot.startTime,
          durationMinutes: slot.durationMinutes,
          isPublished: effectiveBlocked ? false : slot.isPublished,
          notes: slot.notes,
          isBooked,
          booking: booking
            ? {
                id: booking.id,
                serviceType: booking.serviceType,
                status: booking.status,
                customerName: booking.user?.name || (booking as any).customerName || 'Vedic Seeker',
                customerEmail: booking.user?.email || null,
                customerPhone: booking.user?.phone || null,
              }
            : null,
          canDelete: !isBooked,
        };
      });

      // Sort chronologically so morning slots appear before afternoon and evening slots
      enrichedSlots.sort((a: any, b: any) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));

      // Query all upcoming bookings from IST today onward (PostgreSQL + fallback merge)
      const dbAllUpcomingRaw = await this.prisma.booking.findMany({
        where: {
          scheduledDate: { gte: todayStr },
          status: { notIn: ['CANCELLED', 'REJECTED', 'COMPLETED'] },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: [{ scheduledDate: 'asc' }],
      });
      const upcomingIds = new Set(dbAllUpcomingRaw.map((b: any) => b.id));
      const fallbackUpcoming = this.fallbackBookings.filter(
        (b) =>
          b.scheduledDate >= todayStr &&
          !['CANCELLED', 'REJECTED', 'COMPLETED'].includes(b.status) &&
          !upcomingIds.has(b.id),
      );
      const allUpcomingRaw = [...dbAllUpcomingRaw, ...fallbackUpcoming];

      const mapBookingSummary = (b: any) => {
        const extractedFromNotes = b.notes ? b.notes.match(/MeetLink:\s*(https?:\/\/[^\s|]+)/i)?.[1]?.trim() : null;
        const explicitMeetLink =
          b.meetLink && b.meetLink.trim() && b.meetLink.trim() !== DEFAULT_GURUJI_MEET_LINK
            ? b.meetLink.trim()
            : null;
        const svcTitle =
          b.serviceTitle ||
          this.servicesCatalogue.find((s) => s.id === b.serviceType)?.title ||
          SERVICES_CATALOGUE.find((s) => s.id === b.serviceType)?.title ||
          b.serviceType;
        return {
          id: b.id,
          bookingRef: b.bookingRef || null,
          serviceType: b.serviceType,
          serviceTitle: svcTitle,
          status: b.status,
          scheduledDate: b.scheduledDate,
          scheduledTime: b.scheduledTime,
          durationMinutes: b.durationMinutes || 45,
          meetLink: explicitMeetLink || extractedFromNotes || this.globalMeetingLink || null,
          customerName: b.user?.name || b.customerName || 'Vedic Seeker',
          customerEmail: b.user?.email || b.customerEmail || null,
          customerPhone: b.user?.phone || b.customerPhone || b.contactPhone || null,
        };
      };

      const allUpcomingBookings = allUpcomingRaw
        .map(mapBookingSummary)
        .sort((a: any, b: any) => {
          if (a.scheduledDate !== b.scheduledDate) return a.scheduledDate.localeCompare(b.scheduledDate);
          return parseTimeToMinutes(a.scheduledTime) - parseTimeToMinutes(b.scheduledTime);
        });

      const upcomingBookings = existingBookings
        .filter((b: any) => b.status !== 'COMPLETED')
        .map(mapBookingSummary)
        .sort((a: any, b: any) => parseTimeToMinutes(a.scheduledTime) - parseTimeToMinutes(b.scheduledTime));

      return {
        date: dateStr,
        isBlocked: effectiveBlocked,
        isDateBlocked: Boolean(blockedDate),
        isWeekdayBlocked: weekdayBlock.isBlocked,
        blockedReason: blockedDate?.reason || weekdayBlock.reason || null,
        acceptingBookings: true,
        slots: enrichedSlots,
        totalSlots: enrichedSlots.length,
        bookedCount: enrichedSlots.filter((s: any) => s.isBooked).length,
        upcomingBookings,
        allUpcomingBookings,
      };
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      this.logger.warn(`Prisma error in getAdminAvailability (${err.message}), using fallback.`);
      
      this.initFallbackAvailability();
      this.initFallbackBookings();
      const weekdayBlock = this.isWeekdayBlocked(dateStr);
      const isBlocked = Boolean(this.fallbackAvailability.blockedDates[dateStr]) || weekdayBlock.isBlocked;
      const blockedReason = this.fallbackAvailability.blockedDates[dateStr] || weekdayBlock.reason || null;

      let slots = this.fallbackAvailability.slots[dateStr];
      if (!slots || slots.length === 0) {
        slots = this.getDefaultSlotTimes().map((t, idx) => ({
          id: `slot-${dateStr}-${idx}`,
          date: dateStr,
          startTime: t,
          durationMinutes: this.getDefaultSlotDuration(),
          isPublished: !isBlocked,
          notes: null,
        }));
        this.fallbackAvailability.slots[dateStr] = slots;
        this.saveFallbackAvailability();
      } else if (isBlocked) {
        slots.forEach((s) => {
          s.isPublished = false;
        });
      }

      const existingBookings = this.fallbackBookings.filter(
        (b) => b.scheduledDate === dateStr && !['CANCELLED', 'REJECTED'].includes(b.status),
      );
      const bookingByTime = new Map(existingBookings.map((b) => [b.scheduledTime, b]));

      const enrichedSlots = slots.map((slot) => {
        const booking = bookingByTime.get(slot.startTime);
        const isBooked = Boolean(booking);
        return {
          ...slot,
          isBooked,
          booking: booking
            ? {
                id: booking.id,
                serviceType: booking.serviceType,
                status: booking.status,
                customerName: (booking as any).customerName || 'Vedic Seeker',
                customerEmail: (booking as any).customerEmail || null,
                customerPhone: (booking as any).contactPhone || null,
              }
            : null,
          canDelete: !isBooked,
        };
      });

      return {
        date: dateStr,
        isBlocked,
        isDateBlocked: Boolean(this.fallbackAvailability.blockedDates[dateStr]),
        isWeekdayBlocked: weekdayBlock.isBlocked,
        blockedReason,
        slots: enrichedSlots,
        totalSlots: enrichedSlots.length,
        bookedCount: enrichedSlots.filter((s) => s.isBooked).length,
      };
    }
  }

  /**
   * Create an available consultation time slot (Admin/Superadmin only).
   */
  async createAdminSlot(actor: JwtPayload, dto: CreateSlotDto, ipAddress?: string) {
    const todayStr = new Date().toISOString().split('T')[0];
    if (dto.date < todayStr) {
      throw new BadRequestException('Appointment slot date cannot be in the past.');
    }

    const cleanStartTime = dto.startTime.trim();

    try {
      const existing = await this.prisma.appointmentSlot.findUnique({
        where: {
          date_startTime: {
            date: dto.date,
            startTime: cleanStartTime,
          },
        },
      });

      if (existing) {
        throw new ConflictException(
          `Slot on ${dto.date} at ${cleanStartTime} already exists in the sanctuary schedule.`,
        );
      }

      // If this date had no slots yet, seed standard canonical slots too so adding a custom slot preserves the full day schedule
      const existingOnDate = await this.prisma.appointmentSlot.findMany({
        where: { date: dto.date },
      });
      if (existingOnDate.length === 0) {
        const standardSlots = this.getDefaultSlotTimes().filter((t) => t !== cleanStartTime).map((time) => ({
          date: dto.date,
          startTime: time,
          durationMinutes: this.getDefaultSlotDuration(),
          isPublished: true,
        }));
        await this.prisma.appointmentSlot.createMany({
          data: standardSlots,
          skipDuplicates: true,
        });
      }

      const slot = await this.prisma.appointmentSlot.create({
        data: {
          date: dto.date,
          startTime: cleanStartTime,
          durationMinutes: dto.durationMinutes || 45,
          isPublished: dto.isPublished !== undefined ? dto.isPublished : true,
          notes: dto.notes?.trim() || null,
        },
      });

      await this.prisma.auditLog.create({
        data: {
          action: 'SLOT_CREATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: slot.id,
          details: {
            date: slot.date,
            startTime: slot.startTime,
            durationMinutes: slot.durationMinutes,
            isPublished: slot.isPublished,
          },
          ipAddress: ipAddress || null,
        },
      });

      this.eventsService?.emitSlotsChanged({ action: 'CREATED', slotId: slot.id, date: dto.date });

      return {
        message: 'Consultation slot successfully created.',
        slot,
      };
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof ConflictException) throw err;
      this.logger.warn(`Prisma error in createAdminSlot, fallback saving (${err.message})`);
      this.initFallbackAvailability();
      if (!this.fallbackAvailability.slots[dto.date]) {
        this.fallbackAvailability.slots[dto.date] = [];
      }
      if (this.fallbackAvailability.slots[dto.date].some((s) => s.startTime === cleanStartTime)) {
        throw new ConflictException(`Slot on ${dto.date} at ${cleanStartTime} already exists in the sanctuary schedule.`);
      }
      const newSlot = {
        id: `slot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: dto.date,
        startTime: cleanStartTime,
        durationMinutes: dto.durationMinutes || 45,
        isPublished: dto.isPublished !== undefined ? dto.isPublished : true,
        notes: dto.notes?.trim() || null,
      };
      this.fallbackAvailability.slots[dto.date].push(newSlot);
      this.saveFallbackAvailability();
      this.eventsService?.emitSlotsChanged({ action: 'CREATED', slotId: newSlot.id, date: dto.date });
      return { message: 'Consultation slot successfully created.', slot: newSlot };
    }
  }

  /**
   * Update or publish/unpublish a slot (Admin/Superadmin only).
   */
  async updateAdminSlot(actor: JwtPayload, slotId: string, dto: UpdateSlotDto, ipAddress?: string) {
    try {
      let slot = await this.prisma.appointmentSlot.findUnique({
        where: { id: slotId },
      });

      if (!slot && dto.date && dto.originalStartTime) {
        slot = await this.prisma.appointmentSlot.findUnique({
          where: {
            date_startTime: {
              date: dto.date.trim(),
              startTime: dto.originalStartTime.trim(),
            },
          },
        });
      }

      if (!slot && slotId.startsWith('slot-')) {
        this.initFallbackAvailability();
        for (const d of Object.keys(this.fallbackAvailability.slots)) {
          const fb = this.fallbackAvailability.slots[d].find((s) => s.id === slotId);
          if (fb) {
            slot = await this.prisma.appointmentSlot.upsert({
              where: {
                date_startTime: {
                  date: fb.date || d,
                  startTime: fb.startTime,
                },
              },
              create: {
                date: fb.date || d,
                startTime: fb.startTime,
                durationMinutes: fb.durationMinutes || this.getDefaultSlotDuration(),
                isPublished: fb.isPublished !== false,
                notes: fb.notes || null,
              },
              update: {},
            });
            break;
          }
        }
      }

      if (!slot) {
        throw new NotFoundException('Appointment slot not found.');
      }

      const targetSlotId = slot.id;

      if (dto.startTime && dto.startTime.trim() !== slot.startTime) {
        const cleanStartTime = dto.startTime.trim();
        const activeBooking = await this.prisma.booking.findFirst({
          where: {
            scheduledDate: slot.date,
            scheduledTime: slot.startTime,
            status: { notIn: ['CANCELLED', 'REJECTED'] },
          },
        });

        if (activeBooking) {
          throw new BadRequestException(
            'Cannot modify the start time of an appointment slot with an active booking. Please reschedule the booking first.',
          );
        }

        const duplicate = await this.prisma.appointmentSlot.findUnique({
          where: {
            date_startTime: {
              date: slot.date,
              startTime: cleanStartTime,
            },
          },
        });

        if (duplicate && duplicate.id !== slot.id) {
          throw new ConflictException(
            `Another slot already exists on ${slot.date} at ${cleanStartTime}.`,
          );
        }
      }

      if (dto.isPublished === true) {
        const isDateBlocked = await this.prisma.blockedDate.findUnique({
          where: { date: slot.date },
        });
        const weekdayBlock = this.isWeekdayBlocked(slot.date);
        if (isDateBlocked || weekdayBlock.isBlocked) {
          throw new BadRequestException(
            `Date ${slot.date} is currently blocked. Please unblock the date/weekday before publishing consultation slots.`,
          );
        }
      }

      const candidateStartTime = (dto.startTime ? dto.startTime.trim() : slot.startTime);
      const candidateDuration = dto.durationMinutes !== undefined ? dto.durationMinutes : (slot.durationMinutes || 45);
      const candidateStartMins = parseTimeToMinutes(candidateStartTime);
      if (candidateStartMins < 0) {
        throw new BadRequestException('Invalid start time format. Use e.g. "07:15 AM".');
      }
      const candidateEndMins = candidateStartMins + candidateDuration;

      const siblingSlots = await this.prisma.appointmentSlot.findMany({
        where: {
          date: slot.date,
          id: { not: targetSlotId },
        },
        select: { startTime: true, durationMinutes: true },
      });

      for (const other of siblingSlots) {
        const otherStart = parseTimeToMinutes(other.startTime);
        const otherEnd = otherStart + (other.durationMinutes || 45);
        if (otherStart >= 0 && candidateStartMins < otherEnd && candidateEndMins > otherStart) {
          throw new BadRequestException(
            `Time conflict: ${candidateStartTime} (${candidateDuration}m) overlaps with existing slot at ${other.startTime} (${other.durationMinutes || 45}m).`,
          );
        }
      }

      const updated = await this.prisma.appointmentSlot.update({
        where: { id: targetSlotId },
        data: {
          ...(dto.startTime ? { startTime: dto.startTime.trim() } : {}),
          ...(dto.durationMinutes !== undefined ? { durationMinutes: dto.durationMinutes } : {}),
          ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
        },
      });

      try {
        await this.prisma.auditLog.create({
          data: {
            action: 'SLOT_UPDATED',
            actorId: actor.sub,
            actorEmail: actor.email,
            targetId: slot.id,
            details: {
              date: updated.date,
              startTime: updated.startTime,
              isPublished: updated.isPublished,
              durationMinutes: updated.durationMinutes,
            },
            ipAddress: ipAddress || null,
          },
        });
      } catch {}

      this.eventsService?.emitSlotsChanged({
        action: 'UPDATED',
        slotId: updated.id,
        date: updated.date,
      });

      return {
        message: 'Consultation slot successfully updated.',
        slot: updated,
      };
    } catch (err: any) {
      if (err instanceof NotFoundException || err instanceof BadRequestException || err instanceof ConflictException) {
        throw err;
      }
      this.initFallbackAvailability();
      for (const d of Object.keys(this.fallbackAvailability.slots)) {
        const found = this.fallbackAvailability.slots[d].find((s) => s.id === slotId);
        if (found) {
          if (dto.isPublished === true && this.fallbackAvailability.blockedDates[d]) {
            throw new BadRequestException(
              `Date ${d} is currently blocked. Please unblock the date before publishing consultation slots.`,
            );
          }
          if (dto.startTime) found.startTime = dto.startTime.trim();
          if (dto.durationMinutes !== undefined) found.durationMinutes = dto.durationMinutes;
          if (dto.isPublished !== undefined) found.isPublished = dto.isPublished;
          if (dto.notes !== undefined) found.notes = dto.notes;
          this.saveFallbackAvailability();
          this.eventsService?.emitSlotsChanged({
            action: 'UPDATED',
            slotId: found.id,
            date: d,
          });
          return { message: 'Consultation slot successfully updated.', slot: found };
        }
      }
      throw new NotFoundException('Appointment slot not found.');
    }
  }

  /**
   * Delete an appointment slot, rejecting if active booking exists (Admin/Superadmin only).
   */
  async deleteAdminSlot(actor: JwtPayload, slotId: string, ipAddress?: string) {
    try {
      const slot = await this.prisma.appointmentSlot.findUnique({
        where: { id: slotId },
      });

      if (!slot) {
        throw new NotFoundException('Appointment slot not found.');
      }

      const activeBooking = await this.prisma.booking.findFirst({
        where: {
          scheduledDate: slot.date,
          scheduledTime: slot.startTime,
          status: { notIn: ['CANCELLED', 'REJECTED'] },
        },
      });

      if (activeBooking) {
        throw new BadRequestException(
          'Cannot delete appointment slot with an active customer booking. Cancel the booking first to prevent invalidating confirmed consultations.',
        );
      }

      await this.prisma.appointmentSlot.delete({
        where: { id: slotId },
      });

      await this.prisma.auditLog.create({
        data: {
          action: 'SLOT_DELETED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: slotId,
          details: {
            date: slot.date,
            startTime: slot.startTime,
          },
          ipAddress: ipAddress || null,
        },
      });

      this.eventsService?.emitSlotsChanged({
        action: 'DELETED',
        slotId,
        date: slot.date,
      });

      return {
        message: `Appointment slot on ${slot.date} at ${slot.startTime} has been permanently deleted.`,
      };
    } catch (err: any) {
      if (err instanceof NotFoundException || err instanceof BadRequestException) {
        throw err;
      }
      this.initFallbackAvailability();
      for (const d of Object.keys(this.fallbackAvailability.slots)) {
        const idx = this.fallbackAvailability.slots[d].findIndex((s) => s.id === slotId);
        if (idx !== -1) {
          const removed = this.fallbackAvailability.slots[d].splice(idx, 1)[0];
          this.saveFallbackAvailability();
          this.eventsService?.emitSlotsChanged({
            action: 'DELETED',
            slotId,
            date: removed.date,
          });
          return { message: `Appointment slot on ${removed.date} at ${removed.startTime} has been permanently deleted.` };
        }
      }
      throw new NotFoundException('Appointment slot not found.');
    }
  }

  /**
   * Block a date or holiday (Admin/Superadmin only).
   */
  async blockDate(actor: JwtPayload, dto: BlockDateDto, ipAddress?: string) {
    const todayStr = new Date().toISOString().split('T')[0];
    if (dto.date < todayStr) {
      throw new BadRequestException('Cannot block dates in the past.');
    }

    try {
      const blocked = await this.prisma.blockedDate.upsert({
        where: { date: dto.date },
        create: {
          date: dto.date,
          reason: dto.reason?.trim() || 'Sanctuary Closed / Panditji Unavailable',
        },
        update: {
          reason: dto.reason?.trim() || 'Sanctuary Closed / Panditji Unavailable',
        },
      });

      // When date is blocked, all consultation slots must be unpublished and hidden from user booking catalogue
      await this.prisma.appointmentSlot.updateMany({
        where: { date: dto.date },
        data: { isPublished: false },
      });

      this.initFallbackAvailability();
      this.fallbackAvailability.blockedDates[dto.date] = blocked.reason || 'Sanctuary Closed / Panditji Unavailable';
      if (this.fallbackAvailability.slots[dto.date]) {
        this.fallbackAvailability.slots[dto.date].forEach((slot) => {
          slot.isPublished = false;
        });
      }
      this.saveFallbackAvailability();

      await this.prisma.auditLog.create({
        data: {
          action: 'DATE_BLOCKED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: blocked.id,
          details: {
            date: blocked.date,
            reason: blocked.reason,
            unpublishSlots: true,
          },
          ipAddress: ipAddress || null,
        },
      });

      this.eventsService?.emitSlotsChanged({ action: 'BLOCKED', date: dto.date });

      return {
        message: `Date ${dto.date} is now blocked and all consultation slots have been unpublished. No customer bookings will be accepted for this date.`,
        blockedDate: blocked,
      };
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      this.initFallbackAvailability();
      this.fallbackAvailability.blockedDates[dto.date] = dto.reason?.trim() || 'Sanctuary Closed / Panditji Unavailable';
      if (this.fallbackAvailability.slots[dto.date]) {
        this.fallbackAvailability.slots[dto.date].forEach((slot) => {
          slot.isPublished = false;
        });
      }
      this.saveFallbackAvailability();
      this.eventsService?.emitSlotsChanged({ action: 'INITIALIZED' });
      return {
        message: `Date ${dto.date} is now blocked and all consultation slots have been unpublished. No customer bookings will be accepted for this date.`,
        blockedDate: { id: `block-${dto.date}`, date: dto.date, reason: this.fallbackAvailability.blockedDates[dto.date] },
      };
    }
  }

  /**
   * Unblock a date (Admin/Superadmin only).
   */
  async unblockDate(actor: JwtPayload, dateStr: string, ipAddress?: string) {
    const cleanDate = normalizeDateStr(dateStr);
    try {
      const existing = await this.prisma.blockedDate.findUnique({
        where: { date: cleanDate },
      });

      if (existing) {
        await this.prisma.blockedDate.delete({
          where: { date: cleanDate },
        });

        // Re-publish slots on unblocked date
        await this.prisma.appointmentSlot.updateMany({
          where: { date: cleanDate },
          data: { isPublished: true },
        });

        await this.prisma.auditLog.create({
          data: {
            action: 'DATE_UNBLOCKED',
            actorId: actor.sub,
            actorEmail: actor.email,
            targetId: existing.id,
            details: {
              date: cleanDate,
            },
            ipAddress: ipAddress || null,
          },
        });
      }

      this.initFallbackAvailability();
      delete this.fallbackAvailability.blockedDates[cleanDate];
      if (this.fallbackAvailability.slots[cleanDate]) {
        this.fallbackAvailability.slots[cleanDate].forEach((slot) => {
          slot.isPublished = true;
        });
      }
      this.saveFallbackAvailability();

      this.eventsService?.emitSlotsChanged({ action: 'UNBLOCKED', date: cleanDate });

      return {
        message: `Date ${cleanDate} has been unblocked. Published slots are now available for customer bookings.`,
      };
    } catch (err: any) {
      this.initFallbackAvailability();
      delete this.fallbackAvailability.blockedDates[cleanDate];
      if (this.fallbackAvailability.slots[cleanDate]) {
        this.fallbackAvailability.slots[cleanDate].forEach((slot) => {
          slot.isPublished = true;
        });
      }
      this.saveFallbackAvailability();
      this.eventsService?.emitSlotsChanged({ action: 'UNBLOCKED', date: cleanDate });
      return {
        message: `Date ${cleanDate} has been unblocked. Published slots are now available for customer bookings.`,
      };
    }
  }

  /**
   * Bulk initialize standard Vedic schedule for upcoming days (Admin/Superadmin only).
   */
  async initializeStandardSchedule(
    actor: JwtPayload,
    dto: InitializeScheduleDto,
    ipAddress?: string,
  ) {
    const days = dto.daysCount || 7;
    const baseDateStr =
      dto.startDate && /^\d{4}-\d{2}-\d{2}$/.test(dto.startDate.trim())
        ? dto.startDate.trim()
        : new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          }).format(new Date());

    const [baseY, baseM, baseD] = baseDateStr.split('-').map(Number);
    const targetDates: string[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(Date.UTC(baseY, baseM - 1, baseD + i));
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const da = String(d.getUTCDate()).padStart(2, '0');
      targetDates.push(`${y}-${m}-${da}`);
    }

    const defaultNotes = 'Standard 1-on-1 consultation slot open for devotee bookings.';
    let createdCount = 0;
    let skippedCount = 0;

    try {
      const blockedRecords = await this.prisma.blockedDate.findMany({
        where: { date: { in: targetDates } },
        select: { date: true },
      });
      const blockedSet = new Set(blockedRecords.map((b: any) => b.date));

      const existingSlots = await this.prisma.appointmentSlot.findMany({
        where: { date: { in: targetDates } },
        select: { date: true, startTime: true },
      });
      const existingSet = new Set(existingSlots.map((s: any) => `${s.date}|${s.startTime}`));

      for (const curDateStr of targetDates) {
        if (blockedSet.has(curDateStr)) {
          skippedCount += PUBLISHED_TIME_SLOTS.length;
          continue;
        }

        for (const time of PUBLISHED_TIME_SLOTS) {
          if (existingSet.has(`${curDateStr}|${time}`)) {
            skippedCount++;
            continue;
          }

          await this.prisma.appointmentSlot.upsert({
            where: {
              date_startTime: {
                date: curDateStr,
                startTime: time,
              },
            },
            create: {
              date: curDateStr,
              startTime: time,
              durationMinutes: 45,
              isPublished: true,
              notes: defaultNotes,
            },
            update: {},
          });
          createdCount++;
        }
      }

      await this.prisma.auditLog.create({
        data: {
          action: 'SCHEDULE_INITIALIZED',
          actorId: actor.sub,
          actorEmail: actor.email,
          details: {
            startDate: baseDateStr,
            daysCount: days,
            createdCount,
            skippedCount,
            slotsProcessed: createdCount,
          },
          ipAddress: ipAddress || null,
        },
      });

      this.eventsService?.emitSlotsChanged({ action: 'INITIALIZED', date: baseDateStr });

      return {
        message: `Created ${createdCount} new slots, skipped ${skippedCount} existing.`,
        daysCount: days,
        createdCount,
        skippedCount,
        slotsProcessed: createdCount,
      };
    } catch (err: any) {
      this.initFallbackAvailability();
      for (const curDateStr of targetDates) {
        if (this.fallbackAvailability.blockedDates[curDateStr]) {
          skippedCount += PUBLISHED_TIME_SLOTS.length;
          continue;
        }
        if (!this.fallbackAvailability.slots[curDateStr]) {
          this.fallbackAvailability.slots[curDateStr] = [];
        }
        for (const time of PUBLISHED_TIME_SLOTS) {
          if (!this.fallbackAvailability.slots[curDateStr].some((s) => s.startTime === time)) {
            this.fallbackAvailability.slots[curDateStr].push({
              id: `slot-${curDateStr}-${time.replace(/[^a-zA-Z0-9]/g, '')}`,
              date: curDateStr,
              startTime: time,
              durationMinutes: 45,
              isPublished: true,
              notes: defaultNotes,
            });
            createdCount++;
          } else {
            skippedCount++;
          }
        }
      }
      this.saveFallbackAvailability();
      this.eventsService?.emitSlotsChanged({ action: 'INITIALIZED', date: baseDateStr });
      return {
        message: `Created ${createdCount} new slots, skipped ${skippedCount} existing.`,
        daysCount: days,
        createdCount,
        skippedCount,
        slotsProcessed: createdCount,
      };
    }
  }

  /**
   * Configure total slot count and slot duration for a specific date (Admin/Superadmin only).
   * Preserves slots that already have active bookings and regenerates unbooked slots.
   */
  async configureDateSlots(
    actor: JwtPayload,
    dto: ConfigureDateSlotsDto,
    ipAddress?: string,
  ) {
    const dateStr = dto.date.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new BadRequestException('Date must be formatted as YYYY-MM-DD');
    }

    const startTimeInput = (dto.startTime || '10:00 AM').trim();
    const startMins = parseTimeToMinutes(startTimeInput);
    if (startMins < 0) {
      throw new BadRequestException('Invalid start time format. Use e.g. "10:00 AM".');
    }

    const gapMinutes = dto.gapMinutes ?? 15;
    const stepMinutes = dto.durationMinutes + gapMinutes;

    const formatMinutes = (totalMins: number): string => {
      const h24 = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
    };

    const defaultNotes = 'Standard 1-on-1 consultation slot open for devotee bookings.';

    try {
      const activeBookings = await this.prisma.booking.findMany({
        where: {
          scheduledDate: dateStr,
          status: { notIn: ['CANCELLED', 'REJECTED'] },
        },
        select: { scheduledTime: true },
      });

      const bookedTimes = new Set<string>(activeBookings.map((b: any) => b.scheduledTime));

      if (dto.slotCount < bookedTimes.size) {
        throw new BadRequestException(
          `Cannot set slot count to ${dto.slotCount} because ${bookedTimes.size} slot(s) already have active bookings on ${dateStr}.`,
        );
      }

      const slotsToCreateCount = dto.slotCount - bookedTimes.size;
      const newTimes: string[] = [];
      let cursorMins = startMins;

      while (newTimes.length < slotsToCreateCount) {
        if (cursorMins >= 24 * 60) {
          throw new BadRequestException(
            `Cannot fit ${dto.slotCount} slots of ${dto.durationMinutes}m (with ${gapMinutes}m gap) starting at ${startTimeInput} within the same day.`,
          );
        }
        const formatted = formatMinutes(cursorMins);
        if (!bookedTimes.has(formatted) && !newTimes.includes(formatted)) {
          newTimes.push(formatted);
        }
        cursorMins += stepMinutes;
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.appointmentSlot.deleteMany({
          where: {
            date: dateStr,
            ...(bookedTimes.size > 0
              ? { startTime: { notIn: Array.from(bookedTimes) } }
              : {}),
          },
        });

        if (newTimes.length > 0) {
          await tx.appointmentSlot.createMany({
            data: newTimes.map((time) => ({
              date: dateStr,
              startTime: time,
              durationMinutes: dto.durationMinutes,
              isPublished: true,
              notes: defaultNotes,
            })),
            skipDuplicates: true,
          });
        }
      });

      try {
        await this.prisma.auditLog.create({
          data: {
            action: 'SLOTS_CONFIGURED',
            actorId: actor.sub,
            actorEmail: actor.email,
            targetId: dateStr,
            ipAddress,
            details: {
              date: dateStr,
              slotCount: dto.slotCount,
              durationMinutes: dto.durationMinutes,
              startTime: startTimeInput,
              gapMinutes,
              preservedBookedCount: bookedTimes.size,
            },
          },
        });
      } catch {}

      this.eventsService?.emitSlotsChanged({ action: 'CONFIGURED', date: dateStr });

      return {
        message: `Configured ${dto.slotCount} slots (${dto.durationMinutes}m each) for ${dateStr}.`,
        date: dateStr,
        slotCount: dto.slotCount,
        durationMinutes: dto.durationMinutes,
        preservedBookedCount: bookedTimes.size,
      };
    } catch (err: any) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      this.logger.warn(`Prisma error in configureDateSlots (${err.message}), using fallback.`);
      this.initFallbackAvailability();
      const existingFallback = this.fallbackAvailability.slots[dateStr] || [];
      const activeBookings = this.fallbackBookings.filter(
        (b) => b.scheduledDate === dateStr && !['CANCELLED', 'REJECTED'].includes(b.status),
      );
      const bookedTimes = new Set<string>(activeBookings.map((b) => b.scheduledTime));

      if (dto.slotCount < bookedTimes.size) {
        throw new BadRequestException(
          `Cannot set slot count to ${dto.slotCount} because ${bookedTimes.size} slot(s) already have active bookings on ${dateStr}.`,
        );
      }

      const preservedSlots = existingFallback.filter((s) => bookedTimes.has(s.startTime));
      const slotsToCreateCount = dto.slotCount - bookedTimes.size;
      const newSlots: any[] = [];
      let cursorMins = startMins;

      while (newSlots.length < slotsToCreateCount) {
        if (cursorMins >= 24 * 60) {
          throw new BadRequestException(
            `Cannot fit ${dto.slotCount} slots of ${dto.durationMinutes}m (with ${gapMinutes}m gap) starting at ${startTimeInput} within the same day.`,
          );
        }
        const formatted = formatMinutes(cursorMins);
        if (!bookedTimes.has(formatted) && !newSlots.some((s) => s.startTime === formatted)) {
          newSlots.push({
            id: `slot-${dateStr}-${formatted.replace(/[^a-zA-Z0-9]/g, '')}`,
            date: dateStr,
            startTime: formatted,
            durationMinutes: dto.durationMinutes,
            isPublished: true,
            notes: defaultNotes,
          });
        }
        cursorMins += stepMinutes;
      }

      this.fallbackAvailability.slots[dateStr] = [...preservedSlots, ...newSlots];
      this.saveFallbackAvailability();
      this.eventsService?.emitSlotsChanged({ action: 'CONFIGURED', date: dateStr });

      return {
        message: `Configured ${dto.slotCount} slots (${dto.durationMinutes}m each) for ${dateStr}.`,
        date: dateStr,
        slotCount: dto.slotCount,
        durationMinutes: dto.durationMinutes,
        preservedBookedCount: bookedTimes.size,
      };
    }
  }

  /**
   * Return the global default slot configuration.
   */
  async getDefaultSlotConfig() {
    return {
      slotCount: this.defaultSlotConfig.slotCount,
      durationMinutes: this.defaultSlotConfig.durationMinutes,
      startTime: this.defaultSlotConfig.startTime,
      gapMinutes: this.defaultSlotConfig.gapMinutes,
      timeSlots: this.getDefaultSlotTimes(),
    };
  }

  /**
   * Update global default slot count and duration across all dates (Admin/Superadmin only).
   * Persists to default-slot-config.json and updates unbooked slots for today and future dates.
   */
  async updateDefaultSlotConfig(
    actor: JwtPayload,
    dto: UpdateDefaultSlotConfigDto,
    ipAddress?: string,
  ) {
    const startTimeInput = (dto.startTime || '10:00 AM').trim();
    const startMins = parseTimeToMinutes(startTimeInput);
    if (startMins < 0) {
      throw new BadRequestException('Invalid start time format. Use e.g. "10:00 AM".');
    }

    const gapMinutes = dto.gapMinutes ?? 15;
    const stepMinutes = dto.durationMinutes + gapMinutes;

    const formatMinutes = (totalMins: number): string => {
      const h24 = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
    };

    const generatedTimes: string[] = [];
    let cursorMins = startMins;
    for (let i = 0; i < dto.slotCount; i++) {
      if (cursorMins >= 24 * 60) {
        throw new BadRequestException(
          `Cannot fit ${dto.slotCount} slots of ${dto.durationMinutes}m (with ${gapMinutes}m gap) starting at ${startTimeInput} within a single day.`,
        );
      }
      generatedTimes.push(formatMinutes(cursorMins));
      cursorMins += stepMinutes;
    }

    this.defaultSlotConfig = {
      slotCount: dto.slotCount,
      durationMinutes: dto.durationMinutes,
      startTime: formatMinutes(startMins),
      gapMinutes,
      timeSlots: generatedTimes,
    };
    this.saveDefaultSlotConfig();

    const todayStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    const defaultNotes = 'Standard 1-on-1 consultation slot open for devotee bookings.';

    try {
      const existingSlotDates = await this.prisma.appointmentSlot.findMany({
        where: { date: { gte: todayStr } },
        distinct: ['date'],
        select: { date: true },
      });

      const targetDates = existingSlotDates.map((d: any) => d.date);

      if (targetDates.length > 0) {
        const activeBookings = await this.prisma.booking.findMany({
          where: {
            scheduledDate: { in: targetDates },
            status: { notIn: ['CANCELLED', 'REJECTED'] },
          },
          select: { scheduledDate: true, scheduledTime: true },
        });

        const bookedByDate = new Map<string, Set<string>>();
        for (const b of activeBookings) {
          if (!bookedByDate.has(b.scheduledDate)) {
            bookedByDate.set(b.scheduledDate, new Set());
          }
          bookedByDate.get(b.scheduledDate)!.add(b.scheduledTime);
        }

        await this.prisma.$transaction(async (tx) => {
          for (const d of targetDates) {
            const bookedSet = bookedByDate.get(d) || new Set<string>();
            await tx.appointmentSlot.deleteMany({
              where: {
                date: d,
                ...(bookedSet.size > 0
                  ? { startTime: { notIn: Array.from(bookedSet) } }
                  : {}),
              },
            });

            const unbookedNeeded = Math.max(0, dto.slotCount - bookedSet.size);
            const timesToCreate = generatedTimes
              .filter((t) => !bookedSet.has(t))
              .slice(0, unbookedNeeded);

            if (timesToCreate.length > 0) {
              await tx.appointmentSlot.createMany({
                data: timesToCreate.map((time) => ({
                  date: d,
                  startTime: time,
                  durationMinutes: dto.durationMinutes,
                  isPublished: true,
                  notes: defaultNotes,
                })),
                skipDuplicates: true,
              });
            }
          }
        });
      }

      try {
        await this.prisma.auditLog.create({
          data: {
            action: 'DEFAULT_SLOTS_CONFIGURED',
            actorId: actor.sub,
            actorEmail: actor.email,
            targetId: 'global-default-slots',
            ipAddress,
            details: {
              slotCount: dto.slotCount,
              durationMinutes: dto.durationMinutes,
              startTime: this.defaultSlotConfig.startTime,
              gapMinutes,
              timeSlots: generatedTimes,
            },
          },
        });
      } catch {}
    } catch (err: any) {
      this.logger.warn(`Prisma error in updateDefaultSlotConfig (${err.message}), updating fallback.`);
      this.initFallbackAvailability();
      this.initFallbackBookings();

      for (const d of Object.keys(this.fallbackAvailability.slots)) {
        if (d < todayStr) continue;
        const bookedSet = new Set(
          this.fallbackBookings
            .filter((b) => b.scheduledDate === d && !['CANCELLED', 'REJECTED'].includes(b.status))
            .map((b) => b.scheduledTime),
        );
        const preserved = (this.fallbackAvailability.slots[d] || []).filter((s) =>
          bookedSet.has(s.startTime),
        );
        const unbookedNeeded = Math.max(0, dto.slotCount - bookedSet.size);
        const newSlots = generatedTimes
          .filter((t) => !bookedSet.has(t))
          .slice(0, unbookedNeeded)
          .map((t) => ({
            id: `slot-${d}-${t.replace(/[^a-zA-Z0-9]/g, '')}`,
            date: d,
            startTime: t,
            durationMinutes: dto.durationMinutes,
            isPublished: true,
            notes: defaultNotes,
          }));
        this.fallbackAvailability.slots[d] = [...preserved, ...newSlots];
      }
      this.saveFallbackAvailability();
    }

    this.eventsService?.emitSlotsChanged({ action: 'DEFAULT_CONFIG_UPDATED' });

    return {
      message: `Default schedule updated to ${dto.slotCount} slots (${dto.durationMinutes}m each) starting at ${this.defaultSlotConfig.startTime}.`,
      ...this.defaultSlotConfig,
    };
  }

  /**
   * Get recurring blocked weekdays (0 = Sunday .. 6 = Saturday).
   */
  async getBlockedWeekdays() {
    return {
      blockedWeekdays: this.blockedWeekdaysConfig.blockedWeekdays,
      reason: this.blockedWeekdaysConfig.reason,
    };
  }

  /**
   * Update recurring blocked weekdays (Admin/Superadmin only).
   */
  async updateBlockedWeekdays(
    actor: JwtPayload,
    dto: UpdateBlockedWeekdaysDto,
    ipAddress?: string,
  ) {
    const cleanWeekdays = Array.from(
      new Set(
        (dto.blockedWeekdays || [])
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6),
      ),
    ).sort((a, b) => a - b);

    const cleanReason = dto.reason?.trim() || 'Weekly Sanctuary Off';

    this.blockedWeekdaysConfig = {
      blockedWeekdays: cleanWeekdays,
      reason: cleanReason,
    };
    this.saveBlockedWeekdays();

    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'WEEKDAYS_BLOCK_UPDATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: 'global-blocked-weekdays',
          ipAddress,
          details: {
            blockedWeekdays: cleanWeekdays,
            reason: cleanReason,
          },
        },
      });
    } catch {}

    this.eventsService?.emitSlotsChanged({ action: 'WEEKDAYS_UPDATED', date: 'all' });

    return {
      message:
        cleanWeekdays.length > 0
          ? 'Weekly blocked days updated successfully.'
          : 'All weekly day blocks cleared.',
      blockedWeekdays: cleanWeekdays,
      reason: cleanReason,
    };
  }

  /**
   * Get global video consultation meeting link.
   */
  async getGlobalMeetingLink() {
    return {
      meetLink: this.globalMeetingLink,
    };
  }

  /**
   * Set global video consultation meeting link and update all active/upcoming bookings.
   */
  async updateGlobalMeetingLink(
    actor: JwtPayload,
    rawMeetLink: string,
    ipAddress?: string,
  ) {
    const cleanLink = (rawMeetLink || '').trim();
    if (!/^https?:\/\/.+/i.test(cleanLink)) {
      throw new BadRequestException('Meeting link must be a valid URL starting with http:// or https://');
    }

    this.globalMeetingLink = cleanLink;
    this.saveGlobalMeetingLink();

    const applyMeetLinkToNotes = (notes?: string | null): string => {
      const base = (notes || '').replace(/\s*\|\s*MeetLink:\s*https?:\/\/[^\s|]+/gi, '').replace(/MeetLink:\s*https?:\/\/[^\s|]+/gi, '').trim();
      return base ? `${base} | MeetLink: ${cleanLink}` : `MeetLink: ${cleanLink}`;
    };

    let updatedCount = 0;

    try {
      const activeBookings = await this.prisma.booking.findMany({
        where: {
          status: { notIn: ['CANCELLED', 'REJECTED', 'COMPLETED'] },
        },
        select: { id: true, notes: true },
      });

      if (activeBookings.length > 0) {
        await this.prisma.$transaction(
          activeBookings.map((b: any) =>
            this.prisma.booking.update({
              where: { id: b.id },
              data: { notes: applyMeetLinkToNotes(b.notes) },
            }),
          ),
        );
        updatedCount += activeBookings.length;
      }

      try {
        await this.prisma.auditLog.create({
          data: {
            action: 'GLOBAL_MEETING_LINK_UPDATED',
            actorId: actor.sub,
            actorEmail: actor.email,
            targetId: 'global-meeting-link',
            ipAddress,
            details: {
              meetLink: cleanLink,
              updatedBookingsCount: updatedCount,
            },
          },
        });
      } catch {}
    } catch (err: any) {
      this.logger.warn(`Prisma error in updateGlobalMeetingLink (${err.message}), updating fallback.`);
    }

    this.initFallbackBookings();
    let fallbackUpdated = 0;
    for (const fb of this.fallbackBookings) {
      if (!['CANCELLED', 'REJECTED', 'COMPLETED'].includes(fb.status)) {
        fb.meetLink = cleanLink;
        fb.notes = applyMeetLinkToNotes(fb.notes);
        fb.updatedAt = new Date().toISOString();
        fallbackUpdated++;
      }
    }
    if (fallbackUpdated > 0) {
      this.saveFallbackBookings();
    }

    this.eventsService?.emitSlotsChanged({ action: 'MEETING_LINK_UPDATED', date: 'all' });
    this.eventsService?.emitBookingChanged({
      action: 'UPDATED' as any,
      bookingId: 'all',
      userId: '',
    });

    return {
      message: `Meeting link updated across all upcoming consultations (${Math.max(updatedCount, fallbackUpdated)} updated).`,
      meetLink: cleanLink,
      updatedCount: Math.max(updatedCount, fallbackUpdated),
    };
  }

  /**
   * Get join button unlock window settings.
   */
  getJoinWindowConfig() {
    return {
      lockEnabled: this.joinWindowConfig.lockEnabled,
      unlockMinutesBefore: this.joinWindowConfig.unlockMinutesBefore,
      meetLink: this.globalMeetingLink,
    };
  }

  /**
   * Update join button unlock window settings (Admin/Superadmin only).
   */
  async updateJoinWindowConfig(
    actor: JwtPayload,
    dto: UpdateJoinWindowDto,
    ipAddress?: string,
  ) {
    const lockEnabled = Boolean(dto.lockEnabled);
    const unlockMinutesBefore = Math.max(0, Math.min(1440, Math.round(Number(dto.unlockMinutesBefore) || 0)));

    this.joinWindowConfig = {
      lockEnabled,
      unlockMinutesBefore,
    };
    this.saveJoinWindowConfig();

    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'JOIN_WINDOW_UPDATED',
          actorId: actor.sub,
          actorEmail: actor.email,
          targetId: 'global-join-window',
          ipAddress,
          details: {
            lockEnabled,
            unlockMinutesBefore,
          },
        },
      });
    } catch {}

    this.eventsService?.emitSlotsChanged({ action: 'JOIN_WINDOW_UPDATED', date: 'all' });

    return {
      message: lockEnabled
        ? `Join button will unlock ${unlockMinutesBefore} minute${unlockMinutesBefore === 1 ? '' : 's'} before each slot.`
        : 'Time lock disabled — Join button is unlocked for all active bookings.',
      lockEnabled,
      unlockMinutesBefore,
    };
  }
}

