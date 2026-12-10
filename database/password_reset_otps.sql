-- ==============================================================================
-- Migration: Server-Side 4-Digit Password Reset OTPs (ICST Connect)
-- Description: Creates or upgrades public.password_reset_otps to store hashed
-- 4-digit OTPs & single-use reset tokens securely.
-- Accessible ONLY via server-side SUPABASE_SERVICE_ROLE_KEY (no anon/client access).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.password_reset_otps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    email TEXT NOT NULL,
    otp_hash TEXT,
    reset_token_hash TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Upgrade existing legacy table if it was created earlier with (id, email, otp_code, expires_at, created_at)
ALTER TABLE public.password_reset_otps
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS otp_hash TEXT,
    ADD COLUMN IF NOT EXISTS reset_token_hash TEXT,
    ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS consumed BOOLEAN NOT NULL DEFAULT FALSE;

-- Drop legacy plaintext otp_code column if present
ALTER TABLE public.password_reset_otps
    DROP COLUMN IF EXISTS otp_code;

-- Mark any legacy rows without otp_hash as consumed
UPDATE public.password_reset_otps
SET consumed = TRUE
WHERE otp_hash IS NULL;

CREATE INDEX IF NOT EXISTS idx_password_reset_otps_email_created
    ON public.password_reset_otps(email, created_at DESC);

ALTER TABLE public.password_reset_otps ENABLE ROW LEVEL SECURITY;

-- Deny all direct client access; service_role / secret key bypasses RLS on server.
REVOKE ALL ON public.password_reset_otps FROM anon, authenticated;
