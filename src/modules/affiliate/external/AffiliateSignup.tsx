import { useState } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { GoogleLoginButton } from '@/modules/auth'

type AffiliateSignupProps = {
  onEmailAuth: () => void
}

export function AffiliateSignup({ onEmailAuth }: AffiliateSignupProps) {
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState('')

  const handleGoogle = async () => {
    setLoadingGoogle(true)
    setError('')
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    })
    if (oauthError) setError(oauthError.message)
    setLoadingGoogle(false)
  }

  return (
    <section className="rounded-3xl border border-[#d7d2f5] bg-white p-6 shadow-[0_30px_80px_rgba(62,39,148,0.12)]">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#6f79a6]">Affiliate signup</p>
      <h3 className="mt-2 text-3xl font-black tracking-tight text-[#1f2b4a]">Start earning in 2 minutes</h3>
      <p className="mt-3 text-sm leading-6 text-[#5f6b8b]">
        Use your FoundersNest account. Google is fastest, and email/password works here too.
      </p>
      <div className="mt-5 space-y-3">
        <GoogleLoginButton loading={loadingGoogle} onClick={handleGoogle} />
        <button
          type="button"
          onClick={onEmailAuth}
          className="inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#d7d2f5] bg-[#f7f4ff] px-4 text-sm font-semibold text-[#5b3fd1]"
        >
          <Mail size={16} />
          Continue with email
        </button>
      </div>
      {error ? <p className="mt-4 text-sm text-[#a62323]">{error}</p> : null}
      <p className="mt-4 text-xs text-[#6f79a6]">
        After sign-in you land directly in your partner portal with your referral link ready.
      </p>
      <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#f3efff] px-3 py-1 text-xs font-semibold text-[#5b3fd1]">
        Up to $120+ per referral
        <ArrowRight size={12} />
      </div>
    </section>
  )
}
