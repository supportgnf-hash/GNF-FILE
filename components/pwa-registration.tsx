"use client"

import { useEffect, useState } from "react"
import { Download, X } from "lucide-react"

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

export function PwaRegistration() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [isAppleMobile, setIsAppleMobile] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    setIsInstalled(standalone)
    setIsAppleMobile(appleMobile && !standalone)
    setIsReady(true)

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const handleAppInstalled = () => {
      setInstallPrompt(null)
      setIsInstalled(true)
      setShowInstructions(false)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined)
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  async function installApp() {
    if (!installPrompt) {
      setShowInstructions((visible) => !visible)
      return
    }

    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === "accepted") setIsInstalled(true)
      setInstallPrompt(null)
    } catch {
      setShowInstructions(true)
    }
  }

  if (!isReady || isInstalled) return null

  return <aside className="pwa-install-widget" aria-label="Install GLOBAL NET FUND">
    <section hidden={!showInstructions} className="pwa-install-card" id="pwa-install-instructions" aria-labelledby="pwa-install-title">
      <button type="button" className="pwa-install-close" aria-label="Close installation instructions" onClick={() => setShowInstructions(false)}><X aria-hidden="true" /></button>
      <h2 id="pwa-install-title">Install GNF</h2>
      <p>{isAppleMobile
        ? "On your iPhone or iPad, tap Share in the browser, then choose Add to Home Screen. Confirm Add to place the GNF logo on your home screen."
        : "Open this site in a browser that supports web app installation, such as Chrome, Edge, or Safari, then choose Install app or Add to Home Screen. The GNF logo will be used as the app icon."}</p>
    </section>
    <button
      type="button"
      className="pwa-install-trigger"
      onClick={installApp}
      aria-expanded={showInstructions}
      aria-controls="pwa-install-instructions"
    >
      <Download aria-hidden="true" />
      {isAppleMobile ? "Add to Home Screen" : "Install GNF"}
    </button>
  </aside>
}
