# Headroom delivery checklist

Updated December 10, 2026. The initial private preview established the product flow. The release targets below are the acceptance criteria for the hackathon build.

| Target | Current evidence | Acceptance check |
| --- | --- | --- |
| Next.js and TypeScript, Tailwind CSS and shadcn/ui | App Router migration in progress. Guide is a React route with Tailwind and shadcn-style button variants. Existing workspace screens still use the browser bundle. | Migrate the remaining screens and shared UI to typed React components while preserving routes and workspace data. |
| Stellar SDK, RPC and testnet | Testnet balances and pool reads previously exercised. | Record network, issuer, pool and explorer links in the README. |
| Smart Account Kit and passkeys | Funded smart-wallet deployment, reconnect, Blend and guarded payments verified with a software WebAuthn credential and separate testnet fee payer. [Receipts](README.md#funded-passkey-authorization-evidence). | Repeat with a device passkey and the Freighter or Varial browser extension. |
| Blend V2 lending and liquidity | Funded deposit, position round trip and withdrawal confirmed with classic testnet accounts. [Receipts](README.md#stellar-testnet-evidence). | Reproduce the funded flow in the app with passkey approval. |
| Liquidity SDK and exact arithmetic | Typed calculation module shared with the workspace. USDC input parsing uses integer cents. | Expose a documented reusable API and test edge cases, including withdrawal shortfalls, rounding and overflow boundaries. |
| Rust and Soroban policy | Testnet policy deployed. An exact-floor payment settled and an over-floor payment failed simulation. Settings can sign floor updates and the payment flow invokes the policy. [Evidence](README.md#soroban-reserve-policy). | Verify the signed floor update and guarded payment end to end in a funded browser passkey wallet. |
| Caatinga deployment | Caatinga built and deployed the policy on testnet. ID is in caatinga.artifacts.json and build commands are in the README. | Re-run the build and deploy checks when the policy changes. |
| Reflector oracle and stress testing | Reflector quote status and timestamp are shown in the wallet and simulator. Tests cover stale, unavailable and malformed feeds. XLM price shocks change portfolio value without changing USDC coverage. | Include a live quote and a liquidity shortfall scenario in the recorded demo. |
| Verified USDC payments | Funded testnet transfer verified by token, sender, recipient and amount. [Receipt](README.md#stellar-testnet-evidence). Browser demo settlement also verified. | Reproduce the funded payment from the app and verify the Activity receipt. |
| Trustless Work escrow | Single-release inspection, delivery, approval, and exact payout reconciliation verified on Stellar testnet. A funded testnet transaction verified that the Caatinga-deployed guard fills the exact shortfall and rejects a stale balance. [Funding evidence](README.md#funding-an-existing-escrow). [Receipts](README.md#trustless-work-on-stellar-testnet). | Integrate agreement creation. Verify funding through the browser wallet and confirm the Trustless Work testnet fee address for browser release. |
| Gaian or Fystack sponsor API | Access and testnet settlement unverified. Gaian is preferred and Fystack is the fallback. | Complete and document one eligible provider payment flow with working credentials. |
| PostgreSQL and Drizzle | Browser storage in the preview. | Persist authenticated commitments, policies and reconciliation records with migrations and account-scoped reads. |
| Vitest and Soroban contract tests | Fourteen Vitest tests, three Soroban reserve-policy tests, and one escrow funding test pass. Commands are in the README. | Extend coverage for each additional integration. |
| Public GitHub and README | Source previously pushed to Tajudeeen/headroom. Visibility and listing linkage require confirmation. | Verify public access and document setup, architecture, tested integrations and explorer evidence. |
| Working demo and accessible deployment | Private preview deployed. | Record the full funded testnet flow and verify judges can open the deployment and reproduce it. |
| Stellar Passport | Account and project linkage unverified. | Verify team builder profiles have GitHub connected, link the public repo, and confirm submission receipt. |

The primary entry is Build your Bridge under DeFi & Savings. Reflector, Smart Wallets and Trustless Work are the intended bonus integrations. The sponsor payment entry depends on at least one working sponsor API and organizer confirmation of dual-entry eligibility.

| Date in December 2026 | Delivery milestone |
| --- | --- |
| 9 | Finalize the spec and verify integration access. Sponsor access remains open. |
| 10 | Project setup, wallet authentication and Stellar connectivity. |
| 11 | Blend deposits, positions and withdrawals. |
| 12 | Financial decision engine and coverage calculations. |
| 13 | Soroban policy contract and Caatinga deployment. |
| 14 | Reflector and stress testing. |
| 15 | USDC payment execution and settlement verification. |
| 16 | Trustless Work integration. |
| 17 | Gaian or Fystack integration. |
| 18 | Complete interface and reusable SDK. |
| 19 | End-to-end tests, documentation and demo recording. |
| 20 | Deployment verification and submission. |

The supplied listing shows a December 21 cutoff at 3:59 a.m., judging from December 21 to 30, and results December 30 at 11:59 p.m. Confirm the listing timezone and registration status in Stellar Passport. Target December 20 for submission.

[Organizer listing](https://www.risein.com/programs/build-your-bridge-hackathon)
