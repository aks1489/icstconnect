import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { sendMailboxEmail } from './mailboxEngine.js'

const OTP_EXPIRY_MINUTES = 10
const MAX_OTP_ATTEMPTS = 5
const RESEND_COOLDOWN_SECONDS = 30

function getSupabaseAdminClient() {
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim()
    const serviceKey = (
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_SECRET_KEY ||
        ''
    ).trim()

    if (!supabaseUrl || !serviceKey) {
        throw new Error(
            'Server configuration missing: SUPABASE_SERVICE_ROLE_KEY (Supabase Secret Key) is required for 4-digit password reset OTPs.'
        )
    }

    return {
        client: createClient(supabaseUrl, serviceKey, {
            auth: { autoRefreshToken: false, persistSession: false }
        }),
        serviceKey
    }
}

function hashSecret(value, salt) {
    return crypto.createHmac('sha256', salt).update(value).digest('hex')
}

function safeEqualHex(a, b) {
    if (!a || !b || a.length !== b.length) return false
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
}

async function isStudentResetEligible(supabaseAdmin, userId) {
    const { data: profile, error } = await supabaseAdmin
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle()

    if (error) return false
    const role = typeof profile?.role === 'string' ? profile.role.trim().toLowerCase() : ''
    return !role || role === 'student'
}

