import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import { Resend } from 'resend';

export interface ConsultationEmailData {
  seekerEmail: string;
  seekerName: string;
  serviceTitle: string;
  astrologerName: string;
  scheduledDate: string;
  scheduledTime: string;
  meetLink: string;
  price: string | number;
}

@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter | null = null;
  private resend: Resend | null = null;

  constructor() {
    this.initializeTransporter();
    if (process.env.RESEND_API_KEY) {
      this.resend = new Resend(process.env.RESEND_API_KEY);
      this.logger.log('EmailService configured with Resend API for cloud email delivery.');
    }
  }

  private initializeTransporter() {
    const user = (process.env.EMAIL_USER || process.env.SMTP_USER || '').trim();
    const pass = (process.env.EMAIL_PASS || process.env.SMTP_PASS || '').trim();
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT) || 465;
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;

    if (user && pass) {
      // If user is a Gmail address, always route through Gmail SMTP regardless of custom SMTP_HOST
      const isGmail = user.toLowerCase().endsWith('@gmail.com') || (host && host.toLowerCase().includes('gmail'));
      
      if (isGmail) {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user, pass },
        });
        this.logger.log(`EmailService configured with Gmail SMTP for account: ${user}`);
      } else if (host) {
        this.transporter = nodemailer.createTransport({
          host,
          port,
          secure,
          auth: { user, pass },
        });
        this.logger.log(`EmailService configured with SMTP host ${host}:${port} for account: ${user}`);
      } else {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user, pass },
        });
        this.logger.log(`EmailService configured with Gmail SMTP for account: ${user}`);
      }
    } else {
      this.logger.warn(
        'EMAIL_USER / SMTP_USER or EMAIL_PASS / SMTP_PASS is not defined in environment. Email sending will be logged to console in simulated mode.',
      );
    }
  }

  async onModuleInit() {
    if (this.transporter) {
      try {
        await this.transporter.verify();
        this.logger.log('Gmail SMTP server connection verified successfully.');
      } catch (err: any) {
        this.logger.error(`Gmail SMTP verification failed: ${err.message}`);
      }
    }
  }

  async verifyConnection(): Promise<boolean> {
    if (!this.transporter) return false;
    try {
      await this.transporter.verify();
      return true;
    } catch {
      return false;
    }
  }

  private getSender(forTransporter = false): string {
    const user = (process.env.EMAIL_USER || process.env.SMTP_USER || '').trim();
    if (forTransporter && user) {
      return `"AstroVD Vedic Sanctuary" <${user}>`;
    }
    if (process.env.EMAIL_FROM && !process.env.EMAIL_FROM.includes('resend.dev')) {
      return process.env.EMAIL_FROM;
    }
    return user ? `"AstroVD Vedic Sanctuary" <${user}>` : 'AstroVD <noreply@astrovd.com>';
  }

  /**
   * Helper to render a clean, easily copyable monospace OTP code for email clients
   */
  private renderOtpDigitsHtml(otp: string): string {
    const cleanOtp = String(otp || '').trim();

    return `
      <!-- Clean Copyable OTP -->
      <div style="margin: 4px auto; text-align: center;">
        <span style="display: inline-block; font-family: 'Courier New', Courier, monospace; font-size: 28px; font-weight: 600; color: #4E1028; letter-spacing: 10px; padding-left: 10px; line-height: 1.25; user-select: all; -webkit-user-select: all;">${cleanOtp}</span>
      </div>
    `;
  }

  async sendConsultationConfirmation(data: ConsultationEmailData): Promise<boolean> {
    const formattedPrice = typeof data.price === 'number' && data.price === 0 ? '100% Free' : `₹${data.price}`;
    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your AstroVD Consultation Confirmation</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #F6F3EE; margin: 0; padding: 28px 14px; color: #2D2624; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 480px; margin: 0 auto; background: #FFFFFF; border-radius: 18px; overflow: hidden; border: 1px solid #EAE3DA; box-shadow: 0 10px 28px rgba(78, 16, 40, 0.06);">
    <!-- Refined Soft-Wine & Champagne Gold Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #6B1A3A 0%, #4E1028 100%); padding: 22px 20px 20px 20px; text-align: center; border-bottom: 2px solid #D9BA7C;">
        <div style="display: inline-block; width: 34px; height: 34px; line-height: 32px; border-radius: 50%; background: rgba(217, 186, 124, 0.14); border: 1px solid rgba(232, 207, 160, 0.45); text-align: center; margin-bottom: 7px;">
          <span style="font-size: 17px; color: #E8CFA0; font-family: Georgia, serif; font-weight: 400;">&#2384;</span>
        </div>
        <h1 style="color: #FFFDF9; margin: 0; font-size: 18px; font-weight: 600; letter-spacing: 2.8px; text-transform: uppercase;">AstroVD</h1>
        <p style="color: #E8CFA0; margin: 4px 0 0 0; font-size: 10px; font-weight: 500; text-transform: uppercase; letter-spacing: 1.8px;">Consultation Confirmed</p>
      </td>
    </tr>

    <!-- Clean Airy Body -->
    <tr>
      <td style="padding: 26px 24px 24px 24px;">
        <div style="text-align: center; margin-bottom: 18px;">
          <span style="display: inline-block; background: #ECFDF5; color: #15803D; border: 1px solid #BBF7D0; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 500; letter-spacing: 0.2px;">
            ● 1-on-1 Sanctum Session Confirmed
          </span>
          <h2 style="font-size: 18px; color: #2D2624; margin: 12px 0 6px 0; font-weight: 600; letter-spacing: -0.01em;">
            Namaste, ${data.seekerName || 'Devotee'}
          </h2>
          <p style="font-size: 13.5px; line-height: 1.6; color: #665E5B; margin: 0; font-weight: 400;">
            Your consultation with <span style="color: #2D2624; font-weight: 500;">${data.astrologerName}</span> is confirmed.
          </p>
        </div>

        <!-- Clean Session Details Card -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: #FAF8F5; border: 1px solid #EBE4DC; border-radius: 14px; margin: 0 0 20px 0; font-size: 13px;">
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #857D78; font-weight: 400; width: 38%;">Service</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #6B1A3A; font-weight: 600; text-align: right;">${data.serviceTitle}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #857D78; font-weight: 400;">Date</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #2D2624; font-weight: 500; text-align: right;">${data.scheduledDate}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #857D78; font-weight: 400;">Time</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #2D2624; font-weight: 500; text-align: right;">${data.scheduledTime} IST</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #857D78; font-weight: 400;">Dakshina</td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #EDE6DE; color: #15803D; font-weight: 600; text-align: right;">${formattedPrice}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; color: #857D78; font-weight: 400;">Mode</td>
            <td style="padding: 12px 16px; color: #2D2624; font-weight: 500; text-align: right;">Google Meet Video</td>
          </tr>
        </table>

        <!-- Green Google Meet Section & CTA -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 14px; margin: 0 0 18px 0;">
          <tr>
            <td style="padding: 16px; text-align: center;">
              <a href="${data.meetLink}" target="_blank" style="display: block; background: linear-gradient(135deg, #16A34A 0%, #15803D 100%); color: #FFFFFF !important; text-decoration: none; padding: 12.5px 24px; border-radius: 10px; font-weight: 500; font-size: 13.5px; letter-spacing: 0.2px; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.22); text-align: center;">
                Join Google Meet Sanctum &rarr;
              </a>
              <p style="font-size: 11px; color: #166534; margin: 10px 0 0 0; line-height: 1.4; word-break: break-all;">
                Private Link: <a href="${data.meetLink}" style="color: #15803D; font-weight: 500; text-decoration: underline;">${data.meetLink}</a>
              </p>
            </td>
          </tr>
        </table>

        <p style="font-size: 12px; color: #78706C; text-align: center; margin: 0; line-height: 1.5;">
          Manage or reschedule anytime in <a href="${frontendUrl}/dashboard?tab=consultations" style="color: #6B1A3A; font-weight: 500; text-decoration: underline;">My Consultations</a>.
        </p>
      </td>
    </tr>

    <!-- Soft Clean Footer -->
    <tr>
      <td style="background: #FAF8F5; border-top: 1px solid #EDE6DE; padding: 13px 20px; text-align: center; font-size: 11px; color: #8D847F; line-height: 1.5; font-weight: 400;">
        <span style="color: #6E6560; font-weight: 500;">AstroVD</span> &bull; Sacred Vedic Sanctuary<br>
        Sent to <span style="color: #6E6560; font-weight: 500;">${data.seekerEmail}</span>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    try {
      if (this.transporter) {
        try {
          const result = await this.transporter.sendMail({
            from: this.getSender(true),
            to: data.seekerEmail,
            subject: `Confirmed: Consultation with ${data.astrologerName} - AstroVD`,
            html: htmlContent,
          });
          this.logger.log(`Consultation confirmation email sent via Gmail SMTP to ${data.seekerEmail}. Message ID: ${result.messageId}`);
          return true;
        } catch (transporterErr: any) {
          this.logger.warn(`Gmail SMTP consultation email delivery failed for ${data.seekerEmail}: ${transporterErr.message}. Trying Resend...`);
        }
      }

      if (this.resend) {
        const res = await this.resend.emails.send({
          from: this.getSender(false),
          to: data.seekerEmail,
          subject: `Confirmed: Consultation with ${data.astrologerName} - AstroVD`,
          html: htmlContent,
        });
        if (!res.error) {
          this.logger.log(`Consultation confirmation email sent via Resend to ${data.seekerEmail}. ID: ${res.data?.id}`);
          return true;
        }
        this.logger.warn(`Resend consultation email delivery warning: ${res.error.message}`);
      }

      if (!this.transporter && !this.resend) {
        this.logger.log(`[SIMULATED EMAIL] To: ${data.seekerEmail} | Subject: Confirmed: Consultation with ${data.astrologerName} | Meet Link: ${data.meetLink}`);
        return true;
      }
      return false;
    } catch (error: any) {
      this.logger.error(`Failed to send consultation email to ${data.seekerEmail}: ${error.message}`);
      return false;
    }
  }

  async sendPasswordResetEmail(data: {
    toEmail: string;
    userName?: string;
    resetUrl: string;
  }): Promise<boolean> {
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your AstroVD Password</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F6F4F0; margin: 0; padding: 24px 12px; color: #29252A; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 20px; overflow: hidden; border: 1px solid #E7E2E0; box-shadow: 0 14px 40px rgba(100,20,59,0.08);">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #64143B 0%, #460E28 100%); padding: 32px 24px; text-align: center; border-bottom: 3px solid #C69255;">
        <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; border-radius: 50%; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.25); text-align: center; margin-bottom: 8px;">
          <span style="font-size: 20px;">🔑</span>
        </div>
        <h1 style="color: #FAF7F2; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 2px; font-family: 'Cinzel', 'Playfair Display', Georgia, serif; text-transform: uppercase;">AstroVD</h1>
        <p style="color: #E7C99B; margin: 4px 0 0 0; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 2.5px;">Sacred Vedic Sanctuary</p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding: 32px 28px;">
        <div style="margin-bottom: 16px;">
          <span style="background: #FAF0EB; color: #C65A32; border: 1px solid #F5DDD2; padding: 5px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; display: inline-block;">
            🛡️ Account Security
          </span>
        </div>

        <h2 style="font-size: 22px; color: #64143B; margin: 0 0 10px 0; font-family: 'Cinzel', 'Playfair Display', Georgia, serif; font-weight: 700;">
          Namaste, ${data.userName || 'Devotee'} 🙏
        </h2>
        <p style="font-size: 14px; line-height: 1.6; color: #524741; margin: 0 0 14px 0;">
          We received a request to recover access to your sacred AstroVD account associated with <strong>${data.toEmail}</strong>.
        </p>
        <p style="font-size: 14px; line-height: 1.6; color: #524741; margin: 0 0 24px 0;">
          Click the secure button below to establish a new password for your account. This link is valid for <strong>1 hour</strong>:
        </p>

        <!-- CTA Button -->
        <div style="text-align: center; margin: 28px 0;">
          <a href="${data.resetUrl}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #64143B 0%, #831843 100%); color: #ffffff; text-decoration: none; padding: 15px 36px; border-radius: 12px; font-weight: 700; font-size: 14px; letter-spacing: 0.5px; box-shadow: 0 4px 14px rgba(100,20,59,0.25);">
            🔑 Reset Account Password
          </a>
          <p style="font-size: 11px; color: #77727A; margin-top: 14px;">
            Or copy and paste this link in your browser: <br>
            <a href="${data.resetUrl}" style="color: #64143B; font-weight: 600; word-break: break-all;">${data.resetUrl}</a>
          </p>
        </div>

        <div style="background: #FAF8F5; border: 1px solid #E7E2E0; border-radius: 12px; padding: 14px 16px; font-size: 12px; color: #77727A; line-height: 1.5; margin-top: 24px;">
          🛡️ If you did not request a password reset, you can safely ignore this email. Your AstroVD account remains completely safe and secure.
        </div>

        <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #E7E2E0;">
          <p style="font-size: 14px; color: #64143B; margin: 0; font-weight: 700; font-family: 'Cinzel', Georgia, serif;">
            Har Har Mahadev 🙏
          </p>
          <p style="font-size: 12px; color: #77727A; margin: 4px 0 0 0;">
            The AstroVD Team
          </p>
        </div>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background: #FAF8F5; border-top: 1px solid #E7E2E0; padding: 20px 24px; text-align: center; font-size: 11px; color: #77727A; line-height: 1.5;">
        AstroVD • Sacred Vedic Sanctuary &amp; Spiritual Services<br>
        © 2026 AstroVD. All rights reserved.
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    try {
      if (this.transporter) {
        try {
          const result = await this.transporter.sendMail({
            from: this.getSender(true),
            to: data.toEmail,
            subject: 'Reset Your AstroVD Account Password',
            html: htmlContent,
          });
          this.logger.log(`Password reset email sent via Gmail SMTP to ${data.toEmail}. Message ID: ${result.messageId}`);
          return true;
        } catch (transporterErr: any) {
          this.logger.warn(`Gmail SMTP password reset delivery failed for ${data.toEmail}: ${transporterErr.message}. Trying Resend...`);
        }
      }

      if (this.resend) {
        const res = await this.resend.emails.send({
          from: this.getSender(false),
          to: data.toEmail,
          subject: 'Reset Your AstroVD Account Password',
          html: htmlContent,
        });
        if (!res.error) {
          this.logger.log(`Password reset email sent via Resend to ${data.toEmail}. ID: ${res.data?.id}`);
          return true;
        }
        this.logger.warn(`Resend password reset delivery warning: ${res.error.message}`);
      }

      if (!this.transporter && !this.resend) {
        this.logger.log(`[SIMULATED EMAIL] To: ${data.toEmail} | Subject: Reset Password | URL: ${data.resetUrl}`);
        return true;
      }
      return false;
    } catch (error: any) {
      this.logger.error(`Failed to send password reset email to ${data.toEmail}: ${error.message}`);
      return false;
    }
  }

  async sendVerificationOtpEmail(data: {
    toEmail: string;
    userName?: string;
    otp: string;
  }): Promise<boolean> {
    const otpHtml = this.renderOtpDigitsHtml(data.otp);

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AstroVD - Email Verification Code</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F6F4F0; margin: 0; padding: 24px 12px; color: #29252A; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 20px; overflow: hidden; border: 1px solid #E7E2E0; box-shadow: 0 14px 40px rgba(100,20,59,0.08);">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #64143B 0%, #460E28 100%); padding: 32px 24px; text-align: center; border-bottom: 3px solid #C69255;">
        <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; border-radius: 50%; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.25); text-align: center; margin-bottom: 8px;">
          <span style="font-size: 20px;">🕉️</span>
        </div>
        <h1 style="color: #FAF7F2; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 2px; font-family: 'Cinzel', 'Playfair Display', Georgia, serif; text-transform: uppercase;">AstroVD</h1>
        <p style="color: #E7C99B; margin: 4px 0 0 0; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 2.5px;">Sacred Vedic Sanctuary</p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding: 32px 28px;">
        <div style="margin-bottom: 16px;">
          <span style="background: #FAF0EB; color: #C65A32; border: 1px solid #F5DDD2; padding: 5px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; display: inline-block;">
            ✨ Email Verification
          </span>
        </div>

        <h2 style="font-size: 22px; color: #64143B; margin: 0 0 10px 0; font-family: 'Cinzel', 'Playfair Display', Georgia, serif; font-weight: 700;">
          Namaste, ${data.userName || 'Devotee'} 🙏
        </h2>
        <p style="font-size: 14px; line-height: 1.6; color: #524741; margin: 0 0 20px 0;">
          Thank you for joining our sacred Vedic community. Please enter the 6-digit verification code below to verify your email address:
        </p>

        <!-- Modern Luxury OTP Pass Card -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: #FAF8F5; border: 1.5px solid #E7E2E0; border-radius: 16px; margin: 24px 0; text-align: center;">
          <tr>
            <td style="padding: 24px 16px;">
              <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #77727A; margin-bottom: 14px;">
                SECURITY VERIFICATION CODE
              </div>

              ${otpHtml}

              <div style="margin-top: 16px;">
                <span style="display: inline-block; background: #FFF1E7; border: 1px solid #F4C9AF; border-radius: 20px; padding: 5px 14px; font-size: 12px; font-weight: 600; color: #B54708;">
                  ⏱️ Valid for 10 minutes
                </span>
              </div>
            </td>
          </tr>
        </table>

        <!-- Security Note -->
        <div style="background: #FAF9F7; border: 1px solid #EAE4DF; border-radius: 12px; padding: 12px 16px; font-size: 12px; color: #77727A; line-height: 1.5; margin-top: 20px;">
          🛡️ <strong>Security Tip:</strong> Never share this code with anyone. AstroVD staff will never ask for your verification code. If you did not create an account, you can safely disregard this email.
        </div>

        <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #E7E2E0;">
          <p style="font-size: 14px; color: #64143B; margin: 0; font-weight: 700; font-family: 'Cinzel', Georgia, serif;">
            Har Har Mahadev 🙏
          </p>
          <p style="font-size: 12px; color: #77727A; margin: 4px 0 0 0;">
            The AstroVD Team
          </p>
        </div>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background: #FAF8F5; border-top: 1px solid #E7E2E0; padding: 20px 24px; text-align: center; font-size: 11px; color: #77727A; line-height: 1.5;">
        AstroVD • Sacred Vedic Sanctuary &amp; Spiritual Services<br>
        © 2026 AstroVD. All rights reserved.
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    try {
      if (this.transporter) {
        try {
          const result = await this.transporter.sendMail({
            from: this.getSender(true),
            to: data.toEmail,
            subject: `${data.otp} is your AstroVD verification code`,
            html: htmlContent,
          });
          this.logger.log(`Verification OTP email sent via Gmail SMTP to ${data.toEmail}. Message ID: ${result.messageId}`);
          return true;
        } catch (transporterErr: any) {
          this.logger.warn(`Gmail SMTP verification OTP delivery failed for ${data.toEmail}: ${transporterErr.message}. Trying Resend...`);
        }
      }

      if (this.resend) {
        const res = await this.resend.emails.send({
          from: this.getSender(false),
          to: data.toEmail,
          subject: `${data.otp} is your AstroVD verification code`,
          html: htmlContent,
        });
        if (!res.error) {
          this.logger.log(`Verification OTP email sent via Resend to ${data.toEmail}. ID: ${res.data?.id}`);
          return true;
        }
        this.logger.warn(`Resend verification OTP delivery warning: ${res.error.message}`);
      }

      if (!this.transporter && !this.resend) {
        this.logger.log(`[SIMULATED EMAIL] To: ${data.toEmail} | Subject: Verification Code | OTP: ${data.otp}`);
        return true;
      }
      return false;
    } catch (error: any) {
      this.logger.error(`Failed to send verification OTP email to ${data.toEmail}: ${error.message}`);
      return false;
    }
  }

  async sendInvitationEmail(data: {
    toEmail: string;
    role: 'ADMIN' | 'USER';
    otp: string;
    inviterName?: string;
  }): Promise<boolean> {
    const roleTitle = data.role === 'ADMIN' ? 'Platform Administrator' : 'Devotee Seeker';
    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const acceptUrl = `${frontendUrl}/accept-invitation?email=${encodeURIComponent(data.toEmail)}&otp=${encodeURIComponent(data.otp)}&role=${encodeURIComponent(data.role)}`;
    const otpHtml = this.renderOtpDigitsHtml(data.otp);

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AstroVD - Invitation</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #F6F3EE; margin: 0; padding: 28px 14px; color: #2D2624; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 440px; margin: 0 auto; background: #FFFFFF; border-radius: 18px; overflow: hidden; border: 1px solid #EAE3DA; box-shadow: 0 10px 28px rgba(78, 16, 40, 0.06);">
    <!-- Refined Soft-Wine & Champagne Gold Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #6B1A3A 0%, #4E1028 100%); padding: 22px 20px 20px 20px; text-align: center; border-bottom: 2px solid #D9BA7C;">
        <div style="display: inline-block; width: 34px; height: 34px; line-height: 32px; border-radius: 50%; background: rgba(217, 186, 124, 0.14); border: 1px solid rgba(232, 207, 160, 0.45); text-align: center; margin-bottom: 7px;">
          <span style="font-size: 17px; color: #E8CFA0; font-family: Georgia, serif; font-weight: 400;">&#2384;</span>
        </div>
        <h1 style="color: #FFFDF9; margin: 0; font-size: 18px; font-weight: 600; letter-spacing: 2.8px; text-transform: uppercase;">AstroVD</h1>
        <p style="color: #E8CFA0; margin: 4px 0 0 0; font-size: 10px; font-weight: 500; text-transform: uppercase; letter-spacing: 1.8px;">Platform Invitation</p>
      </td>
    </tr>

    <!-- Clean Airy Body -->
    <tr>
      <td style="padding: 26px 24px 24px 24px; text-align: center;">
        <h2 style="font-size: 18px; color: #2D2624; margin: 0 0 8px 0; font-weight: 600; letter-spacing: -0.01em;">
          You're Invited to Join
        </h2>
        <p style="font-size: 13.5px; line-height: 1.6; color: #665E5B; margin: 0; font-weight: 400;">
          ${data.inviterName ? `<span style="color: #2D2624; font-weight: 500;">${data.inviterName}</span> has invited you` : 'You have been invited'} to join <span style="color: #2D2624; font-weight: 500;">AstroVD</span>
        </p>
        <div style="margin: 10px 0 22px 0;">
          <span style="display: inline-block; white-space: nowrap; color: #6B1A3A; background: #FAF3F5; padding: 4px 12px; border-radius: 999px; border: 1px solid #EDD7DE; font-size: 11.5px; font-weight: 500; letter-spacing: 0.2px;">
            ${roleTitle} (${data.role})
          </span>
        </div>

        <!-- Subtle Verification Code Box -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: #FAF8F5; border: 1px solid #EBE4DC; border-radius: 14px; margin: 0 0 22px 0;">
          <tr>
            <td style="padding: 18px 14px; text-align: center;">
              <div style="font-size: 10px; font-weight: 500; letter-spacing: 1.4px; text-transform: uppercase; color: #857D78; margin-bottom: 10px;">
                Verification Code
              </div>

              ${otpHtml}

              <div style="margin-top: 10px; font-size: 11.5px; color: #8A7F78; font-weight: 400;">
                Valid for <span style="color: #6B1A3A; font-weight: 500;">1 minute (60s)</span>
              </div>
            </td>
          </tr>
        </table>

        <!-- Primary CTA Button -->
        <div style="margin: 0;">
          <a href="${acceptUrl}" target="_blank" style="display: block; background: linear-gradient(135deg, #6B1A3A 0%, #52112B 100%); color: #FFFDF9 !important; padding: 12.5px 24px; border-radius: 10px; text-decoration: none; font-weight: 500; font-size: 13.5px; letter-spacing: 0.2px; box-shadow: 0 4px 12px rgba(107, 26, 58, 0.18); text-align: center;">
            Accept Invitation &rarr;
          </a>
        </div>
      </td>
    </tr>

    <!-- Soft Clean Footer -->
    <tr>
      <td style="background: #FAF8F5; border-top: 1px solid #EDE6DE; padding: 13px 20px; text-align: center; font-size: 11px; color: #8D847F; line-height: 1.5; font-weight: 400;">
        <span style="color: #6E6560; font-weight: 500;">AstroVD</span> &bull; Sacred Vedic Sanctuary<br>
        Sent to <span style="color: #6E6560; font-weight: 500;">${data.toEmail}</span>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    try {
      if (this.transporter) {
        try {
          const result = await this.transporter.sendMail({
            from: this.getSender(true),
            to: data.toEmail,
            subject: `You've been invited to AstroVD as ${data.role} (Code: ${data.otp})`,
            html: htmlContent,
          });
          this.logger.log(`Invitation email sent via Gmail SMTP to ${data.toEmail}. Message ID: ${result.messageId}`);
          return true;
        } catch (transporterErr: any) {
          this.logger.warn(`Gmail SMTP invitation delivery failed for ${data.toEmail}: ${transporterErr.message}. Trying Resend...`);
        }
      }

      if (this.resend) {
        const res = await this.resend.emails.send({
          from: this.getSender(false),
          to: data.toEmail,
          subject: `You've been invited to AstroVD as ${data.role} (Code: ${data.otp})`,
          html: htmlContent,
        });
        if (!res.error) {
          this.logger.log(`Invitation email sent via Resend to ${data.toEmail}. ID: ${res.data?.id}`);
          return true;
        }
        this.logger.warn(`Resend invitation delivery warning: ${res.error.message}`);
      }

      if (!this.transporter && !this.resend) {
        this.logger.log(`[SIMULATED EMAIL] To: ${data.toEmail} | Subject: Invitation (${data.role}) | Code: ${data.otp} | Accept URL: ${acceptUrl}`);
        return true;
      }
      return false;
    } catch (error: any) {
      this.logger.error(`Failed to send invitation email to ${data.toEmail}: ${error.message}`);
      return false;
    }
  }
}
