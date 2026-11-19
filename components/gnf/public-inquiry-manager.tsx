"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

type Inquiry = { id: string; full_name: string; email: string; category: string; message: string; status: string; admin_response: string | null; created_at: string }
const statuses = ["Open", "In progress", "Resolved", "Closed"]

export function PublicInquiryManager({ initialRows }: { initialRows: Inquiry[] }) {
  const router = useRouter()
  const [rows, setRows] = useState(initialRows)
  const [saving, setSaving] = useState<string | null>(null)
  const [notice, setNotice] = useState("")

  async function saveInquiry(event: React.FormEvent<HTMLFormElement>, row: Inquiry) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const status = String(form.get("status") || "Open")
    const response = String(form.get("admin_response") || "").trim()
    setSaving(row.id)
    setNotice("")
    const { data: { user } } = await createClient().auth.getUser()
    const { error } = await createClient().from("gnf_public_inquiries").update({
      status,
      admin_response: response || null,
      reviewed_by: user?.id || null,
      reviewed_at: new Date().toISOString(),
    }).eq("id", row.id)
    setSaving(null)
    if (error) {
      setNotice("This inquiry could not be updated. Refresh the page and try again.")
      return
    }
    setRows((current) => current.map((item) => item.id === row.id ? { ...item, status, admin_response: response || null } : item))
    setNotice("Inquiry updated. Use the email link to respond to the sender.")
    router.refresh()
  }

  return <section className="gnf-portal-section" id="public-inquiries">
    <div className="gnf-section-heading"><div><span className="eyebrow">PUBLIC SUPPORT</span><h2>Website inquiries</h2><p>Messages submitted through the contact form are visible only to administrators.</p></div><span className="gnf-status-pill">{rows.filter((row) => row.status === "Open" || row.status === "In progress").length} open</span></div>
    {notice && <p className="gnf-form-notice" role="status">{notice}</p>}
    {rows.length ? <div className="gnf-support-list">{rows.map((row) => <article className="gnf-support-card" key={row.id}><div className="gnf-section-heading"><div><span className="eyebrow">{row.category} · {new Date(row.created_at).toLocaleString()}</span><h3>{row.full_name}</h3></div><a className="text-link" href={`mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent("GNF support request")}`}>{row.email}</a></div><p>{row.message}</p><form className="gnf-data-form" onSubmit={(event) => saveInquiry(event, row)}><label>Status<select name="status" defaultValue={row.status}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><label>Internal response note<textarea name="admin_response" defaultValue={row.admin_response || ""} maxLength={5000} rows={3} /></label><button className="button button-outline" disabled={saving === row.id}>{saving === row.id ? "Saving…" : "Save inquiry"}</button></form></article>)}</div> : <p className="gnf-empty-state">There are no website inquiries yet.</p>}
  </section>
}
