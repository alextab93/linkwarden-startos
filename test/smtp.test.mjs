import assert from 'node:assert/strict'
import test from 'node:test'
import { smtpEnvironment } from '../startos/smtp.ts'

test('disabled email omits SMTP credentials', () => {
  assert.deepEqual(smtpEnvironment(null), {
    NEXT_PUBLIC_EMAIL_PROVIDER: 'false',
  })
})

test('STARTTLS preserves the sender and encodes credentials', () => {
  assert.deepEqual(
    smtpEnvironment({
      host: 'smtp.example.com',
      port: '587',
      username: 'user@example.com',
      password: 'p@ss:word',
      from: 'Linkwarden <sender@example.com>',
      security: 'starttls',
    }),
    {
      NEXT_PUBLIC_EMAIL_PROVIDER: 'true',
      EMAIL_FROM: 'Linkwarden <sender@example.com>',
      EMAIL_SERVER:
        'smtp://user%40example.com:p%40ss%3Aword@smtp.example.com:587',
    },
  )
})

test('implicit TLS selects smtps', () => {
  assert.equal(
    smtpEnvironment({
      host: 'smtp.example.com',
      port: '465',
      username: 'user',
      password: 'password',
      from: 'sender@example.com',
      security: 'tls',
    }).EMAIL_SERVER,
    'smtps://user:password@smtp.example.com:465',
  )
})
