import Link from "next/link"

type Profile = {
  created_at: string
  phone: string | null
  avatar_url: string | null
  currency_code: string
}

type Referral = { status: string }
type WalletDeposit = { amount: number; currency_code: string; status: string }
type LoanProgramSettings = { program_active: boolean; maximum_loan_amount: number | null; annual_interest_rate: number | null; minimum_repayment_periods: number | null; maximum_repayment_periods: number | null; terms_version: string | null }

type Props = {
  activeSection: string
  profile: Profile | null
  emailVerified: boolean
  membershipDays: number | null
  referrals: Referral[]
  walletDeposits: WalletDeposit[]
  loanProgramSettings: LoanProgramSettings | null
}

export function MemberFinancePreviews({ activeSection, profile, emailVerified, membershipDays, referrals, walletDeposits, loanProgramSettings }: Props) {
  const qualifiedReferrals = referrals.filter((referral) => referral.status === "Qualified").length
  const verifiedDeposits = walletDeposits.filter((deposit) => deposit.status === "VERIFIED")
  const verifiedDepositTotal = verifiedDeposits.reduce((total, deposit) => total + Number(deposit.amount), 0)
  const referralProgress = Math.min(100, Math.round((qualifiedReferrals / 5) * 100))
  const loanProgramPublished = loanProgramSettings?.program_active === true

  return <>
    <section className="gnf-portal-section" hidden={activeSection !== "loans"} aria-labelledby="member-loans-title">
      <div className="gnf-section-heading"><div className="gnf-loan-program-brand"><img src="/gnf-growth-emblem.png" alt="Global Net Fund growth emblem" /><div><span className="eyebrow">MEMBER LOAN PROGRAM</span><h2 id="member-loans-title">Loan eligibility</h2><p>Eligibility rules are shown for planning. Applications and balances are not active in this preview-only setup until terms are published and secured workflows are enabled.</p></div></div><span className="gnf-status-pill">{loanProgramPublished ? "Published" : "Not published"}</span></div>
      <div className="gnf-stat-grid">
        <article><span>Membership age</span><strong>{membershipDays == null ? "Not recorded" : `${membershipDays} days`}</strong></article>
        <article><span>Qualified referral records</span><strong>{qualifiedReferrals} / 5</strong></article>
        <article><span>Email verification</span><strong>{emailVerified ? "Confirmed" : "Pending"}</strong></article>
        <article><span>Available loan limit</span><strong>{loanProgramPublished && loanProgramSettings?.maximum_loan_amount ? `${profile?.currency_code || ""} ${Number(loanProgramSettings.maximum_loan_amount).toFixed(2)}`.trim() : "Unavailable"}</strong></article>
      </div>
      <div className="gnf-feature-progress"><div><span>Referral progress</span><strong>{referralProgress}%</strong></div><progress value={referralProgress} max={100} aria-label={`${referralProgress}% of the 5 referral target recorded`} /></div>
      <div className="gnf-feature-callout" role="note"><strong>{loanProgramPublished ? "Program published; applications still disabled." : "Program not published."}</strong><p>{loanProgramPublished ? "This program has no loan metrics yet. Applications, repayment, verification-review, and trust-score workflows are not wired into this preview." : "This program has no metrics available because it has not been published. A published program will still require the server-side eligibility and application workflow before members can apply."}</p></div>
      <ul className="gnf-feature-checklist">
        <li><span>Email confirmation</span><strong>{emailVerified ? "Confirmed" : "Not confirmed"}</strong></li>
        <li><span>90 active membership days</span><strong>{membershipDays == null ? "Not recorded" : membershipDays >= 90 ? "Met" : `${90 - membershipDays} days remaining`}</strong></li>
        <li><span>5 verified active referrals</span><strong>Not verifiable in current records</strong></li>
        <li><span>Identity, phone, trust, and default checks</span><strong>Not configured</strong></li>
      </ul>
      <button className="button button-dark" type="button" disabled aria-describedby="loan-preview-note">Apply for a loan</button>
      <p id="loan-preview-note" className="gnf-disclaimer">Loan terms, schedules, approvals, and repayments remain inactive until the finance schema is enabled and an administrator configures the program.</p>
    </section>

    <section className="gnf-portal-section" hidden={activeSection !== "savings"} aria-labelledby="member-savings-title">
      <div className="gnf-section-heading"><div><span className="eyebrow">SAVINGS &amp; INVESTMENTS</span><h2 id="member-savings-title">Build toward your goals</h2><p>Only verified wallet deposit records are available in the current setup; they are not a spendable wallet or savings balance.</p></div><span className="gnf-status-pill">Preview only</span></div>
      <div className="gnf-stat-grid">
        <article><span>Verified deposits on record</span><strong>{walletDeposits.length ? `${verifiedDeposits[0]?.currency_code || ""} ${verifiedDepositTotal.toFixed(2)}`.trim() : "No records"}</strong><small>{verifiedDeposits.length} administrator-verified deposit{verifiedDeposits.length === 1 ? "" : "s"}</small></article>
        <article><span>Savings accounts</span><strong>Not available</strong><small>No savings accounts are recorded; member funding actions are not wired.</small></article>
        <article><span>Investment plans</span><strong>Not configured</strong><small>No plans or return terms are published.</small></article>
      </div>
      <div className="gnf-feature-card-grid">
        <article className="gnf-feature-card"><span className="eyebrow">SAVINGS GOALS</span><h3>Scheduled saving</h3><p>Daily, weekly, monthly, fixed, and emergency plans will appear when savings account workflows are connected.</p><button className="button button-outline" type="button" disabled>Create a savings goal</button></article>
        <article className="gnf-feature-card"><span className="eyebrow">INVESTMENTS</span><h3>Published plans</h3><p>Investment amounts, maturity dates, and returns require administrator-approved plan terms.</p><button className="button button-outline" type="button" disabled>Browse investment plans</button></article>
        <article className="gnf-feature-card"><span className="eyebrow">WITHDRAWALS</span><h3>Request a withdrawal</h3><p>The wallet ledger and withdrawal queue are installed, but member requests and payout actions remain disabled in this preview.</p><button className="button button-outline" type="button" disabled>Request withdrawal</button></article>
      </div>
      <p className="gnf-disclaimer">No savings returns, investment earnings, or wallet balance are simulated.</p>
    </section>

    <section className="gnf-portal-section" hidden={activeSection !== "trust-score"} aria-labelledby="member-trust-title">
      <div className="gnf-section-heading"><div><span className="eyebrow">MEMBER TRUST</span><h2 id="member-trust-title">Trust score dashboard</h2><p>The score cannot be calculated until verification, contribution, repayment, and fraud records are available.</p></div><span className="gnf-status-pill">Not calculated</span></div>
      <div className="gnf-trust-score-card"><span>Current score</span><strong>Unavailable</strong><small>Scoring rules are displayed below; no score is inferred from missing information.</small></div>
      <div className="gnf-feature-card-grid">
        <article className="gnf-feature-card"><span className="eyebrow">POSITIVE FACTORS</span><h3>Earn up to 100 points</h3><ul><li>Profile completion: +10</li><li>Verified email: +10</li><li>Verified phone: +10</li><li>Verified headshot: +10</li><li>Government ID: +15</li><li>5 verified referrals: +15</li><li>Consistent contributions: +10</li><li>Timely loan repayment: +20</li></ul></article>
        <article className="gnf-feature-card"><span className="eyebrow">RISK FACTORS</span><h3>Items requiring review</h3><ul><li>Overdue payment: −15</li><li>Defaulted loan: −30</li><li>Referral fraud: −50</li><li>Fake verification attempt: −50</li></ul></article>
      </div>
      <p className="gnf-disclaimer">Loan eligibility will also require 90 active days, 5 verified active referrals, at least 70 trust points, 90% profile completion, and no active, overdue, defaulted, or fraud-flagged account.</p>
    </section>

    <section className="gnf-portal-section" hidden={activeSection !== "verification"} aria-labelledby="member-verification-title">
      <div className="gnf-section-heading"><div><span className="eyebrow">IDENTITY &amp; ACCOUNT</span><h2 id="member-verification-title">Verification center</h2><p>Review the verification signals available to this account.</p></div><span className="gnf-status-pill">Limited setup</span></div>
      <div className="gnf-feature-checklist">
        <div><span>Email</span><strong>{emailVerified ? "Confirmed" : "Not confirmed"}</strong></div>
        <div><span>Phone</span><strong>{profile?.phone ? "Number on profile; verification not recorded" : "Not provided"}</strong></div>
        <div><span>Profile photo</span><strong>{profile?.avatar_url ? "Uploaded" : "Not uploaded"}</strong></div>
        <div><span>Government ID &amp; selfie</span><strong>Upload workflow unavailable</strong></div>
        <div><span>Review history</span><strong>Not recorded</strong></div>
      </div>
      <div className="gnf-feature-callout" role="note"><strong>Identity document uploads are off.</strong><p>This preview does not collect ID or selfie images. The requested 90-day retention period still needs an automated cleanup job before document intake can be safely enabled.</p></div>
      <Link className="button button-outline" href="/dashboard/profile">Manage profile photo</Link>
    </section>
  </>
}

