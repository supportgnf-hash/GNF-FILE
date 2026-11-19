"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"])

export function HeadshotUploader({ userId, avatarUrl, memberName }: { userId: string; avatarUrl: string | null; memberName: string }) {
  const router = useRouter()
  const [currentUrl, setCurrentUrl] = useState(avatarUrl)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  async function uploadHeadshot(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ""
    if (!file) return
    if (!allowedTypes.has(file.type)) {
      setMessage("Choose a JPG, PNG, or WebP image.")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage("Choose an image smaller than 5 MB.")
      return
    }

    setBusy(true)
    setMessage("")
    const supabase = createClient()
    const objectPath = `${userId}/headshot`
    const { error: uploadError } = await supabase.storage.from("gnf-headshots").upload(objectPath, file, {
      cacheControl: "60",
      contentType: file.type,
      upsert: true,
    })

    if (uploadError) {
      setBusy(false)
      setMessage("Your photo could not be uploaded. Please try again.")
      return
    }

    const { data: signedImage, error: signedUrlError } = await supabase.storage.from("gnf-headshots").createSignedUrl(objectPath, 3600)
    if (signedUrlError || !signedImage?.signedUrl) {
      setBusy(false)
      setMessage("Your photo was uploaded, but could not be displayed. Please try again.")
      return
    }

    const { error: profileError } = await supabase.from("gnf_profiles").update({ avatar_url: objectPath }).eq("user_id", userId)
    setBusy(false)
    if (profileError) {
      setMessage("The image uploaded, but your profile could not be updated. Please try again.")
      return
    }

    setCurrentUrl(signedImage.signedUrl)
    setMessage("Headshot updated.")
    router.refresh()
  }

  return <div className="gnf-headshot-uploader">
    <div className="gnf-headshot-preview">
      {currentUrl ? <Image src={currentUrl} alt={`${memberName || "Member"} profile headshot`} width={88} height={88} unoptimized /> : <span aria-hidden="true">{memberName.trim().charAt(0).toUpperCase() || "M"}</span>}
    </div>
    <div className="gnf-headshot-controls">
      <strong>Member headshot</strong>
      <p>Use a clear, friendly photo so your group can recognize you. JPG, PNG, or WebP · up to 5 MB.</p>
      <label className="button button-outline gnf-headshot-button">
        {busy ? "Uploading…" : currentUrl ? "Change photo" : "Add a headshot"}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadHeadshot} disabled={busy} aria-label="Upload a member headshot" />
      </label>
      {message && <p className="gnf-headshot-status" role="status">{message}</p>}
    </div>
  </div>
}
