import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EmailService } from './email.service.js';
import nodemailer from 'nodemailer';

vi.mock('nodemailer');

describe('EmailService (Gmail SMTP)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should initialize transporter with gmail service when credentials are provided', () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'abcdefghijklmnop';

    const mockCreateTransport = vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: vi.fn().mockResolvedValue({ messageId: 'msg-123' }),
    } as any);

    const service = new EmailService();
    expect(mockCreateTransport).toHaveBeenCalledWith({
      service: 'gmail',
      auth: {
        user: 'test@gmail.com',
        pass: 'abcdefghijklmnop',
      },
    });
  });

  it('should send consultation confirmation email via nodemailer', async () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'abcdefghijklmnop';

    const mockSendMail = vi.fn().mockResolvedValue({ messageId: 'msg-consultation-1' });
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: mockSendMail,
    } as any);

    const service = new EmailService();
    const result = await service.sendConsultationConfirmation({
      seekerEmail: 'seeker@example.com',
      seekerName: 'Devotee Aarav',
      serviceTitle: 'Kundli Milan',
      astrologerName: 'Dr. Pandit Vishal Dubey',
      scheduledDate: '2026-11-20',
      scheduledTime: '10:00 AM',
      meetLink: 'https://meet.google.com/abc-defg-hij',
      price: 501,
    });

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const callArgs = mockSendMail.mock.calls[0][0];
    expect(callArgs.to).toBe('seeker@example.com');
    expect(callArgs.subject).toContain('Confirmed: Consultation with Dr. Pandit Vishal Dubey');
    expect(callArgs.html).toContain('Devotee Aarav');
    expect(callArgs.html).toContain('https://meet.google.com/abc-defg-hij');
  });

  it('should send password reset email via nodemailer', async () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'abcdefghijklmnop';

    const mockSendMail = vi.fn().mockResolvedValue({ messageId: 'msg-reset-1' });
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: mockSendMail,
    } as any);

    const service = new EmailService();
    const result = await service.sendPasswordResetEmail({
      toEmail: 'user@example.com',
      userName: 'Aarav Sharma',
      resetUrl: 'http://localhost:3000/reset-password?token=secret123',
    });

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const callArgs = mockSendMail.mock.calls[0][0];
    expect(callArgs.to).toBe('user@example.com');
    expect(callArgs.subject).toBe('Reset Your AstroVD Account Password');
    expect(callArgs.html).toContain('http://localhost:3000/reset-password?token=secret123');
  });

  it('should handle sendMail errors gracefully and return false', async () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'abcdefghijklmnop';

    const mockSendMail = vi.fn().mockRejectedValue(new Error('SMTP connection timeout'));
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: mockSendMail,
    } as any);

    const service = new EmailService();
    const result = await service.sendPasswordResetEmail({
      toEmail: 'user@example.com',
      resetUrl: 'http://localhost:3000/reset-password?token=secret123',
    });

    expect(result).toBe(false);
  });

  it('should log and return true in simulated mode when credentials are missing', async () => {
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASS;

    const service = new EmailService();
    const result = await service.sendPasswordResetEmail({
      toEmail: 'simulated@example.com',
      resetUrl: 'http://localhost:3000/reset-password?token=test',
    });

    expect(result).toBe(true);
  });

  it('should send invitation email with OTP and accept-invitation link for ADMIN role', async () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'abcdefghijklmnop';
    process.env.FRONTEND_URL = 'http://localhost:3000';

    const mockSendMail = vi.fn().mockResolvedValue({ messageId: 'msg-invite-admin' });
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: mockSendMail,
    } as any);

    const service = new EmailService();
    const result = await service.sendInvitationEmail({
      toEmail: 'panditji@astrovd.com',
      role: 'ADMIN',
      otp: '789123',
      inviterName: 'Super Admin Owner',
    });

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const callArgs = mockSendMail.mock.calls[0][0];
    expect(callArgs.to).toBe('panditji@astrovd.com');
    expect(callArgs.subject).toContain('ADMIN');
    expect(callArgs.subject).toContain('789123');
    expect(callArgs.html).toContain('789123');
    expect(callArgs.html).toContain('http://localhost:3000/accept-invitation?email=panditji%40astrovd.com&otp=789123');
    expect(callArgs.html).toContain('Super Admin Owner');
    expect(callArgs.html).toContain('Platform Administrator');
  });

  it('should send invitation email with OTP and accept-invitation link for USER role', async () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'abcdefghijklmnop';
    process.env.FRONTEND_URL = 'http://localhost:3000';

    const mockSendMail = vi.fn().mockResolvedValue({ messageId: 'msg-invite-user' });
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: mockSendMail,
    } as any);

    const service = new EmailService();
    const result = await service.sendInvitationEmail({
      toEmail: 'devotee@example.com',
      role: 'USER',
      otp: '654321',
    });

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const callArgs = mockSendMail.mock.calls[0][0];
    expect(callArgs.to).toBe('devotee@example.com');
    expect(callArgs.subject).toContain('USER');
    expect(callArgs.subject).toContain('654321');
    expect(callArgs.html).toContain('654321');
    expect(callArgs.html).toContain('http://localhost:3000/accept-invitation?email=devotee%40example.com&otp=654321');
    expect(callArgs.html).toContain('Devotee Seeker');
  });
});

