"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Deposit = { id: string; amount: number; currency_code: string; payment_method: string; payment_reference: string; payment_date: string; status: string; created_at: string }
type PaymentMethod = { id: string; country_code: string; currency_code: string; method_name: string; instructions: string }
type Props = { countryCode: string; currencyCode: string; paymentMethods: PaymentMethod[]; deposits: Deposit[] }

export function WalletDeposit({ countryCode, currencyCode, paymentMethods, deposits }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [methodName, setMethodName] = useState("")
  const [copiedAsset, setCopiedAsset] = useState("")
  const [copyMessage, setCopyMessage] = useState("")
  const receivingAddress = "0x7c25f806e98861e8d05de18f2869404871d13f14"
  const availableMethods = paymentMethods.filter((method) => method.country_code === countryCode && method.currency_code === currencyCode)

  async function copyReceivingAddress(asset: string) {
    try {
      await navigator.clipboard.writeText(receivingAddress)
      setCopiedAsset(asset)
      setCopyMessage(`${asset} receiving address copied.`)
    } catch {
      setCopiedAsset("")
      setCopyMessage("Copy was unavailable. Select and copy the address manually.")
    }
  }
  const selectedMethod = availableMethods.find((method) => method.method_name === methodName) || availableMethods[0]
  const verifiedBalance = deposits.filter((deposit) => deposit.status === "VERIFIED").reduce((sum, deposit) => sum + Number(deposit.amount), 0)
  const pendingCount = deposits.filter((deposit) => deposit.status === "PENDING VERIFICATION").length

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setMessage("")
    try {
      const { error } = await createClient().rpc("submit_gnf_wallet_deposit", {
        _amount: Number(form.get("amount")),
        _currency_code: currencyCode,
        _payment_method: String(form.get("payment_method") || ""),
        _payment_reference: String(form.get("payment_reference") || "").trim(),
        _payment_date: String(form.get("payment_date") || ""),
      })
      if (error) {
        setMessage(error.code === "23505"
          ? "This payment reference has already been submitted. Check your deposit history before trying again."
          : error.code === "REQUEST_TIMEOUT"
            ? "We couldn’t confirm this deposit. Check your wallet history before retrying to avoid a duplicate."
            : "We couldn’t submit this deposit. Check the amount, active payment method, reference, and payment date, then try again.")
        return
      }
      formElement.reset()
      setMethodName("")
      setMessage("Deposit submitted for verification. It will be added to your verified wallet balance only after review.")
      router.refresh()
    } catch {
      setMessage("We couldn’t confirm this deposit. Check your wallet history before retrying to avoid a duplicate.")
    } finally {
      setBusy(false)
    }
  }

  return <section id="wallet" className="gnf-portal-section">
    <div className="gnf-section-heading"><div><span className="eyebrow">MEMBER WALLET</span><h2>Wallet Center</h2></div><span className="gnf-status-pill">{pendingCount} pending</span></div>
    <div className="gnf-stat-grid"><article><span>Verified deposit total</span><strong>{currencyCode} {verifiedBalance.toFixed(2)}</strong><small>This is a verified deposit total, not a spendable balance; outgoing transactions are not tracked yet.</small></article><article><span>Awaiting review</span><strong>{deposits.filter((deposit) => deposit.status === "PENDING VERIFICATION").reduce((sum, deposit) => sum + Number(deposit.amount), 0).toFixed(2)} {currencyCode}</strong><small>{pendingCount} deposit{pendingCount === 1 ? "" : "s"} awaiting review</small></article></div>
    <p className="gnf-disclaimer">Send funds only using the instructions shown for your country and currency. Your submission records a payment for review; it does not move funds automatically.</p>
    <div className="gnf-feature-card-grid" aria-label="Wallet capabilities">
      <article className="gnf-feature-card"><span className="eyebrow">CARD FUNDING</span><h3>Provider not connected</h3><p>No card numbers or security codes are collected in this app. Card funding and saved cards remain off until a tokenizing provider is connected.</p><button className="button button-outline" type="button" disabled>Card funding unavailable</button></article>
      <article className="gnf-feature-card"><span className="eyebrow">WITHDRAWALS</span><h3>Not available</h3><p>Withdrawals require a wallet ledger and administrator approval workflow that are not enabled in this preview.</p><button className="button button-outline" type="button" disabled>Request withdrawal</button></article>
    </div>
    <section className="gnf-crypto-options" aria-labelledby="gnf-crypto-heading">
      <div><span className="eyebrow">CRYPTO DEPOSIT</span><h3 id="gnf-crypto-heading">Ethereum network</h3><p>Both options use the Ethereum network and the same receiving address.</p></div>
      <div className="gnf-crypto-grid">
        {[{ asset: "USDC", network: "ERC-20 token" }, { asset: "ETH", network: "Native token" }].map(({ asset, network }) => <article className="gnf-crypto-card" key={asset}>
          <div><span>{network}</span><h4>{asset}</h4></div>
          <code>{receivingAddress}</code>
          <button className="button button-outline" type="button" onClick={() => copyReceivingAddress(asset)}>{copiedAsset === asset ? "Copied" : `Copy ${asset} address`}</button>
        </article>)}
      </div>
      <p className="gnf-crypto-warning">Address provided by you; verify it independently before sending. Send only USDC on Ethereum (ERC-20) or ETH on Ethereum. Transfers on other networks may be unrecoverable. Deposits stay pending until an administrator verifies them; automated blockchain confirmations are not configured.</p>
      <p className="gnf-copy-status" role="status" aria-live="polite">{copyMessage}</p>
    </section>
    {availableMethods.length ? <form className="gnf-data-form" onSubmit={submit}>
      <div className="gnf-form-row"><label>Deposit amount ({currencyCode})<input name="amount" type="number" min="0.01" max="100000000" step="0.01" inputMode="decimal" required /></label><label>Payment method<select name="payment_method" value={selectedMethod?.method_name || ""} onChange={(event) => setMethodName(event.target.value)} required>{availableMethods.map((method) => <option key={method.id} value={method.method_name}>{method.method_name}</option>)}</select></label></div>
      {selectedMethod?.instructions && <p className="gnf-disclaimer">{selectedMethod.instructions}</p>}
      <div className="gnf-form-row"><label>Payment reference<input name="payment_reference" minLength={3} maxLength={200} autoComplete="off" required /></label><label>Payment date<input name="payment_date" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={new Date().toISOString().slice(0, 10)} required /></label></div>
      <button className="button button-dark" disabled={busy}>{busy ? "Submitting…" : "Submit wallet deposit"}</button>
      {message && <p className="gnf-form-notice" role="status">{message}</p>}
    </form> : <p className="gnf-empty-state">No active deposit method is configured for {countryCode} · {currencyCode}. Contact GNF support before sending funds.</p>}
    {deposits.length ? <div className="gnf-table-wrap"><table className="gnf-table"><thead><tr><th>Submitted</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th></tr></thead><tbody>{deposits.map((deposit) => <tr key={deposit.id}><td>{new Date(deposit.created_at).toLocaleDateString()}</td><td>{deposit.currency_code} {Number(deposit.amount).toFixed(2)}</td><td>{deposit.payment_method}</td><td className="gnf-hash">{deposit.payment_reference}</td><td><span className="gnf-status-pill">{deposit.status}</span></td></tr>)}</tbody></table></div> : <p className="gnf-empty-state">No wallet deposits have been submitted yet.</p>}
  </section>
}
