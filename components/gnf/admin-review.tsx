"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Review = { id: string; user_id: string; amount: number; currency_code: string; payment_method: string; payment_reference: string; payment_date: string; status: string; created_at: string; admin_note: string | null }

export function AdminReview({ initialRows }: { initialRows: Review[] }) {
  const [rows, setRows] = useState(initialRows)
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState<string | null>(null)
  const router = useRouter()

  async function review(id: string, status: "VERIFIED" | "REJECTED") {
    setSaving(id)
    setMessage("")
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from("gnf_payment_submissions").update({ status, reviewed_by: user?.id, reviewed_at: new Date().toISOString() }).eq("id", id)
    setSaving(null)
    if (error) setMessage("Review could not be saved. Confirm your admin role and try again.")
    else {
      setRows((current) => current.map((row) => row.id === id ? { ...row, status } : row))
      setMessage(`Submission marked ${status.toLowerCase()} and recorded in the audit log.`)
      router.refresh()
    }
  }

  return <>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {rows.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Submitted</th><th>Member</th><th>Amount</th><th>Method</th><th>Payment reference</th><th>Status</th><th>Review</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{new Date(row.created_at).toLocaleDateString()}</td><td className="gnf-hash">{row.user_id}</td><td>{row.currency_code} {Number(row.amount).toFixed(2)}</td><td>{row.payment_method}</td><td className="gnf-hash">{row.payment_reference}</td><td><span className="gnf-status-pill">{row.status}</span></td><td>{row.status === "PENDING VERIFICATION" ? <div className="gnf-review-actions"><button type="button" className="gnf-approve" disabled={saving === row.id} onClick={() => review(row.id, "VERIFIED")}>Verify</button><button type="button" className="gnf-reject" disabled={saving === row.id} onClick={() => review(row.id, "REJECTED")}>Reject</button></div> : "Reviewed"}</td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No payment submissions to review.</p>}
  </>
}