export function AdminFinanceReadiness() {
  return <section className="gnf-portal-section" aria-labelledby="admin-finance-readiness-title">
    <div className="gnf-section-heading"><div><span className="eyebrow">FINANCE MODULES</span><h2 id="admin-finance-readiness-title">Setup status</h2><p>The database foundation is installed; transaction workflows and provider connections remain inactive in this preview.</p></div><span className="gnf-status-pill">Preview only</span></div>
    <div className="gnf-feature-card-grid">
      <article className="gnf-feature-card"><span className="eyebrow">CARD FUNDING</span><h3>Manual methods only</h3><p>Card entry and saved cards are unavailable; no card details are collected.</p><button className="button button-outline" type="button" disabled>Card provider not connected</button></article>
      <article className="gnf-feature-card"><span className="eyebrow">CRYPTO</span><h3>Manual verification</h3><p>The existing Ethereum address is shown to members. Deposits are not automatically confirmed or credited.</p><button className="button button-outline" type="button" disabled>Chain monitoring not configured</button></article>
      <article className="gnf-feature-card"><span className="eyebrow">LOANS &amp; SAVINGS</span><h3>Workflows inactive</h3><p>Tables are installed, but eligibility checks, applications, repayment schedules, investment plans, and member actions are not connected.</p><button className="button button-outline" type="button" disabled>Workflow unavailable</button></article>
      <article className="gnf-feature-card"><span className="eyebrow">IDENTITY REVIEW</span><h3>Document intake off</h3><p>The existing headshot upload remains available. ID/selfie review and 90-day file cleanup are not configured.</p><button className="button button-outline" type="button" disabled>Verification workflow unavailable</button></article>
    </div>
  </section>
}
