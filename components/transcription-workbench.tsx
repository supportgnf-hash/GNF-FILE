"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Check, Copy, FileAudio, Languages, LoaderCircle, Mic, MicOff } from "lucide-react"

const MAX_AUDIO_BYTES = 4 * 1024 * 1024
const MAX_RECORDING_MS = 120_000

type TranscriptionResult = {
  transcript?: unknown
  language?: unknown
  durationInSeconds?: unknown
  error?: unknown
}

export function TranscriptionWorkbench() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [languageHints, setLanguageHints] = useState("")
  const [transcript, setTranscript] = useState("")
  const [detectedLanguage, setDetectedLanguage] = useState("")
  const [durationInSeconds, setDurationInSeconds] = useState<number | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [message, setMessage] = useState("")
  const [copied, setCopied] = useState(false)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const stopTimerRef = useRef<number | null>(null)

  useEffect(() => () => {
    if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current)
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.onstop = null
      recorderRef.current.stop()
    }
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  function stopRecording() {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current)
      stopTimerRef.current = null
    }
    if (recorderRef.current?.state === "recording") recorderRef.current.stop()
    setIsRecording(false)
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessage("Recording is not supported in this browser. Upload an audio file instead.")
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      streamRef.current = stream
      const preferredTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" })
        const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm"
        const recordedFile = new File([blob], `gnf-recording.${extension}`, { type: blob.type })
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        setIsRecording(false)
        if (recordedFile.size > MAX_AUDIO_BYTES) {
          setAudioFile(null)
          setMessage("This recording is over the 4 MB limit. Please record a shorter clip or upload a smaller audio file.")
          return
        }
        setAudioFile(recordedFile)
        setTranscript("")
        setDetectedLanguage("")
        setDurationInSeconds(null)
        setMessage("Recording ready to transcribe.")
      }
      recorder.onerror = () => {
        setMessage("Recording stopped unexpectedly. Please try again or upload an audio file.")
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        setIsRecording(false)
      }
      recorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
      setAudioFile(null)
      setTranscript("")
      setMessage("Recording started. Speak clearly and keep the microphone close.")
      stopTimerRef.current = window.setTimeout(() => {
        setMessage("The 2-minute recording limit was reached. Your clip is ready to transcribe.")
        stopRecording()
      }, MAX_RECORDING_MS)
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setMessage("Microphone access was not available. Check your browser permission or upload an audio file instead.")
    }
  }

  function selectAudio(file: File | undefined) {
    if (!file) return
    if (file.size > MAX_AUDIO_BYTES) {
      setAudioFile(null)
      setMessage("Audio files must be 4 MB or smaller.")
      return
    }
    if (!file.type.startsWith("audio/") && !/\.(aac|flac|m4a|mp3|mp4|mpeg|mpga|oga|ogg|wav|webm)$/i.test(file.name)) {
      setAudioFile(null)
      setMessage("Choose an audio file in MP3, WAV, M4A, OGG, WebM, or FLAC format.")
      return
    }
    setAudioFile(file)
    setTranscript("")
    setDetectedLanguage("")
    setDurationInSeconds(null)
    setMessage("")
  }

  async function transcribeAudio() {
    if (!audioFile) return
    setIsTranscribing(true)
    setMessage("")
    setTranscript("")
    try {
      const formData = new FormData()
      formData.append("audio", audioFile)
      formData.append("languages", languageHints)
      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(180_000),
      })
      const result = await response.json() as TranscriptionResult
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Transcription failed.")
      if (typeof result.transcript !== "string" || !result.transcript.trim()) throw new Error("No speech was detected. Try a clearer or longer recording.")
      setTranscript(result.transcript)
      setDetectedLanguage(typeof result.language === "string" ? result.language : "")
      setDurationInSeconds(typeof result.durationInSeconds === "number" ? result.durationInSeconds : null)
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === "TimeoutError"
        ? "Transcription is taking longer than expected. Try again or choose a shorter recording."
        : error instanceof Error ? error.message : "Transcription is temporarily unavailable. Please try again.")
    } finally {
      setIsTranscribing(false)
    }
  }

  async function copyTranscript() {
    try {
      await navigator.clipboard.writeText(transcript)
      setCopied(true)
      setMessage("Transcript copied to clipboard.")
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setMessage("Copy is unavailable in this browser. Select the transcript text to copy it.")
    }
  }

  const translationParams = new URLSearchParams({ text: transcript })
  if (detectedLanguage) translationParams.set("sourceLanguage", detectedLanguage)

  return (
    <section className="translation-workbench" aria-labelledby="transcription-title">
      <div className="translation-intro">
        <span className="translation-mark"><FileAudio aria-hidden="true" /></span>
        <div>
          <span className="eyebrow">GNF SPEECH TO TEXT</span>
          <h2 id="transcription-title">Turn speech into clear text.</h2>
          <p>Record a voice note or upload audio. The transcript can be reviewed and sent straight to the translator.</p>
        </div>
      </div>

      <div className="translation-language-options">
        <label className="translation-target" htmlFor="transcription-languages">
          <span>Language hints <small>Optional two-letter codes; helps when speech is mixed or accents are strong.</small></span>
          <input id="transcription-languages" value={languageHints} onChange={(event) => setLanguageHints(event.target.value.slice(0, 30))} maxLength={30} placeholder="Examples: en, es or fr, sw" />
        </label>
        <label className="translation-target" htmlFor="transcription-file">
          <span>Upload audio <small>MP3, WAV, M4A, OGG, WebM, or FLAC · up to 4 MB</small></span>
          <input id="transcription-file" type="file" accept="audio/*,.flac" onChange={(event) => selectAudio(event.currentTarget.files?.[0])} />
        </label>
      </div>

      <div className="translation-submit-row">
        <p>Use quiet, clear audio for the best results. Review names, accents, dates, and payment details before relying on a transcript.</p>
        <button className="button button-dark" type="button" onClick={isRecording ? stopRecording : startRecording} aria-pressed={isRecording} disabled={isTranscribing}>
          {isRecording ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
          {isRecording ? "Stop recording" : "Record audio"}
        </button>
      </div>

      {audioFile && <p className="translation-message" role="status">Selected: {audioFile.name} ({(audioFile.size / 1024).toFixed(0)} KB)</p>}

      <div className="translation-submit-row">
        <p><Languages aria-hidden="true" /> Your audio is sent securely to AI Gateway for transcription and is not saved by GNF.</p>
        <button className="button button-dark" type="button" onClick={transcribeAudio} disabled={!audioFile || isRecording || isTranscribing}>
          {isTranscribing ? <LoaderCircle className="spin" aria-hidden="true" /> : <FileAudio aria-hidden="true" />}
          {isTranscribing ? "Transcribing" : "Transcribe audio"}
        </button>
      </div>

      {message && <p className="translation-message" role="status">{message}</p>}

      <div className="translation-field translated-field" aria-live="polite" aria-busy={isTranscribing}>
        <div className="translation-field-heading">Transcript <small>{detectedLanguage ? `Detected language: ${detectedLanguage}` : "Your transcript will appear here"}</small></div>
        <div className={`translation-output${transcript ? " has-translation" : ""}`}>
          {isTranscribing ? <span className="translation-loading"><LoaderCircle aria-hidden="true" /> Transcribing your audio…</span> : transcript || <span className="translation-placeholder">Record or upload an audio file to begin.</span>}
        </div>
        <div className="translation-field-footer">
          <span>{transcript ? `${transcript.length} characters${durationInSeconds ? ` · ${durationInSeconds.toFixed(1)} sec` : ""}` : "Review before sharing"}</span>
          {transcript && <div className="translation-result-actions">
            <button className="voice-button" type="button" onClick={copyTranscript}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? "Copied" : "Copy"}</button>
            <Link className="voice-button" href={`/translator?${translationParams.toString()}`}>Translate this transcript</Link>
          </div>}
        </div>
      </div>
    </section>
  )
}
