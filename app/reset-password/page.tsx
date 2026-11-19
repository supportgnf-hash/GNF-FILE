import type { Metadata } from "next"
import Link from "next/link"
import { PasswordResetForm } from "@/components/gnf/password-reset-form"
import { siteConfig } from "@/lib/site-config"

export const metadata: Metadata = {
  title: "Choose a new password | GLOBAL NET FUND",
  description: "Set a new password for your GNF member account.",
  robots: { index: false, follow: false },
}

export default function ResetPasswordPage() {
  return <main className="gnf-login-page">
    <header className="gnf-register-header">
      <Link href="/" className="gnf-register-brand" aria-label="GLOBAL NET FUND home"><img src={siteConfig.logoUrl} alt="" /><span><strong>GLOBAL NET FUND</strong><small>SAVING GROUP</small></span></Link>
      <p>Back to <Link href="/login">sign in</Link></p>
    </header>
    <div className="gnf-reset-shell">
      <section className="gnf-register-panel gnf-signin-panel" aria-labelledby="reset-title">
        <div className="gnf-register-panel-heading"><span className="gnf-register-kicker">ACCOUNT ACCESS</span><h1 id="reset-title">Choose a new password</h1><p>Use at least 8 characters and enter the same password twice.</p></div>
        <PasswordResetForm mode="update" />
      </section>
    </div>
  </main>
}
