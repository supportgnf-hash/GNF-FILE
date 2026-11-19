type PaymentMethod = { id: string; country_code: string; currency_code: string; method_name: string; instructions: string }

export function PaymentInstructions({ methods }: { methods: PaymentMethod[] }) {
  return <section className="payment-instructions" aria-labelledby="payment-title">
    <div className="payment-heading">
      <span className="eyebrow">CURRENT PAYMENT OPTIONS</span>
      <h2 id="payment-title">Use an active method for your country.</h2>
      <p>Payment options and instructions are managed by GNF administrators and may vary by country and currency.</p>
    </div>
    {methods.length ? <div className="wallet-grid">{methods.map((method) => <article className="wallet-card" key={method.id}>
      <div className="wallet-title-row"><span className="wallet-asset-icon" aria-hidden="true">{method.currency_code.slice(0, 1)}</span><div><h3>{method.method_name}</h3><span>{method.country_code} · {method.currency_code}</span></div></div>
      <p>{method.instructions}</p>
    </article>)}</div> : <p className="gnf-empty-state">No active payment methods are currently published. Contact GNF support before sending funds.</p>}
    <div className="payment-safety-note" role="note"><p><strong>Verify before you send.</strong> Follow only the current instructions shown here. If no matching payment option is listed for your country, contact GNF support. Payments are reviewed manually and are not considered complete until verified.</p></div>
  </section>
}
