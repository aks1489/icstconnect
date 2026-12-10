export interface OtpActionResult {
  status: number
  payload: {
    success: boolean
    message?: string
    error?: string
    resetToken?: string
  }
}

export declare function handlePasswordResetOtp(body: {
  action: 'request' | 'verify' | 'complete'
  email: string
  otp?: string
  resetToken?: string
  newPassword?: string
  scope?: 'student' | 'default'
}): Promise<OtpActionResult>
