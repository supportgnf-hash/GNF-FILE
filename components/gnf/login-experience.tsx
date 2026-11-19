import Link from "next/link"
import { AuthForm } from "@/components/gnf/auth-form"
import { siteConfig } from "@/lib/site-config"

export function LoginExperience({ redirectTo = "/dashboard", emailConfirmed = false }: { redirectTo?: string; emailConfirmed?: boolean }) {
  return (
    <main className="gnf-login-page">
      <header className="gnf-register-header">
        <Link href="/" className="gnf-register-brand" aria-label="GLOBAL NET FUND home">
          <img src={siteConfig.logoUrl} alt="" />
          <span><strong>GLOBAL NET FUND</strong><small>SAVING GROUP</small></span>
        </Link>
        <p>New to GNF? <Link href="/register">Create an account</Link></p>
      </header>
      <div className="gnf-login-layout">
        <section className="gnf-register-story gnf-login-story" aria-labelledby="gnf-login-story-title">
          <div className="gnf-register-orbit" aria-hidden="true"><span>GNF</span><i /><i /><i /></div>
          <div className="gnf-register-story-copy">
            <span className="gnf-register-kicker">MEMBER NETWORK · SECURE ACCESS</span>
            <h1 id="gnf-login-story-title">Welcome back.<br /><em>Grow together.</em></h1>
            <p>Sign in to your GNF account to continue your savings journey with clarity and confidence.</p>
          </div>
          <div className="gnf-register-principles">
            <span><i aria-hidden="true" /> Secure member access</span>
            <span><i aria-hidden="true" /> Transparent group commitments</span>
          </div>
        </section>
        <section className="gnf-register-panel gnf-signin-panel" aria-labelledby="gnf-login-title">
          <div className="gnf-register-panel-heading">
            <span className="gnf-register-kicker">YOUR MEMBER JOURNEY</span>
            <h2 id="gnf-login-title">Sign in to your account</h2>
            <p>Use your member email and password to continue.</p>
          </div>
          {emailConfirmed && <p className="gnf-form-notice" role="status">Email confirmed. Please sign in to continue.</p>}
          <AuthForm mode="login" redirectTo={redirectTo} />
          <p className="gnf-auth-switch"><Link href="/forgot-password">Forgot your password?</Link></p>
          <p className="gnf-login-security-note">Your account details remain protected.</p>
        </section>
      </div>
      <footer className="gnf-register-footer">
        <span>© {new Date().getFullYear()} GLOBAL NET FUND</span>
        <span>Save Together. Build Together. Grow Together.</span>
      </footer>
    </main>
  )
}
