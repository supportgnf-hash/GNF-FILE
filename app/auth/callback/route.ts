import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const requestedNext = searchParams.get('next') ?? '/dashboard'
  const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\') ? requestedNext : '/dashboard'
  const returnToLogin = next === '/login?confirmed=1'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const referralCode = String(data.user?.user_metadata?.referral_code || "").trim().toUpperCase()
      const serviceUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (data.user && referralCode && serviceUrl && serviceKey) {
        const adminClient = createSupabaseClient(serviceUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
        const { data: referrer } = await adminClient.from("gnf_profiles").select("user_id").eq("referral_code", referralCode).maybeSingle()
        if (referrer && referrer.user_id !== data.user.id) {
          await adminClient.from("gnf_referrals").upsert({ referrer_id: referrer.user_id, referred_id: data.user.id, referral_code: referralCode, status: "Pending" }, { onConflict: "referred_id", ignoreDuplicates: true })
        }
      }
      if (returnToLogin) {
        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) return NextResponse.redirect(`${origin}/auth/error`)
      }
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
