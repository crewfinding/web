import { DeviceMobile } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { Button } from '../components/Button'
import { SignInToJoin } from '../components/SignInToJoin'
import { useTranslation } from '../hooks/useTranslation'
import { useJoinTeam } from '../lib/joinTeam'
import { clearReturnTo } from '../lib/returnTo'
import { useAppSession } from '../lib/session'
import { mobilePlatform } from '../lib/userAgent'

// /invite/:token — the link in the invitation email. The same "Join a team"
// screen as /join with the token as the code, so there is no code step.
// Signed out, it asks to sign in or sign up and comes back here. Signed in, it
// names the account and waits for "Join": the link works for whichever account
// opens it (the API's invitationAccountMatch), so it must never join the one
// that merely happens to be signed in. With the app installed, the universal /
// app link opens the app instead of this page; on a phone where it did not
// (opened from another app's browser), a button hands it over.
export default function Invite() {
  const { token = '' } = useParams()
  const { t } = useTranslation()
  const { user, isAuthenticated, isLoading } = useAppSession()
  const { join, busy, refusal, switchAccount } = useJoinTeam()
  const returnPath = `/invite/${encodeURIComponent(token)}`
  const platform = mobilePlatform()

  useEffect(() => {
    document.title = `${t('common.appName')} — ${t('invite.title')}`
  }, [t])

  // Back from signing in: the detour is done
  useEffect(() => {
    if (!isLoading && isAuthenticated) clearReturnTo()
  }, [isLoading, isAuthenticated])

  if (isLoading) {
    return (
      <AuthCard title={t('invite.title')}>
        <p role="status" className="text-sm text-ink-subtle">
          {t('invite.loading')}
        </p>
      </AuthCard>
    )
  }

  const openInApp = platform && (
    <Button variant="secondary" fullWidth asChild className="mt-2">
      {/* The app's own scheme: expo-router maps crewfinding://invite/<token>
          to the same invite screen the universal link opens */}
      <a href={`crewfinding://invite/${encodeURIComponent(token)}`}>
        <DeviceMobile className="h-4 w-4" aria-hidden="true" />
        {t('invite.openInApp')}
      </a>
    </Button>
  )

  if (!isAuthenticated) {
    return (
      <AuthCard title={t('invite.title')}>
        <SignInToJoin returnPath={returnPath} />
        {openInApp}
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t('invite.title')}>
      {refusal ? (
        <>
          {user && <p className="mb-4 text-sm text-ink-subtle">{user.email}</p>}
          <p role="alert" className="text-sm text-error">
            {refusal.message}
          </p>
          <div className="mt-6 space-y-2">
            {refusal.wrongAccount && (
              <Button fullWidth onClick={() => void switchAccount(returnPath)}>
                {t('invite.switchAccount')}
              </Button>
            )}
            {refusal.retryable && (
              <Button fullWidth loading={busy} onClick={() => void join({ token })}>
                {t('invite.retry')}
              </Button>
            )}
            <Button variant="secondary" fullWidth asChild>
              <Link to="/">{t('invite.goHome')}</Link>
            </Button>
          </div>
        </>
      ) : busy ? (
        <p role="status" className="text-sm text-ink-subtle">
          {/* No invitation preview route: the team's name is known only once joined */}
          {t('invite.joiningGeneric')}
        </p>
      ) : (
        <>
          <p className="mb-6 text-sm text-ink-subtle">{t('invite.signedIn.body', { email: user?.email ?? '' })}</p>
          <div className="space-y-2">
            <Button fullWidth onClick={() => void join({ token })}>
              {t('invite.submit')}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => void switchAccount(returnPath)}>
              {t('invite.signedIn.otherAccount')}
            </Button>
            <Button variant="ghost" fullWidth asChild>
              <Link to="/">{t('invite.signedIn.notNow')}</Link>
            </Button>
          </div>
        </>
      )}
      {openInApp}
    </AuthCard>
  )
}
