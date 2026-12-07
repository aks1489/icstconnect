import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  clearStoredConsent,
  DEFAULT_PREFERENCES,
  getStoredConsent,
  isGlobalPrivacyControlEnabled,
  persistConsent,
} from '../utils/consent'
import type {
  ConsentCategory,
  ConsentPreferences,
  ConsentRecord,
} from '../utils/consent'

interface ConsentContextValue {
  preferences: ConsentPreferences
  consentRecord: ConsentRecord | null
  hasAnswered: boolean
  gpcEnabled: boolean
  isPreferencesOpen: boolean
  openPreferences: () => void
  closePreferences: () => void
  acceptAll: () => void
  rejectNonEssential: () => void
  savePreferences: (prefs: { functional: boolean; analytics: boolean }) => void
  enableFunctionalFromEmbed: () => void
  hasConsent: (category: ConsentCategory) => boolean
  resetConsent: () => void
}

const ConsentContext = createContext<ConsentContextValue | undefined>(undefined)

export const ConsentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [consentRecord, setConsentRecord] = useState<ConsentRecord | null>(() => getStoredConsent())
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
  const gpcEnabled = useMemo(() => isGlobalPrivacyControlEnabled(), [])

  const preferences: ConsentPreferences = useMemo(() => {
    return consentRecord ? consentRecord.preferences : DEFAULT_PREFERENCES
  }, [consentRecord])

  const openPreferences = useCallback(() => {
    setIsPreferencesOpen(true)
  }, [])

  const closePreferences = useCallback(() => {
    setIsPreferencesOpen(false)
  }, [])

  const acceptAll = useCallback(() => {
    const saved = persistConsent({ functional: true, analytics: true }, 'accept_all')
    setConsentRecord(saved)
    setIsPreferencesOpen(false)
  }, [])

  const rejectNonEssential = useCallback(() => {
    const saved = persistConsent({ functional: false, analytics: false }, 'necessary_only')
    setConsentRecord(saved)
    setIsPreferencesOpen(false)
  }, [])

  const savePreferences = useCallback((prefs: { functional: boolean; analytics: boolean }) => {
    const saved = persistConsent(prefs, 'custom')
    setConsentRecord(saved)
    setIsPreferencesOpen(false)
  }, [])

  const enableFunctionalFromEmbed = useCallback(() => {
    const saved = persistConsent(
      {
        functional: true,
        analytics: consentRecord ? consentRecord.preferences.analytics : false,
      },
      'inline_map'
    )
    setConsentRecord(saved)
  }, [consentRecord])

  const resetConsent = useCallback(() => {
    clearStoredConsent()
    setConsentRecord(null)
  }, [])

  const hasConsent = useCallback(
    (category: ConsentCategory) => {
      if (category === 'essential') return true
      return Boolean(preferences[category])
    },
    [preferences]
  )

  const value = useMemo<ConsentContextValue>(
    () => ({
      preferences,
      consentRecord,
      hasAnswered: consentRecord !== null,
      gpcEnabled,
      isPreferencesOpen,
      openPreferences,
      closePreferences,
      acceptAll,
      rejectNonEssential,
      savePreferences,
      enableFunctionalFromEmbed,
      hasConsent,
      resetConsent,
    }),
    [
      preferences,
      consentRecord,
      gpcEnabled,
      isPreferencesOpen,
      openPreferences,
      closePreferences,
      acceptAll,
      rejectNonEssential,
      savePreferences,
      enableFunctionalFromEmbed,
      hasConsent,
      resetConsent,
    ]
  )

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext)
  if (!ctx) {
    throw new Error('useConsent must be used within a ConsentProvider')
  }
  return ctx
}
