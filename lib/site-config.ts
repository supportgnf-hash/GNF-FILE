export const siteConfig = {
  name: "GLOBAL NET FUND",
  shortName: "GNF",
  logoUrl: "/gnf-logo.png",
  category: "Saving Group",
  tagline: "Save Together. Build Together. Grow Together.",
  description: "GLOBAL NET FUND is a structured saving group designed to help members save together, build together and grow together through organized contributions, transparent records and scheduled payouts.",
  contactEmail: "support.gnf@gmail.com",
  officeAddress: {
    organization: "GLOBAL NET FUND",
    street: "100 Wall Street",
    locality: "New York, NY 10005",
    country: "United States",
  },
  supportHours: "Monday–Friday, 9:00 AM–5:00 PM ET",
  currency: "USD",
  contribution: { amount: 100, frequency: "weekly", safetyDeposit: 50, members: 10, payout: 1000, payoutCycle: "Friday pool cycles" },
  navigation: [
    { label: "About", href: "/about" }, { label: "How it works", href: "/how-it-works" },
    { label: "Savings", href: "/savings" }, { label: "Guidelines", href: "/guidelines" }, { label: "FAQ", href: "/faq" }, { label: "Translate", href: "/translator" }, { label: "Transcribe", href: "/transcriber" },
  ],
  footerLinks: [
    { label: "Membership", href: "/membership" }, { label: "Contributions", href: "/contributions" },
    { label: "Payouts", href: "/payouts" }, { label: "Payment instructions", href: "/payments" }, { label: "Support", href: "/support" },
  ],
} as const

export const faqItems = [
  { question: "What is GLOBAL NET FUND?", answer: "GNF is a community savings group that organizes recurring contributions and scheduled pool cycles. Members should review the current group rules before joining." },
  { question: "How do contributions and payouts work?", answer: "Members contribute on the schedule defined for their pool. Payout order and timing are communicated transparently in the member workspace. This demonstration does not accept or process payments." },
  { question: "Is this a bank account or investment?", answer: "No. GNF is presented as a community savings group, not a bank, investment product, or guarantee of returns. Confirm applicable terms and protections before participating." },
  { question: "How can I get help?", answer: `Use the contact form or email ${siteConfig.contactEmail}. The demo form does not send messages yet.` },
]

export const processSteps = [
  { number: "01", title: "Choose a pool", copy: "Review the available contribution tier, cadence, and group guidelines before deciding if a cycle is right for you." },
  { number: "02", title: "Contribute securely", copy: "Follow verified instructions provided directly in your member workspace. Never send funds based on an unverified message." },
  { number: "03", title: "Track the cycle", copy: "Keep contribution proof, status, and payout timing together in one clear member record." },
]
