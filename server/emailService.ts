export interface EmailSendResult {
  deliveredLive: boolean;
  provider: string;
  error?: string;
  htmlBody: string;
  textBody: string;
}

export interface EmailServiceConfig {
  resendApiKey?: string;
  sendgridApiKey?: string;
  webhookUrl?: string;
  fromAddress?: string;
}

function getEmailConfig(): EmailServiceConfig {
  return {
    resendApiKey: process.env.RESEND_API_KEY?.trim() || undefined,
    sendgridApiKey: process.env.SENDGRID_API_KEY?.trim() || undefined,
    webhookUrl: process.env.SMTP_WEBHOOK_URL?.trim() || undefined,
    fromAddress: process.env.MAIL_FROM?.trim() || 'MarkIt Campus <onboarding@resend.dev>',
  };
}

function escapeHtml(text?: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildAdminAccessEmailHtml(params: {
  schoolName: string;
  schoolCode: string;
  principalName: string;
  adminEmail: string;
  temporaryPassword: string;
  otpCode: string;
  loginUrl?: string;
}): { subject: string; htmlBody: string; textBody: string } {
  const subject = `MarkIt Admin Access & Verification Code — ${params.schoolName}`;
  const htmlBody = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(135deg, #091d4a 0%, #14367a 100%); color: #ffffff; padding: 22px 24px; border-radius: 12px;">
      <p style="margin: 0; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.8;">MarkIt Multi-School Access</p>
      <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">${escapeHtml(params.schoolName)}</h1>
      <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">School Code: <strong>${escapeHtml(params.schoolCode)}</strong></p>
    </div>
    <div style="background: #ffffff; padding: 22px 24px; border-radius: 12px; margin-top: 16px; border: 1px solid #e2e8f0; color: #0f172a;">
      <p style="margin: 0 0 12px; font-size: 14px;">Hello <strong>${escapeHtml(params.principalName)}</strong>,</p>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.55; color: #334155;">
        Super Admin has provisioned your Principal / Administrator portal access for <strong>${escapeHtml(params.schoolName)}</strong>.
      </p>
      <div style="background: #f1f5f9; padding: 14px 16px; border-radius: 10px; margin-bottom: 16px;">
        <div style="font-size: 12px; color: #475569; margin-bottom: 4px;">Login Email: <strong style="color: #091d4a;">${escapeHtml(params.adminEmail)}</strong></div>
        <div style="font-size: 12px; color: #475569;">Temporary Password: <strong style="color: #091d4a; font-family: monospace;">${escapeHtml(params.temporaryPassword)}</strong></div>
      </div>
      <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 16px; border-radius: 10px; text-align: center; margin-bottom: 16px;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #1d4ed8; font-weight: 700;">2-Step First-Login Verification OTP</div>
        <div style="font-size: 30px; letter-spacing: 0.25em; font-weight: 800; color: #091d4a; font-family: monospace; margin-top: 6px;">${escapeHtml(params.otpCode)}</div>
        <div style="font-size: 11px; color: #475569; margin-top: 6px;">Sign in with your Email + Temporary Password, verify this OTP, and set your custom password.</div>
      </div>
      <p style="margin: 0; font-size: 12px; color: #64748b;">If you did not expect this access invitation, please ignore this email.</p>
    </div>
  </div>`;

  const textBody = [
    `MarkIt Admin Access — ${params.schoolName} (${params.schoolCode})`,
    `Hello ${params.principalName},`,
    `Login Email: ${params.adminEmail}`,
    `Temporary Password: ${params.temporaryPassword}`,
    `2-Step Verification OTP Code: ${params.otpCode}`,
    `Sign in using your Email & Temporary Password, enter the OTP code, and set your new custom password.`,
  ].join('\n');

  return { subject, htmlBody, textBody };
}

export function buildAdminOtpEmailHtml(params: {
  schoolName: string;
  principalName: string;
  adminEmail: string;
  otpCode: string;
}): { subject: string; htmlBody: string; textBody: string } {
  const subject = `Your MarkIt Verification OTP (${params.otpCode}) — ${params.schoolName}`;
  const htmlBody = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0;">
    <div style="background: #091d4a; color: #ffffff; padding: 18px 22px; border-radius: 12px;">
      <h2 style="margin: 0; font-size: 18px;">2-Step Email Verification</h2>
      <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.85;">${escapeHtml(params.schoolName)}</p>
    </div>
    <div style="background: #ffffff; padding: 22px; border-radius: 12px; margin-top: 14px; border: 1px solid #e2e8f0;">
      <p style="margin: 0 0 12px; font-size: 14px;">Hello <strong>${escapeHtml(params.principalName)}</strong>,</p>
      <p style="margin: 0 0 14px; font-size: 14px; color: #334155;">Use this 6-digit OTP code to verify your Admin email and configure your permanent password:</p>
      <div style="background: #eff6ff; border: 1px dashed #3b82f6; padding: 14px; border-radius: 10px; text-align: center;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 0.25em; color: #091d4a; font-family: monospace;">${escapeHtml(params.otpCode)}</span>
      </div>
      <p style="margin: 14px 0 0; font-size: 12px; color: #64748b;">This verification code expires in 15 minutes.</p>
    </div>
  </div>`;

  const textBody = `Hello ${params.principalName}, your MarkIt 2-Step Verification OTP for ${params.schoolName} is: ${params.otpCode}. It expires in 15 minutes.`;
  return { subject, htmlBody, textBody };
}

export function buildManualDispatchEmailHtml(params: {
  schoolName: string;
  schoolCode: string;
  recipientName: string;
  toEmail: string;
  subject: string;
  bodyText: string;
  temporaryPassword?: string;
}): { subject: string; htmlBody: string; textBody: string } {
  const htmlBody = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(135deg, #091d4a 0%, #14367a 100%); color: #ffffff; padding: 22px 24px; border-radius: 12px;">
      <p style="margin: 0; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.8;">MarkIt Portal Access</p>
      <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">${escapeHtml(params.schoolName)}</h1>
      <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">School Code: <strong>${escapeHtml(params.schoolCode)}</strong></p>
    </div>
    <div style="background: #ffffff; padding: 22px 24px; border-radius: 12px; margin-top: 16px; border: 1px solid #e2e8f0; color: #0f172a;">
      <p style="margin: 0 0 12px; font-size: 14px;">Hello <strong>${escapeHtml(params.recipientName)}</strong>,</p>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.55; color: #334155;">${escapeHtml(params.bodyText)}</p>
      <div style="background: #f1f5f9; padding: 14px 16px; border-radius: 10px;">
        <div style="font-size: 12px; color: #475569; margin-bottom: 4px;">Login Email / ID: <strong style="color: #091d4a;">${escapeHtml(params.toEmail)}</strong></div>
        ${params.temporaryPassword ? `<div style="font-size: 12px; color: #475569;">Temporary Password: <strong style="color: #091d4a; font-family: monospace;">${escapeHtml(params.temporaryPassword)}</strong></div>` : ''}
      </div>
    </div>
  </div>`;

  const textBody = [
    `${params.schoolName} (${params.schoolCode})`,
    `Hello ${params.recipientName},`,
    params.bodyText,
    `Login Email: ${params.toEmail}`,
    params.temporaryPassword ? `Temporary Password: ${params.temporaryPassword}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { subject: params.subject, htmlBody, textBody };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function buildRawMimeMessage(params: {
  fromEmail?: string;
  toEmail: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): string {
  const boundary = `markit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const cleanSubject = params.subject.replace(/[\r\n]+/g, ' ').trim();
  const encodedSubject = `=?UTF-8?B?${encodeUtf8Base64(cleanSubject)}?=`;
  const cleanTo = params.toEmail.replace(/[\r\n<>]+/g, '').trim();
  const cleanFrom = params.fromEmail?.replace(/[\r\n<>]+/g, '').trim();

  const headers: string[] = [];
  if (cleanFrom && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanFrom)) {
    headers.push(`From: ${cleanFrom}`);
    headers.push(`Reply-To: ${cleanFrom}`);
  }
  headers.push(`To: ${cleanTo}`);
  headers.push(`Subject: ${encodedSubject}`);
  headers.push('MIME-Version: 1.0');
  headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);

  const mime = [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeUtf8Base64(params.textBody),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeUtf8Base64(params.htmlBody),
    '',
    `--${boundary}--`,
  ].join('\r\n');

  return bytesToBase64Url(new TextEncoder().encode(mime));
}

export async function sendEmailViaProvider(params: {
  toEmail: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  gmailAccessToken?: string;
  gmailFromEmail?: string;
}): Promise<EmailSendResult> {
  const cfg = getEmailConfig();
  const to = params.toEmail.trim().toLowerCase();
  const gmailToken = params.gmailAccessToken?.trim();

  if (gmailToken) {
    try {
      const raw = buildRawMimeMessage({
        fromEmail: params.gmailFromEmail,
        toEmail: to,
        subject: params.subject,
        textBody: params.textBody,
        htmlBody: params.htmlBody,
      });
      const resp = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${gmailToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw }),
      });
      if (resp.ok) {
        return {
          deliveredLive: true,
          provider: params.gmailFromEmail ? `gmail (${params.gmailFromEmail})` : 'gmail',
          htmlBody: params.htmlBody,
          textBody: params.textBody,
        };
      }
      const errText = await resp.text().catch(() => `HTTP ${resp.status}`);
      let parsedMsg = errText;
      try {
        const parsed = JSON.parse(errText) as { error?: { message?: string; status?: string } };
        if (parsed?.error?.message) {
          parsedMsg = parsed.error.message;
        }
      } catch {
        // keep raw text
      }
      return {
        deliveredLive: false,
        provider: 'gmail',
        error: `Gmail (${resp.status}): ${parsedMsg.slice(0, 260)}`,
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    } catch (err) {
      return {
        deliveredLive: false,
        provider: 'gmail',
        error: err instanceof Error ? err.message : 'Gmail network error',
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    }
  }

  if (cfg.resendApiKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.fromAddress,
          to: [to],
          subject: params.subject,
          html: params.htmlBody,
          text: params.textBody,
        }),
      });
      if (resp.ok) {
        return { deliveredLive: true, provider: 'resend', htmlBody: params.htmlBody, textBody: params.textBody };
      }
      const errText = await resp.text().catch(() => `HTTP ${resp.status}`);
      return {
        deliveredLive: false,
        provider: 'resend',
        error: errText.slice(0, 200),
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    } catch (err) {
      return {
        deliveredLive: false,
        provider: 'resend',
        error: err instanceof Error ? err.message : 'Resend network error',
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    }
  }

  if (cfg.sendgridApiKey) {
    try {
      const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.sendgridApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: cfg.fromAddress?.match(/<([^>]+)>/)?.[1] || cfg.fromAddress || 'no-reply@markit.campus' },
          subject: params.subject,
          content: [
            { type: 'text/plain', value: params.textBody },
            { type: 'text/html', value: params.htmlBody },
          ],
        }),
      });
      if (resp.ok) {
        return { deliveredLive: true, provider: 'sendgrid', htmlBody: params.htmlBody, textBody: params.textBody };
      }
      const errText = await resp.text().catch(() => `HTTP ${resp.status}`);
      return {
        deliveredLive: false,
        provider: 'sendgrid',
        error: errText.slice(0, 200),
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    } catch (err) {
      return {
        deliveredLive: false,
        provider: 'sendgrid',
        error: err instanceof Error ? err.message : 'SendGrid network error',
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    }
  }

  if (cfg.webhookUrl) {
    try {
      const resp = await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: cfg.fromAddress,
          to,
          subject: params.subject,
          html: params.htmlBody,
          text: params.textBody,
        }),
      });
      if (resp.ok) {
        return { deliveredLive: true, provider: 'webhook', htmlBody: params.htmlBody, textBody: params.textBody };
      }
      return {
        deliveredLive: false,
        provider: 'webhook',
        error: `Webhook returned ${resp.status}`,
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    } catch (err) {
      return {
        deliveredLive: false,
        provider: 'webhook',
        error: err instanceof Error ? err.message : 'Webhook error',
        htmlBody: params.htmlBody,
        textBody: params.textBody,
      };
    }
  }

  return {
    deliveredLive: false,
    provider: 'sandbox-outbox',
    htmlBody: params.htmlBody,
    textBody: params.textBody,
  };
}
