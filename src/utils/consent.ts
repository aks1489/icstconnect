export type ConsentCategory = 'essential' | 'functional' | 'analytics'

export interface ConsentPreferences {
  essential: true
  functional: boolean
  analytics: boolean
}

export type ConsentMethod = 'accept_all' | 'necessary_only' | 'custom' | 'inline_map'

export interface ConsentRecord {
  version: string
  preferences: ConsentPreferences
  updatedAt: string
  method: ConsentMethod
  gpcApplied?: boolean
}

export interface StorageInventoryItem {
  name: string
  storageType: 'First-Party Cookie' | 'Local Storage' | 'Session Storage' | 'Third-Party Embed'
  category: ConsentCategory
  retention: string
  purpose: string
}

export const CONSENT_VERSION = '1.0'
export const CONSENT_STORAGE_KEY = 'icst_cookie_consent_v1'
export const CONSENT_COOKIE_NAME = 'icst_consent'
const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 180 // 180 days

export const DEFAULT_PREFERENCES: ConsentPreferences = {
  essential: true,
  functional: false,
  analytics: false,
}

export const STORAGE_INVENTORY: StorageInventoryItem[] = [
  {
    name: 'icst-auth-token',
    storageType: 'First-Party Cookie',
    category: 'essential',
    retention: 'Up to 1 year (SameSite=Lax)',
    purpose: 'Maintains authenticated sessions cleanly across Student, Teacher, Staff, and Admin portals.',
  },
  {
    name: 'icst_cookie_consent_v1 & icst_consent',
    storageType: 'Local Storage',
    category: 'essential',
    retention: '180 days',
    purpose: 'Remembers your cookie and browser data consent choices so you are not asked repeatedly.',
  },
  {
    name: 'icst_role_permissions & icst_error_log_history',
    storageType: 'Session Storage',
    category: 'essential',
    retention: 'Browser session / login refresh',
    purpose: 'Enforces portal role access checks and captures anonymized client diagnostics for error recovery.',
  },
  {
    name: 'icst_typing_unlocked',
    storageType: 'Local Storage',
    category: 'functional',
    retention: '3-minute activity window',
    purpose: 'Saves unlocked Typing Tutor practice tiers locally between page visits.',
  },
  {
    name: 'icst_scroll_pos:* & icst_scroll_last_path',
    storageType: 'Session Storage',
    category: 'functional',
    retention: 'Current tab session',
    purpose: 'Restores your previous scroll position cleanly when returning to catalogs and notice boards.',
  },
  {
    name: 'Google Maps Campus Embed',
    storageType: 'Third-Party Embed',
    category: 'functional',
    retention: 'Governed by Google Maps policies',
    purpose: 'Displays the interactive ICST Chowberia campus location map inside the footer.',
  },
  {
    name: 'ICST Usage & Performance Telemetry',
    storageType: 'Local Storage',
    category: 'analytics',
    retention: 'Session / aggregated only',
    purpose: 'Measures public page responsiveness and course navigation patterns without selling personal data.',
  },
]

export function isGlobalPrivacyControlEnabled(): boolean {
  if (typeof navigator === 'undefined') return false
  return Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl)
}

function readConsentCookie(): ConsentPreferences | null {
  if (typeof document === 'undefined') return null
  try {
    const cookies = document.cookie.split('; ')
    const entry = cookies.find((item) => item.startsWith(`${CONSENT_COOKIE_NAME}=`))
    if (!entry) return null
    const raw = decodeURIComponent(entry.substring(CONSENT_COOKIE_NAME.length + 1))
    const parsed = JSON.parse(raw) as { v?: string; f?: boolean; a?: boolean }
    if (parsed.v !== CONSENT_VERSION) return null
    return {
      essential: true,
      functional: Boolean(parsed.f),
      analytics: Boolean(parsed.a),
    }
  } catch {
    return null
  }
}

export function getStoredConsent(): ConsentRecord | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ConsentRecord
      if (parsed?.version === CONSENT_VERSION && parsed.preferences) {
        return {
          ...parsed,
          preferences: {
            essential: true,
            functional: Boolean(parsed.preferences.functional),
            analytics: Boolean(parsed.preferences.analytics),
          },
        }
      }
    }
  } catch {
    // Fallback to cookie if localStorage is unavailable
  }

  const fromCookie = readConsentCookie()
  if (fromCookie) {
    return {
      version: CONSENT_VERSION,
      preferences: fromCookie,
      updatedAt: new Date().toISOString(),
      method: 'custom',
    }
  }

  return null
}

export function hasConsentFor(category: ConsentCategory): boolean {
  if (category === 'essential') return true
  const stored = getStoredConsent()
  if (!stored) return false
  return Boolean(stored.preferences[category])
}

export function cleanupDisallowedStorage(prefs: ConsentPreferences): void {
  if (typeof window === 'undefined') return

  if (!prefs.functional) {
    try {
      window.localStorage.removeItem('icst_typing_unlocked')
    } catch {
      // Ignore storage access errors
    }

    try {
      window.sessionStorage.removeItem('icst_scroll_last_path')
      const keysToRemove: string[] = []
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i)
        if (key && key.startsWith('icst_scroll_pos_')) {
          keysToRemove.push(key)
        }
      }
      keysToRemove.forEach((key) => window.sessionStorage.removeItem(key))
    } catch {
      // Ignore storage access errors
    }
  }
}

export function persistConsent(
  preferences: { functional: boolean; analytics: boolean },
  method: ConsentMethod
): ConsentRecord {
  const record: ConsentRecord = {
    version: CONSENT_VERSION,
    preferences: {
      essential: true,
      functional: Boolean(preferences.functional),
      analytics: Boolean(preferences.analytics),
    },
    updatedAt: new Date().toISOString(),
    method,
    gpcApplied: isGlobalPrivacyControlEnabled() || undefined,
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record))
    } catch {
      // Ignore storage quota errors
    }
  }

  if (typeof document !== 'undefined') {
    const compactPayload = encodeURIComponent(
      JSON.stringify({
        v: CONSENT_VERSION,
        f: record.preferences.functional ? 1 : 0,
        a: record.preferences.analytics ? 1 : 0,
      })
    )
    const secureFlag =
      typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${CONSENT_COOKIE_NAME}=${compactPayload}; path=/; max-age=${CONSENT_COOKIE_MAX_AGE}; SameSite=Lax${secureFlag}`
  }

  cleanupDisallowedStorage(record.preferences)

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('icst:consent-changed', { detail: record }))
  }

  return record
}

export function clearStoredConsent(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY)
    } catch {
      // Ignore storage access errors
    }
  }

  if (typeof document !== 'undefined') {
    document.cookie = `${CONSENT_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`
  }

  cleanupDisallowedStorage(DEFAULT_PREFERENCES)

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('icst:consent-changed', { detail: null }))
  }
}
