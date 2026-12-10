import type { Metadata } from "next";
import { buttonClass } from "../../components/ui/button";

export const metadata: Metadata = { title: "Guide" };

const sections = [
  ["Choose a workspace", "Try the demo with sample balances or connect a Stellar testnet account for wallet balances, Blend V2 and USDC transfers. The preview keeps payment schedules and cash policies in this browser."],
  ["Plan payments", "Add unpaid commitments and choose a minimum cash reserve. Headroom includes all open payments in required cash. Each payment needs manual approval."],
  ["Check coverage", "Estimated coverage is wallet USDC plus estimated recoverable savings divided by upcoming payments and reserve. XLM contributes to portfolio value. Collateral and conditional escrow income stay outside payment coverage."],
  ["Move USDC", "See how much cash is free to supply to Blend. If a payment needs savings, simulate and complete the withdrawal before reviewing the payment again. Liquidity can change before signing."],
  ["Read your results", "The stress simulator uses hypothetical scenarios. Escrow is simulated. Confirm testnet transactions on the ledger before counting them as settled."],
];

export default function GuidePage() {
  return (
    <div className="wrap">
      <header>
        <a className="brand" href="/" aria-label="Headroom home"><img src="/brand.svg" alt="" /></a>
        <a className={buttonClass("outline")} href="/wallet/">Wallet</a>
      </header>
      <main>
        <div className="heading">
          <div><h1>Headroom guide</h1><p>From your next payment to your next deposit.</p></div>
          <a className={buttonClass()} href="/overview/">Open overview</a>
        </div>
        <section className="guide">
          {sections.map(([title, copy]) => (
            <article className="border-b border-[#e6eeea] py-4 last:border-0" key={title}>
              <h2>{title}</h2>
              <p>{copy}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
