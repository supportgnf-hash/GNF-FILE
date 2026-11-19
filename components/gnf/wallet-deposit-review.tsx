"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Deposit = { id: string; user_id: string; amount: number; currency_code: string; payment_method: string; payment_reference: string; payment_date: string; status: string; created_at: string }
type Member = { user_id: string; full_name: string; member_code: string }

export function WalletDepositReview({ deposits, members }: { deposits: Deposit[]; members: Member[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState("")
  const [message, setMessage] = useState("")

  async function review(depositId: string, approved: boolean) {
    setBusyId(depositId)
    setMessage("")
    const { error } = await createClient().rpc("review_gnf_wallet_deposit", { _deposit_id: depositId, _approved: approved })
    setBusyId("")
    if (error) {
      setMessage("The deposit could not be reviewed. Refresh the page and try again.")
      return
    }
    setMessage(`Deposit ${approved ? "verified" : "rejected"}.`)
    router.refresh()
  }

  return <section className="gnf-portal-section">
    <div className="gnf-section-heading"><div><span className="eyebrow">WALLET OPERATIONS</span><h2>Deposit verification</h2><p>Verify the payment with its provider before approving. Only verified deposits count toward member balances.</p></div></div>
    {message && <p className="gnf-form-notice" role="status">{message}</p>}
    {deposits.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Member</th><th>Amount</th><th>Method</th><th>Reference</th><th>Payment date</th><th>Status</th><th>Review</th></tr></thead><tbody>{deposits.map((deposit) => { const member = members.find((item) => item.user_id === deposit.user_id); return <tr key={deposit.id}><td>{member?.full_name || "Member"}<br /><small>{member?.member_code || deposit.user_id.slice(0, 8)}</small></td><td>{deposit.currency_code} {Number(deposit.amount).toFixed(2)}</td><td>{deposit.payment_method}</td><td className="gnf-hash">{deposit.payment_reference}</td><td>{new Date(`${deposit.payment_date}T00:00:00`).toLocaleDateString()}</td><td><span className="gnf-status-pill">{deposit.status}</span></td><td>{deposit.status === "PENDING VERIFICATION" ? <div className="gnf-review-actions"><button type="button" className="gnf-approve" disabled={Boolean(busyId)} onClick={() => review(deposit.id, true)}>{busyId === deposit.id ? "Saving…" : "Verify"}</button><button type="button" className="gnf-reject" disabled={Boolean(busyId)} onClick={() => review(deposit.id, false)}>Reject</button></div> : "—"}</td></tr> })}</tbody></table></div> : <p className="gnf-empty-state">No wallet deposits have been submitted yet.</p>}
  </section>
}
