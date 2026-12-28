import type { Metadata } from "next";
import { buttonClass } from "../../components/ui/button";

export const metadata: Metadata = { title: "Guide" };

const sections = [
  ["Choose a workspace", "Try the demo with sample balances or connect a Stellar testnet account for wallet balances, Blend V2 and USDC transfers. Your list of bills stays in this browser."],
  ["Check your wallet", "In Wallet, connect Varial or Freighter on Stellar testnet. Check that the selected address matches your extension. Keep test XLM in the signing account for fees and use the USDC asset from the Blend test pool. A passkey wallet needs a separate fee payer."],
  ["Recover a missing plan", "Retry the wallet checks before editing. Bill details are local to this browser. If you changed devices, compare the saved total with the original schedule before lowering it. For an interrupted transaction, use Check status and review Activity before trying again."],
  ["Plan payments", "Add unpaid commitments and choose a minimum cash reserve. Headroom includes all open payments in required cash. Each payment needs manual approval."],
  ["Try a surprise bill", "In the demo, open Overview, choose Review a deposit, then Use maximum. Review the deposit and add a $500 bill. Check the lower limit before confirming. Reset the sample in Settings."],
  ["Save your total", "On testnet, set a reserve in Settings. Before depositing, sign to save the total of all unpaid bills on Stellar. Both the reserve and the total are public. Check for bills on other devices before lowering it. Update the total again after paying or changing a bill."],
  ["What gets checked?", "For deposits through Headroom, Stellar checks the wallet balance, saved bills and reserve together. If any of them changed, start a new review. Other apps can still spend your money."],
  ["Check coverage", "Estimated coverage is wallet USDC plus estimated recoverable savings divided by upcoming payments and reserve. XLM contributes to portfolio value. Collateral and conditional escrow income stay outside payment coverage."],
  ["Move USDC", "See how much cash is free to supply to Blend. If a payment needs savings, simulate and complete the withdrawal before reviewing the payment again. Liquidity can change before signing."],
  ["Read your results", "The stress simulator uses hypothetical scenarios. Escrow lab is experimental. Sample releases only affect the demo balance. Testnet escrow uses existing agreements. Confirm testnet transactions on the ledger before counting them as settled."],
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
          <div className="actions">
            <a className={buttonClass()} href="/try/">Practice without a wallet</a>
            <a className={buttonClass()} href="https://www.youtube.com/watch?v=d5qpmBAZ02g">Watch demo</a>
            <a className={buttonClass()} href="https://github.com/Tajudeeen/headroom#what-settled-on-stellar-testnet">Testnet receipts</a>
          </div>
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
