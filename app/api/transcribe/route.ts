import { createHash } from "node:crypto"
import { isIP } from "node:net"
import { transcribe } from "ai"
import { NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/service-role"

const MODEL = "openai/gpt-4o-transcribe"
const MAX_AUDIO_BYTES = 4 * 1024 * 1024
const AUDIO_EXTENSION = /\.(aac|flac|m4a|mp3|mp4|mpeg|mpga|oga|ogg|wav|webm)$/i
const LANGUAGE_CODE = /^[a-z]{2}$/

export async function POST(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")
  const forwardedAddresses = forwardedFor?.split(",").map((address) => address.trim()) || []
  const clientAddress = [...forwardedAddresses].reverse().find((address) => isIP(address))
  const trustedAddress = clientAddress || (process.env.NODE_ENV === "development" ? "local-development" : null)

  if (!trustedAddress) {
    return NextResponse.json({ error: "Transcription is temporarily unavailable. Please try again." }, { status: 503 })
  }

  const clientKey = createHash("sha256").update(trustedAddress).digest("hex")
  try {
    const supabase = createServiceRoleClient()
    const { data: allowed, error } = await supabase.rpc("consume_gnf_translation_quota", { _client_key: clientKey })
    if (error || allowed === null) {
      return NextResponse.json({ error: "Transcription is temporarily unavailable. Please try again." }, { status: 503 })
    }
    if (!allowed) {
      return NextResponse.json({ error: "Too many transcription requests. Please try again shortly." }, { status: 429 })
    }
  } catch {
    return NextResponse.json({ error: "Transcription is temporarily unavailable. Please try again." }, { status: 503 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: "Choose an audio file to transcribe." }, { status: 400 })
  }

  const audio = formData.get("audio")
  if (!(audio instanceof File) || audio.size === 0) {
    return NextResponse.json({ error: "Choose an audio file to transcribe." }, { status: 400 })
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: "Audio files must be 4 MB or smaller." }, { status: 413 })
  }
  if (!audio.type.toLowerCase().startsWith("audio/") && !AUDIO_EXTENSION.test(audio.name)) {
    return NextResponse.json({ error: "Use an audio file such as MP3, WAV, M4A, OGG, WebM, or FLAC." }, { status: 400 })
  }

  const rawLanguageHints = formData.get("languages")
  if (rawLanguageHints !== null && typeof rawLanguageHints !== "string") {
    return NextResponse.json({ error: "Language hints must be comma-separated two-letter language codes." }, { status: 400 })
  }
  const languageHints = typeof rawLanguageHints === "string" && rawLanguageHints.trim()
    ? rawLanguageHints.split(",").map((language) => language.trim().toLowerCase()).filter(Boolean)
    : []
  const languages = [...new Set(languageHints)]
  if (languages.length > 5 || languages.some((language) => !LANGUAGE_CODE.test(language))) {
    return NextResponse.json({ error: "Enter up to five two-letter language codes, such as en, es, or fr." }, { status: 400 })
  }

  try {
    const result = await transcribe({
      model: MODEL,
      abortSignal: request.signal,
      audio: new Uint8Array(await audio.arrayBuffer()),
      ...(languages.length > 0 ? { providerOptions: { openai: { languages } } } : {}),
    })
    if (!result.text.trim()) {
      return NextResponse.json({ error: "No speech was detected. Try a clearer or longer recording." }, { status: 422 })
    }
    return NextResponse.json({
      transcript: result.text,
      language: result.language ?? null,
      durationInSeconds: result.durationInSeconds ?? null,
    })
  } catch {
    return NextResponse.json({ error: "Transcription is temporarily unavailable. Please try again." }, { status: 503 })
  }
}
