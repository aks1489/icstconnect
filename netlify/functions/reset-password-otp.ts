import { Handler } from '@netlify/functions';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 30;

function hashSecret(value: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(value).digest('hex');
}

function safeEqualHex(a: string | null | undefined, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

async function isStudentResetEligible(
  supabaseAdmin: SupabaseClient<any, any, any>,
  userId: string
): Promise<boolean> {
  const { data: profile, error } = await supabaseAdmin
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (error) return false;
  const role = typeof (profile as any)?.role === 'string' ? (profile as any).role.trim().toLowerCase() : '';
  return !role || role === 'student';
}

function buildResetOtpEmailHtml(otp: string): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
      <div style="background: linear-gradient(135deg, #0a192f 0%, #2572ab 100%); padding: 28px 24px; text-align: center; color: #ffffff;">
        <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ICST Connect</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Institute of Computer Science & Technology</p>
      </div>
      <div style="padding: 28px 24px;">
        <h2 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px; font-weight: 700;">Password Reset Code</h2>
        <p style="margin: 0 0 16px 0; color: #475569; font-size: 14px; line-height: 1.5;">
          Use the 4-digit verification code below to reset your ICST Connect password:
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <div style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2572ab; background: #eff6ff; padding: 14px 28px; border-radius: 12px; border: 1px solid #bfdbfe; font-family: monospace;">
            ${otp}
          </div>
        </div>
        <p style="margin: 20px 0 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
          This 4-digit code expires in ${OTP_EXPIRY_MINUTES} minutes. If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
      <div style="background: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0; font-size: 11px; color: #94a3b8;">ICST Chowberia • Vill & P.O. Chowberia, North 24 Parganas, WB 743273</p>
      </div>
    </div>
  `;
}

async function sendOtpEmail(to: string, otp: string) {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on server');
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const senderAddress = (process.env.SMTP_FROM || smtpUser || 'info@icstconnect.in').trim();
  const transporter = nodemailer.createTransport({
    host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
    port,
    secure: port === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const html = buildResetOtpEmailHtml(otp);
  const text = `Your ICST Connect 4-digit password reset code is: ${otp}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`;

  const info = await transporter.sendMail({
    from: `"ICST Connect Security" <${senderAddress}>`,
    to,
    replyTo: senderAddress,
    subject: 'Your ICST Connect 4-Digit Password Reset Code',
    text,
    html,
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      Importance: 'high',
      Priority: 'urgent',
    },
  });

  // Log in institution_emails if configured
  try {
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
    if (supabaseUrl && supabaseAnonKey) {
      const sb = createClient(supabaseUrl, supabaseAnonKey);
      await sb.from('institution_emails').insert({
        message_id: info.messageId,
        folder: 'sent',
        from_name: 'ICST Connect Security',
        from_email: senderAddress,
        to_email: to,
        subject: 'Your ICST Connect 4-Digit Password Reset Code',
        snippet: text.slice(0, 160),
        body_html: html,
        body_text: text,
        has_attachments: false,
        attachments: [],
        is_read: true,
        is_starred: false,
        received_at: new Date().toISOString(),
      });
    }
  } catch {}
}

const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method Not Allowed' }),
    };
  }

  let body: any = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ success: false, error: 'Invalid JSON body' }),
    };
  }

  const action = body?.action;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const scope = body?.scope === 'student' ? 'student' : 'default';
  if (!email || !email.includes('@')) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ success: false, error: 'Please provide a valid email address.' }),
    };
  }

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !serviceKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error:
          'Server configuration missing: SUPABASE_SERVICE_ROLE_KEY (Supabase Secret Key) is required for 4-digit password reset OTPs.',
      }),
    };
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    if (action === 'request') {
      const { data: recentOtp, error: recentErr } = await supabaseAdmin
        .from('password_reset_otps')
        .select('created_at')
        .eq('email', email)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (recentErr) {
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({
            success: false,
            error: `Database table error (run database/password_reset_otps.sql): ${recentErr.message}`,
          }),
        };
      }

      if (recentOtp?.created_at) {
        const elapsedSec = Math.floor((Date.now() - new Date(recentOtp.created_at).getTime()) / 1000);
        if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
          return {
            statusCode: 429,
            headers,
            body: JSON.stringify({
              success: false,
              error: `Please wait ${RESEND_COOLDOWN_SECONDS - elapsedSec}s before requesting another code.`,
            }),
          };
        }
      }

      const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: 'recovery',
        email,
      });

      if (linkErr || !linkData?.user?.id) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            success: true,
            message: `If an account exists for ${email}, a 4-digit verification code has been sent.`,
          }),
        };
      }

      if (scope === 'student' && !(await isStudentResetEligible(supabaseAdmin, linkData.user.id))) {
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Password reset here is restricted to student accounts only.',
          }),
        };
      }

      const otp = String(crypto.randomInt(1000, 10000));
      const otpHash = hashSecret(`${email}:${otp}`, serviceKey);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

      await supabaseAdmin
        .from('password_reset_otps')
        .update({ consumed: true })
        .eq('email', email)
        .eq('consumed', false);

      const { error: insertErr } = await supabaseAdmin.from('password_reset_otps').insert({
        user_id: linkData.user.id,
        email,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        consumed: false,
      });

      if (insertErr) {
        throw new Error(`Failed to store verification code: ${insertErr.message}`);
      }

      await sendOtpEmail(email, otp);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: `A 4-digit verification code has been sent to ${email}.`,
        }),
      };
    }

    if (action === 'verify') {
      const otp = typeof body?.otp === 'string' ? body.otp.trim() : '';
      if (!/^\d{4}$/.test(otp)) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'Please enter a valid 4-digit verification code.' }),
        };
      }

      const { data: record, error: fetchErr } = await supabaseAdmin
        .from('password_reset_otps')
        .select('*')
        .eq('email', email)
        .eq('consumed', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchErr) {
        throw new Error(`Verification lookup failed: ${fetchErr.message}`);
      }

      if (!record) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'No active 4-digit code found. Please request a fresh code.',
          }),
        };
      }

      if (scope === 'student' && !(await isStudentResetEligible(supabaseAdmin, record.user_id))) {
        await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id);
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Password reset here is restricted to student accounts only.',
          }),
        };
      }

      if (new Date(record.expires_at).getTime() < Date.now()) {
        await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id);
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Verification code has expired. Please request a new 4-digit code.',
          }),
        };
      }

      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id);
        return {
          statusCode: 429,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Too many invalid attempts. Please request a new 4-digit code.',
          }),
        };
      }

      const expectedHash = hashSecret(`${email}:${otp}`, serviceKey);
      if (!safeEqualHex(record.otp_hash, expectedHash)) {
        const nextAttempts = record.attempts + 1;
        const exhausted = nextAttempts >= MAX_OTP_ATTEMPTS;
        await supabaseAdmin
          .from('password_reset_otps')
          .update({ attempts: nextAttempts, consumed: exhausted })
          .eq('id', record.id);

        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: exhausted
              ? 'Too many invalid attempts. Please request a new 4-digit code.'
              : `Invalid 4-digit code. ${MAX_OTP_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
          }),
        };
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetTokenHash = hashSecret(`${email}:token:${resetToken}`, serviceKey);
      const extendedExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

      const { error: tokenErr } = await supabaseAdmin
        .from('password_reset_otps')
        .update({ reset_token_hash: resetTokenHash, expires_at: extendedExpiry })
        .eq('id', record.id);

      if (tokenErr) {
        throw new Error(`Failed to issue reset token: ${tokenErr.message}`);
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          resetToken,
          message: '4-digit code verified successfully.',
        }),
      };
    }

    if (action === 'complete') {
      const resetToken = typeof body?.resetToken === 'string' ? body.resetToken.trim() : '';
      const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

      if (!resetToken) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Missing verification session. Please verify your 4-digit code again.',
          }),
        };
      }

      if (newPassword.length < 8) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Password must be at least 8 characters long.',
          }),
        };
      }

      const { data: record, error: fetchErr } = await supabaseAdmin
        .from('password_reset_otps')
        .select('*')
        .eq('email', email)
        .eq('consumed', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchErr || !record || !record.reset_token_hash) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Reset session invalid or expired. Please request a new 4-digit code.',
          }),
        };
      }

      if (scope === 'student' && !(await isStudentResetEligible(supabaseAdmin, record.user_id))) {
        await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id);
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Password reset here is restricted to student accounts only.',
          }),
        };
      }

      if (new Date(record.expires_at).getTime() < Date.now()) {
        await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id);
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Reset session expired. Please request a new 4-digit code.',
          }),
        };
      }

      const expectedTokenHash = hashSecret(`${email}:token:${resetToken}`, serviceKey);
      if (!safeEqualHex(record.reset_token_hash, expectedTokenHash)) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'Invalid reset session. Please verify your 4-digit code again.',
          }),
        };
      }

      const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(record.user_id, {
        password: newPassword,
      });

      if (updateErr) {
        throw new Error(updateErr.message || 'Failed to update password');
      }

      await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, message: 'Password updated successfully.' }),
      };
    }

    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ success: false, error: 'Unsupported OTP action.' }),
    };
  } catch (error: any) {
    console.error('[reset-password-otp] Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to process 4-digit OTP request',
      }),
    };
  }
};

export { handler };
