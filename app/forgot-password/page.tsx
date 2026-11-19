import type { Metadata } from "next"
import Link from "next/link"
import { PasswordResetForm } from "@/components/gnf/password-reset-form"
import { siteConfig } from "@/lib/site-config"

export const metadata: Metadata = {
  title: "Reset your password | GLOBAL NET FUND",
  description: "Request a secure password reset for your GNF member account.",
  robots: { index: false, follow: false },
}

export default function ForgotPasswordPage() {
  return <main className="gnf-login-page">
    <header className="gnf-register-header">
      <Link href="/" className="gnf-register-brand" aria-label="GLOBAL NET FUND home"><img src={siteConfig.logoUrl} alt="" /><span><strong>GLOBAL NET FUND</strong><small>SAVING GROUP</small></span></Link>
      <p>Remembered it? <Link href="/login">Sign in</Link></p>
    </header>
    <div className="gnf-reset-shell">
      <section className="gnf-register-panel gnf-signin-panel" aria-labelledby="reset-title">
        <div className="gnf-register-panel-heading"><span className="gnf-register-kicker">ACCOUNT ACCESS</span><h1 id="reset-title">Reset your password</h1><p>We&apos;ll send a secure link to the email address on your account.</p></div>
        <PasswordResetForm mode="request" />
      </section>
    </div>
  </main>
}
