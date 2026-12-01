import { FonderieApiError } from '@fonderie/client'
import { describe, expect, it } from 'vitest'
import { describeInvitationError } from './invitationErrors'

// The key stands in for its sentence: these tests are about WHICH message.
const t = (key: string) => key
const api = (reason: string, status: number, details?: unknown) =>
  new FonderieApiError(reason, 'English text', status, details)

describe('describeInvitationError', () => {
  it('a dead LINK is not a mistyped code', () => {
    const notFound = api('INVITATION_NOT_FOUND', 404)
    expect(describeInvitationError(t, notFound, 'link').message).toBe('invite.errors.linkNotFound')
    expect(describeInvitationError(t, notFound, 'code').message).toBe('invite.errors.notFound')
  })

  it('an archived team says so, and offers no retry', () => {
    expect(describeInvitationError(t, api('WORKSPACE_ARCHIVED', 409), 'link')).toMatchObject({
      message: 'invite.errors.archived',
      retryable: false,
    })
  })

  it('a code from an unverified address points at verifying it', () => {
    expect(describeInvitationError(t, api('EMAIL_NOT_VERIFIED', 403), 'code')).toMatchObject({
      message: 'invite.errors.verifyFirst',
      verifyEmail: true,
      retryable: false,
    })
  })

  it('a refusal the server decided is never "check your connection"', () => {
    expect(describeInvitationError(t, api('SOMETHING_ELSE', 422), 'link')).toMatchObject({
      message: 'invite.errors.refused',
      retryable: false,
    })
  })

  it('the wire, the session and a server fault stay retryable', () => {
    for (const err of [api('unknown', 0), api('UNAUTHORIZED', 401), api('SERVER_ERROR', 500), new TypeError('Failed to fetch')]) {
      expect(describeInvitationError(t, err, 'link')).toMatchObject({ message: 'invite.errors.network', retryable: true })
    }
  })

  it('the wrong account is named and offered a switch', () => {
    expect(
      describeInvitationError(t, api('INVITATION_EMAIL_MISMATCH', 403, { email: 'a***@acme.example' }), 'link'),
    ).toMatchObject({ message: 'invite.errors.wrongEmail', wrongAccount: true })
  })
})
