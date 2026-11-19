import Link from "next/link"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export default function AuthErrorPage() {
  return <><SiteHeader /><main className="inner-page"><section className="inner-hero"><div className="wrap"><div className="inner-hero-copy"><span className="eyebrow">ACCOUNT ACCESS</span><h1>We could not confirm that link.</h1><p>The sign-in link may have expired or already been used. Request a fresh link or sign in again.</p><Link className="button button-dark" href="/login">Return to login</Link></div></div></section></main><SiteFooter /></>
}
