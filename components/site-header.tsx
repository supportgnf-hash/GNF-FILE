"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X, ArrowUpRight } from "lucide-react"
import { siteConfig } from "@/lib/site-config"

export function SiteHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const isCurrent = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))

  return (
    <header className="site-header">
      <div className="topline">
        <div className="wrap topline-inner">
          <span><i className="live-dot" />A community built around consistent saving</span>
          <span>Member network · United States</span>
        </div>
      </div>
      <div className="wrap nav-wrap">
        <Link href="/" className="brand" aria-label="GNF Global Net Fund home" aria-current={isCurrent("/") ? "page" : undefined}>
          <img src={siteConfig.logoUrl} alt="GNF Global Net Fund logo" />
          <span><strong>GLOBAL NET FUND</strong><small>SAVING GROUP</small></span>
        </Link>
        <button type="button" className="mobile-menu" onClick={() => setOpen(!open)} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="primary-navigation">
          {open ? <X /> : <Menu />}
        </button>
        <nav id="primary-navigation" className={open ? "main-nav is-open" : "main-nav"} aria-label="Main navigation" onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false)
            event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".mobile-menu")?.focus()
          }
        }}>
          {siteConfig.navigation.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={isCurrent(item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
          <div className="nav-actions">
            <Link className="login-link" href="/login" onClick={() => setOpen(false)} aria-current={isCurrent("/login") ? "page" : undefined}>Log in</Link>
            <Link className="button button-dark button-small" href="/register" onClick={() => setOpen(false)} aria-current={isCurrent("/register") ? "page" : undefined}>
              Become a member <ArrowUpRight size={15} />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
