"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Check, Copy, Languages, LoaderCircle, Mic, MicOff, Volume2 } from "lucide-react"

type RecognitionResult = { 0: { transcript: string }; isFinal: boolean; length: number }
type RecognitionEvent = { results: ArrayLike<RecognitionResult> }
type RecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type RecognitionConstructor = new () => RecognitionLike

declare global {
  interface Window {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
}

export function TranslationWorkbench() {
  const [sourceText, setSourceText] = useState("")
  const [targetLanguage, setTargetLanguage] = useState("Spanish (Latin America)")
  const [sourceLanguage, setSourceLanguage] = useState("")
  const [speechLocale, setSpeechLocale] = useState("")
  const [translatedText, setTranslatedText] = useState("")
  const [isTranslating, setIsTranslating] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [message, setMessage] = useState("")
  const [copied, setCopied] = useState(false)
  const recognitionRef = useRef<RecognitionLike | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const text = params.get("text")
    const language = params.get("sourceLanguage")
    if (text) setSourceText(text.slice(0, 3000))
    if (language) setSourceLanguage(language.slice(0, 80))
  }, [])

  async function translate() {
    if (!sourceText.trim() || !targetLanguage.trim()) return
    setIsTranslating(true)
    setMessage("")
    setTranslatedText("")
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sourceText, targetLanguage, sourceLanguage }),
        signal: AbortSignal.timeout(90_000),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Translation failed.")
      setTranslatedText(result.translatedText)
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === "TimeoutError"
        ? "Translation is taking longer than expected. Please try again in a moment."
        : error instanceof Error ? error.message : "Translation is temporarily unavailable.")
    } finally {
      setIsTranslating(false)
    }
  }

  function toggleListening() {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setMessage("Voice input is not supported in this browser. You can still type or paste text.")
      return
    }
    const recognition = new Recognition()
    recognition.lang = speechLocale.trim() || navigator.language || "en-US"
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript || "").join(" ")
      setSourceText(transcript)
    }
    recognition.onerror = () => {
      setIsListening(false)
      setMessage("Microphone input stopped. Check your browser permission or type your text instead.")
    }
    recognition.onend = () => setIsListening(false)
    recognitionRef.current = recognition
    setMessage("")
    try {
      recognition.start()
      setIsListening(true)
    } catch {
      setMessage("The microphone could not start. Please try again or type your text.")
      setIsListening(false)
    }
  }

  async function copyTranslation() {
    try {
      await navigator.clipboard.writeText(translatedText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setMessage("Copy is unavailable in this browser. Select the translated text to copy it.")
    }
  }

  return (
    <section className="translation-workbench" aria-labelledby="translation-title">
      <div className="translation-intro">
        <span className="translation-mark"><Languages aria-hidden="true" /></span>
        <div>
          <span className="eyebrow">GLOBAL LANGUAGE SUPPORT</span>
          <h2 id="translation-title">Say it your way.</h2>
          <p>Translate everyday text, city and state names, and messages into the language or regional dialect you need.</p>
        </div>
      </div>

      <div className="translation-language-options">
        <label className="translation-target">
          <span>Translate into</span>
          <input value={targetLanguage} onChange={(event) => setTargetLanguage(event.target.value)} maxLength={80} placeholder="Any language or dialect, e.g. Hausa or French (Canada)" />
        </label>
        <label className="translation-target">
          <span>Source language <small>Optional hint for accuracy; leave blank to auto-detect</small></span>
          <input value={sourceLanguage} onChange={(event) => setSourceLanguage(event.target.value)} maxLength={80} placeholder="e.g. English or Swahili" />
        </label>
        <label className="translation-target">
          <span>Voice input language <small>Optional locale, e.g. fr-FR or ha-NG</small></span>
          <input value={speechLocale} onChange={(event) => setSpeechLocale(event.target.value)} maxLength={35} placeholder="Auto-detect from your device" />
        </label>
      </div>

      <div className="translation-columns">
        <label className="translation-field">
          <span className="translation-field-heading">Your text <small>{sourceLanguage ? `Source language: ${sourceLanguage}` : "Source language is detected automatically"}</small></span>
          <textarea value={sourceText} onChange={(event) => setSourceText(event.target.value.slice(0, 3000))} maxLength={3000} rows={8} placeholder="Type, paste, or use voice input. Place names such as cities and states are welcome." />
          <span className="translation-field-footer">
            <span>{sourceText.length}/3000</span>
            <button className={`voice-button${isListening ? " is-listening" : ""}`} type="button" onClick={toggleListening} aria-pressed={isListening}>
              {isListening ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
              {isListening ? "Stop listening" : "Speak"}
            </button>
          </span>
        </label>

        <div className="translation-field translated-field" aria-live="polite" aria-busy={isTranslating}>
          <div className="translation-field-heading">Translation <small>{targetLanguage || "Choose a target language"}</small></div>
          <div className={`translation-output${translatedText ? " has-translation" : ""}`}>
            {isTranslating ? <span className="translation-loading"><LoaderCircle aria-hidden="true" /> Translating your text…</span> : translatedText || <span className="translation-placeholder">Your translation will appear here.</span>}
          </div>
          <div className="translation-field-footer">
            <span>{translatedText ? `${translatedText.length} characters` : "Private to this session"}</span>
            {translatedText && <button className="voice-button" type="button" onClick={copyTranslation}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? "Copied" : "Copy"}</button>}
          </div>
        </div>
      </div>

      {message && <p className="translation-message" role="status">{message}</p>}
      <div className="translation-submit-row">
        <p><Volume2 aria-hidden="true" /> Voice input uses your browser&apos;s speech recognition. For a more accurate audio transcript, use the <Link href="/transcriber">GNF Transcriber</Link>. Review names, dates, and important instructions before relying on either result. Translation text is sent securely to AI Gateway and is not saved by GNF.</p>
        <button className="button button-dark" type="button" onClick={translate} disabled={isTranslating || !sourceText.trim() || !targetLanguage.trim()}>
          {isTranslating ? <LoaderCircle className="spin" aria-hidden="true" /> : <Languages aria-hidden="true" />}
          {isTranslating ? "Translating" : "Translate"}
        </button>
      </div>
    </section>
  )
}
