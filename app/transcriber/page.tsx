import type { Metadata } from "next"
import Link from "next/link"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TranscriptionWorkbench } from "@/components/transcription-workbench"

export const metadata: Metadata = {
  title: "GNF Transcriber | GLOBAL NET FUND",
  description: "Transcribe spoken messages from audio recordings, then review and translate the result into another language.",
}

export default function TranscriberPage() {
  return <>
    <SiteHeader />
    <main className="inner-page">
      <section className="inner-hero">
        <div className="wrap">
          <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Transcriber</span></div>
          <div className="inner-hero-copy"><span className="eyebrow">GNF GLOBAL TRANSCRIBER</span><h1>Make every word<br />easier to understand.</h1><p>Turn spoken messages into editable text, review the details, and send the transcript to the translator when you are ready.</p></div>
        </div>
      </section>
      <div className="wrap inner-content"><TranscriptionWorkbench /></div>
    </main>
    <SiteFooter />
  </>
}
