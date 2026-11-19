"use client"

import { useRef } from "react"
import { Mail, X } from "lucide-react"
import { siteConfig } from "@/lib/site-config"

export function SupportEmailButton() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const emailHref = `mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent("GNF support request")}`

  return <>
    <button className="support-fab" type="button" aria-label="Contact GNF support by email" onClick={() => dialogRef.current?.showModal()}>
      <Mail aria-hidden="true" />
      <span>Support</span>
    </button>
    <dialog className="support-dialog" ref={dialogRef} aria-labelledby="support-dialog-title" onClick={(event) => {
      if (event.target === dialogRef.current) dialogRef.current?.close()
    }}>
      <div className="support-dialog-card">
        <button className="support-dialog-close" type="button" aria-label="Close support dialog" onClick={() => dialogRef.current?.close()}><X aria-hidden="true" /></button>
        <span className="support-dialog-icon"><Mail aria-hidden="true" /></span>
        <h2 id="support-dialog-title">Need help from GNF?</h2>
        <p>Would you like to email our support team at <strong>{siteConfig.contactEmail}</strong>?</p>
        <div className="support-dialog-actions">
          <button className="support-dialog-cancel" type="button" onClick={() => dialogRef.current?.close()}>Not now</button>
          <a className="support-dialog-email" href={emailHref} onClick={() => dialogRef.current?.close()}>Yes, open email</a>
        </div>
      </div>
    </dialog>
  </>
}