function buildResetOtpEmailHtml(otp) {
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
    `
}

export async function handlePasswordResetOtp(body) {
    const action = body?.action
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const scope = body?.scope === 'student' ? 'student' : 'default'

    if (!email || !email.includes('@')) {
        return { status: 400, payload: { success: false, error: 'Please provide a valid email address.' } }
    }

    const { client: supabaseAdmin, serviceKey } = getSupabaseAdminClient()

    if (action === 'request') {
        // Check cooldown on recent OTP request
        const { data: recentOtp, error: recentErr } = await supabaseAdmin
            .from('password_reset_otps')
            .select('created_at')
            .eq('email', email)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle()

        if (recentErr) {
            throw new Error(`Database table error (run database/password_reset_otps.sql): ${recentErr.message}`)
        }

        if (recentOtp?.created_at) {
            const elapsedSec = Math.floor((Date.now() - new Date(recentOtp.created_at).getTime()) / 1000)
            if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
                return {
                    status: 429,
                    payload: {
                        success: false,
                        error: `Please wait ${RESEND_COOLDOWN_SECONDS - elapsedSec}s before requesting another code.`
                    }
                }
            }
        }

        // Look up Supabase Auth user O(1) via generateLink (does not send an email)
        const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
            type: 'recovery',
            email
        })

        if (linkErr || !linkData?.user?.id) {
            return {
                status: 200,
                payload: {
                    success: true,
                    message: `If an account exists for ${email}, a 4-digit verification code has been sent.`
                }
            }
        }

        if (scope === 'student' && !(await isStudentResetEligible(supabaseAdmin, linkData.user.id))) {
            return {
                status: 403,
                payload: {
                    success: false,
                    error: 'Password reset here is restricted to student accounts only.'
                }
            }
        }

        const otp = String(crypto.randomInt(1000, 10000))
        const otpHash = hashSecret(`${email}:${otp}`, serviceKey)
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString()

        // Invalidate previous unconsumed codes for this email
        await supabaseAdmin
            .from('password_reset_otps')
            .update({ consumed: true })
            .eq('email', email)
            .eq('consumed', false)

        const { error: insertErr } = await supabaseAdmin.from('password_reset_otps').insert({
            user_id: linkData.user.id,
            email,
            otp_hash: otpHash,
            expires_at: expiresAt,
            attempts: 0,
            consumed: false
        })

        if (insertErr) {
            throw new Error(`Failed to store verification code: ${insertErr.message}`)
        }

        await sendMailboxEmail({
            to: email,
            subject: 'Your ICST Connect 4-Digit Password Reset Code',
            html: buildResetOtpEmailHtml(otp),
            text: `Your ICST Connect 4-digit password reset code is: ${otp}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
            isTransactional: true
        })

        return {
            status: 200,
            payload: {
                success: true,
                message: `A 4-digit verification code has been sent to ${email}.`
            }
        }
    }

    if (action === 'verify') {
        const otp = typeof body?.otp === 'string' ? body.otp.trim() : ''
        if (!/^\d{4}$/.test(otp)) {
            return {
                status: 400,
                payload: { success: false, error: 'Please enter a valid 4-digit verification code.' }
            }
        }

        const { data: record, error: fetchErr } = await supabaseAdmin
            .from('password_reset_otps')
            .select('*')
            .eq('email', email)
            .eq('consumed', false)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle()

        if (fetchErr) {
            throw new Error(`Verification lookup failed: ${fetchErr.message}`)
        }

        if (!record) {
            return {
                status: 400,
                payload: { success: false, error: 'No active 4-digit code found. Please request a fresh code.' }
            }
        }

        if (scope === 'student' && !(await isStudentResetEligible(supabaseAdmin, record.user_id))) {
            await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id)
            return {
                status: 403,
                payload: {
                    success: false,
                    error: 'Password reset here is restricted to student accounts only.'
                }
            }
        }

        if (new Date(record.expires_at).getTime() < Date.now()) {
            await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id)
            return {
                status: 400,
                payload: { success: false, error: 'Verification code has expired. Please request a new 4-digit code.' }
            }
        }

        if (record.attempts >= MAX_OTP_ATTEMPTS) {
            await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id)
            return {
                status: 429,
                payload: { success: false, error: 'Too many invalid attempts. Please request a new 4-digit code.' }
            }
        }

        const expectedHash = hashSecret(`${email}:${otp}`, serviceKey)
        if (!safeEqualHex(record.otp_hash, expectedHash)) {
            const nextAttempts = record.attempts + 1
            const exhausted = nextAttempts >= MAX_OTP_ATTEMPTS
            await supabaseAdmin
                .from('password_reset_otps')
                .update({ attempts: nextAttempts, consumed: exhausted })
                .eq('id', record.id)

            return {
                status: 400,
                payload: {
                    success: false,
                    error: exhausted
                        ? 'Too many invalid attempts. Please request a new 4-digit code.'
                        : `Invalid 4-digit code. ${MAX_OTP_ATTEMPTS - nextAttempts} attempt(s) remaining.`
                }
            }
        }

        const resetToken = crypto.randomBytes(32).toString('hex')
        const resetTokenHash = hashSecret(`${email}:token:${resetToken}`, serviceKey)
        const extendedExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString()

        const { error: tokenErr } = await supabaseAdmin
            .from('password_reset_otps')
            .update({ reset_token_hash: resetTokenHash, expires_at: extendedExpiry })
            .eq('id', record.id)

        if (tokenErr) {
            throw new Error(`Failed to issue reset token: ${tokenErr.message}`)
        }

        return {
            status: 200,
            payload: {
                success: true,
                resetToken,
                message: '4-digit code verified successfully.'
            }
        }
    }

    if (action === 'complete') {
        const resetToken = typeof body?.resetToken === 'string' ? body.resetToken.trim() : ''
        const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''

        if (!resetToken) {
            return {
                status: 400,
                payload: { success: false, error: 'Missing verification session. Please verify your 4-digit code again.' }
            }
        }
        if (newPassword.length < 8) {
            return {
                status: 400,
                payload: { success: false, error: 'Password must be at least 8 characters long.' }
            }
        }

        const { data: record, error: fetchErr } = await supabaseAdmin
            .from('password_reset_otps')
            .select('*')
            .eq('email', email)
            .eq('consumed', false)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle()

        if (fetchErr || !record || !record.reset_token_hash) {
            return {
                status: 400,
                payload: { success: false, error: 'Reset session invalid or expired. Please request a new 4-digit code.' }
            }
        }

        if (scope === 'student' && !(await isStudentResetEligible(supabaseAdmin, record.user_id))) {
            await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id)
            return {
                status: 403,
                payload: {
                    success: false,
                    error: 'Password reset here is restricted to student accounts only.'
                }
            }
        }

        if (new Date(record.expires_at).getTime() < Date.now()) {
            await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id)
            return {
                status: 400,
                payload: { success: false, error: 'Reset session expired. Please request a new 4-digit code.' }
            }
        }

        const expectedTokenHash = hashSecret(`${email}:token:${resetToken}`, serviceKey)
        if (!safeEqualHex(record.reset_token_hash, expectedTokenHash)) {
            return {
                status: 400,
                payload: { success: false, error: 'Invalid reset session. Please verify your 4-digit code again.' }
            }
        }

        const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(record.user_id, {
            password: newPassword
        })

        if (updateErr) {
            throw new Error(updateErr.message || 'Failed to update password')
        }

        await supabaseAdmin.from('password_reset_otps').update({ consumed: true }).eq('id', record.id)

        return {
            status: 200,
            payload: { success: true, message: 'Password updated successfully.' }
        }
    }

    return {
        status: 400,
        payload: { success: false, error: 'Unsupported OTP action.' }
    }
}
