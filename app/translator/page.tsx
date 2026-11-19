import type { Metadata } from "next"
import Link from "next/link"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TranslationWorkbench } from "@/components/translation-workbench"

export const metadata: Metadata = {
  title: "Global Translator | GLOBAL NET FUND",
  description: "Translate messages, city and state names, and everyday text into languages and regional dialects around the world. Speak or type.",
}

export default function TranslatorPage() {
  return <>
    <SiteHeader />
    <main className="inner-page">
      <section className="inner-hero">
        <div className="wrap">
          <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Global translator</span></div>
          <div className="inner-hero-copy"><span className="eyebrow">GNF GLOBAL TRANSLATOR</span><h1>Clear communication,<br />wherever you are.</h1><p>Translate a message, place name, or support question into the language and dialect that feels right for you.</p></div>
        </div>
      </section>
      <div className="wrap inner-content"><TranslationWorkbench /></div>
    </main>
    <SiteFooter />
  </>
}
