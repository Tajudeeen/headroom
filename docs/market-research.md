# Why keep payroll cash out of a lending pool?

Market research · 23 December 2026 · [Back to Headroom](../README.md)

A studio has 1,000 USDC, owes contractors 500 and wants 200 left for emergencies. It can deposit 300. Before the owner signs, another 50 becomes due. Who catches the difference?

Headroom is designed for the person who approves both contractor payments and deposits at a small team using USDC. Once the owner saves the revised total on Stellar, the old 300 instruction fails. The owner can review the new limit of 250. This example comes from a [Stellar testnet run](../README.md#what-settled-on-stellar-testnet).

## What businesses report

| Source | Finding | What it tells us |
| --- | --- | --- |
| [Intuit QuickBooks, 2026 US late payments report](<https://quickbooks.intuit.com/r/small-business-data/small-business-late-payments-report-2026/>) | 39% of owners surveyed said a late payment made covering payroll or bills difficult in the previous year. | Cash timing matters. The survey covers businesses broadly. It does not measure losses caused by lending USDC. |
| [Small-business discussion on Reddit](<https://www.reddit.com/r/smallbusiness/comments/1yadnu3/how_much_time_do_you_spend_managing_stressing/>) | An owner with over 20 years in business described spending most mornings managing cash flow. Another described keeping close watch when cash covered just four or five days. | These are individual accounts of time pressure. They cannot establish how often it occurs across businesses. |
| [Float Cash Flow review on Capterra, 4 December 2018](<https://www.capterra.com/p/226486/Float-Cash-Flow/reviews/>) | A company director described spreadsheets going stale during updates and valued Float’s connection to Xero. | Data freshness matters. Headroom still relies on the owner to record bills, so manual entry could create similar friction. |

## Why this matters on Stellar

[Circle’s case study of Rise](<https://www.circle.com/case-studies/rise>) documents USDC payroll for international teams. [Rise’s own guide](<https://www.riseworks.io/blog/how-rise-earn-works>) describes earning yield between payroll dates and planning a buffer before payouts. These two sources describe the same provider. They show that payroll and lending can overlap in practice.

[Blend’s lending documentation](<https://docs.blend.capital/users/lending-borrowing/lending>) says withdrawals require enough unborrowed assets in the pool. Blend describes a liquidity shortfall as unlikely. The decision for a team with a fixed payday is whether it wants to depend on a future withdrawal at all.

## What a team could use instead

| Alternative | When it works well | What Headroom changes |
| --- | --- | --- |
| Separate payroll wallet | A team can transfer the entire payroll amount when it becomes known. This may be simpler and isolates funds from unrelated spending. | A team using one wallet can check the saved total during a Blend deposit. Other wallet spending remains possible. |
| Spreadsheet and direct Blend deposit | The person preparing the forecast also checks the latest figures before signing. | The contract rejects a stale balance, reserve or saved bill total during the deposit. |
| [Rho automatic transfers](<https://www.rho.co/help-center/treasury/setting-up-auto-transfer-rules>) | Teams using bank accounts can set balance thresholds. Rho warns that a transfer triggered just before payday may arrive too late. | Headroom checks how much USDC stays in the wallet before lending it. |
| [Rise Earn](<https://www.riseworks.io/blog/how-rise-earn-works>) | Teams already using Rise can earn on payroll funds between funding and payout. | Headroom excludes the saved amount due from the deposit. A team may prefer Rise if it wants to earn on payroll funds themselves. |

## What the evidence supports

The [deposit contract](../contracts/deposit-guard/src/lib.rs) checks the wallet balance, reserve and saved total in the same transaction as the Blend deposit. On testnet, the stale 300 and excessive 250.01 requests failed simulation. The [250 deposit](https://stellar.expert/explorer/testnet/tx/7eb993848cc788e03b39ee3288218168c1a424a41392efef03f02a4d39e14d44) and [550 payment](https://stellar.expert/explorer/testnet/tx/c1e4fa31197ad934384281ffd08a9098ae13b73646353920fa9b75e367776223) settled, leaving 200 test USDC.

Only the total and reserve are published as part of the cash plan. Bill details stay in the browser. The guard cannot discover an omitted bill, protect an unsaved change or stop transfers through another app.

## What remains unknown

There is no independent Headroom usage study in this evidence. We still need to learn how often USDC payers revise bills before signing, whether they would publish a total, and whether the additional signature is worth the protection. A team that already separates payroll reliably may have little reason to switch. The [validation checklist](../README.md#remaining-work) describes the comparison to run.
