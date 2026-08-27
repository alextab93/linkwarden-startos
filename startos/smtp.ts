export type SmtpEnvironmentInput = {
  host: string
  port: string
  username: string
  password: string | null | undefined
  from: string
  security: 'tls' | 'starttls'
}

export function smtpEnvironment(
  smtp: SmtpEnvironmentInput | null,
): Record<string, string> {
  if (!smtp) return { NEXT_PUBLIC_EMAIL_PROVIDER: 'false' }
  const scheme = smtp.security === 'tls' ? 'smtps' : 'smtp'
  const authentication = `${encodeURIComponent(smtp.username)}:${encodeURIComponent(smtp.password ?? '')}`
  return {
    NEXT_PUBLIC_EMAIL_PROVIDER: 'true',
    EMAIL_FROM: smtp.from,
    EMAIL_SERVER: `${scheme}://${authentication}@${smtp.host}:${smtp.port}`,
  }
}
