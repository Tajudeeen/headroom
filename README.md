# Headroom

**How much USDC can I deposit and still make payroll?**

Headroom checks what a small team owes and how much cash it wants to keep for emergencies before it deposits USDC into Blend on Stellar.

[Try without a wallet](https://useheadroom.vercel.app/try/) · [Watch the demo](https://www.youtube.com/watch?v=d5qpmBAZ02g) · [Open the workspace](https://useheadroom.vercel.app/overview/)

[Payroll protection merged in PR #3](https://github.com/Tajudeeen/headroom/pull/3) · [Code changes](https://github.com/Tajudeeen/headroom/compare/24421e2...f50bd6b) · [Market research and alternatives](docs/market-research.md) · [Testnet receipts](#what-settled-on-stellar-testnet) · [Remaining work](#remaining-work)

## Try it without a wallet

[Try the guided $500 bill exercise](https://useheadroom.vercel.app/try/) · [Open the full workspace](https://useheadroom.vercel.app/overview/)

The practice page starts fresh each time. It uses sample balances in memory and leaves your current wallet and saved workspace alone. You can give feedback at any point by closing the deposit dialog and choosing **Give feedback**. [How feedback works](feedback/README.md)

For the full workspace, [run the app locally](#run-locally) and open [Overview](http://localhost:4173/overview/?demo). If you have used the demo before, reset the sample in Settings first.

1. In the guided exercise choose **Try a deposit** (in Overview choose **Review a deposit**), then **Use maximum → Review deposit**. Of $8,320.50 in cash, $5,275 is due and $1,500 stays in reserve. That leaves $1,545.50.
2. Choose **Add the $500 bill** in the exercise or **Try adding a $500 bill** in Overview. No money moves. The new limit is $1,045.50.
3. Review and confirm the smaller deposit. In the guided exercise, check that $7,275 remains. Choose **Pay $5,775 in sample bills**. The studio keeps exactly $1,500 in reserve. Choose **Start over** to repeat.

## Full Orbit · December 22, 2026

[Earlier work at 24421e2](https://github.com/Tajudeeen/headroom/tree/24421e2d23a282975e9b058783024808adcc651c) included the dashboard, reserve policy, direct Blend transactions and escrow. That deposit path relied on local planning. The new [deposit guard](contracts/deposit-guard/src/lib.rs) verifies the exact wallet balance, saved payment total and reserve inside the same transaction that supplies USDC to Blend. It rejects a stale quote even if the browser missed an update.

### What settled on Stellar testnet

A disposable classic wallet started with 1,000 test USDC. [Deploy receipt](https://stellar.expert/explorer/testnet/tx/ddfd5ab87cb7a31d56f34099851ad9de7c8f42f6190492db0defe5337934f2b5) · [Contract](https://stellar.expert/explorer/testnet/contract/CBXNCPSV4N4V2M3DXLKSJJABA72PXX4JYC6ZH3LAHQOUHXJCOLV2AZ43)

| Action | Result |
| --- | --- |
| Set aside [200 for emergencies](https://stellar.expert/explorer/testnet/tx/9e7b3374d68afa197dbe2a80c36e61a136b674c3599bb502ada2d25294c47da2) and [500 for bills](https://stellar.expert/explorer/testnet/tx/803e6c97d0aae2ba9bb68b43fbf5599b088aba29dbfd7ff19fbf792ae3280b4e) | A 300 deposit passed simulation. |
| [Increase bills to 550](https://stellar.expert/explorer/testnet/tx/e8a852d34d8667f52c599d0d56dcb21144edfb6c0ab3370567fb31014003d405) | The old 300 quote failed simulation with error 3. A fresh 250.01 request failed with error 4. Neither was submitted. |
| [Deposit 250 into Blend](https://stellar.expert/explorer/testnet/tx/7eb993848cc788e03b39ee3288218168c1a424a41392efef03f02a4d39e14d44) | Ledger 6389831 left 750 USDC. |
| [Pay 550 to a second wallet](https://stellar.expert/explorer/testnet/tx/c1e4fa31197ad934384281ffd08a9098ae13b73646353920fa9b75e367776223) | Ledger 6389832 left exactly 200 USDC. |

After installing dependencies, run `node verify-deposit.mjs` with Node 24 to check both calls and token events while RPC history is available. Older receipts remain linked above. Run `cargo test --locked --manifest-path contracts/deposit-guard/Cargo.toml` for the local regression test with a mock pool. Build with Stellar CLI 30.1.0 using `stellar contract build` inside the contract directory.

### What the protection covers

Set the reserve in Settings, add bills in Payments and choose Deposit. The wallet signs a separate update whenever the saved total needs to change. The aggregate and reserve are public. Bill names and dates stay in this browser. Check other devices before lowering the total. After a payment, review the remaining total before the next deposit. Saving a total moves no funds.

Only deposits routed through this guard check the saved bills. Unsaved changes, missing bills, other apps and direct wallet transfers are outside this protection. Deposits carry lending and liquidity risk. The test used SDK signatures.

## Browser wallet results

December 23, 2026 · [Tested source](https://github.com/Tajudeeen/headroom/tree/d5c4aa94a4b9e36922368c8c20af2eae3eff6bf1) · Local production build · Stellar testnet

| Signing path | Starting USDC | Reserve | Bills | Blend deposit | Payment | Cash left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Firefox 153 with Freighter 5.49.0 | 1,000 | [200](https://stellar.expert/explorer/testnet/tx/531886996698cfc5ca6e79212e764f841bdd6df2ab0633fb0eb23a78bb465f2c) | [550](https://stellar.expert/explorer/testnet/tx/d9a59a770d6846a4ea153fea562086283ec76f7d5e2ff4ea4872da0c11635a14) | [250](https://stellar.expert/explorer/testnet/tx/b8f76f07d6e2bb6cef132d424310ccfa5b60ae3f5420a9238981d772ba2b7ab6) | [550](https://stellar.expert/explorer/testnet/tx/62e6de232011f6e35aadf8f3132532b0b26149a23d8d792f868b1fe9583b65ea) | 200 |
| Chromium with a virtual passkey | 10 | [2](https://stellar.expert/explorer/testnet/tx/aaf8e4140b94f54036ee449b318a99b82d7cbf1f9faa2dc03fd491519ca25de2) | [5](https://stellar.expert/explorer/testnet/tx/31f12b46b31e86a905df35f5ff45ce12aa65899a86d8ff3263e80cd6efe53df4) | [3](https://stellar.expert/explorer/testnet/tx/a196da8dbb33b4691775c1230557eb0bdf5c885f77da4158f9fa69b0197cba31) | [5](https://stellar.expert/explorer/testnet/tx/50838f4ef3283879a36094f0a3c5bc7bced80750d08ba80536b7f8948e6f584b) | 2 |

**Freighter.** Headroom blocked 250.01 before signing. Cancelling the 250 request in Freighter left Activity empty. Retrying produced one deposit at ledger 6394703. The payment reached a separate wallet at ledger 6394707. Activity matched both ledger records. The bill was marked paid, and the app requested a review of the saved total before another deposit.

**Passkey.** Chromium used a virtual WebAuthn authenticator to authorize the [smart wallet](https://stellar.expert/explorer/testnet/tx/5dd1986242f466b1c3ece19f497b32db0380996b43e1b569b8a99314361258a4) operations. A test adapter used a separate account and the Stellar SDK to sign the fee envelopes. Headroom blocked 3.01 before signing. The 3 deposit and 5 payment settled on testnet. A physical passkey paired with the Freighter fee prompt remains unverified.

These runs used disposable accounts. They establish transaction behavior in the tested browsers. Independent user testing and the public deployment check remain separate.

## Verification and recovery

On **Wallet**, compare the extension account with the selected testnet address. A stored address alone does not prove the extension can sign. Headroom checks the fee payer and network again before requesting the transaction signature. For passkeys the fee payer is separate from the smart wallet.

Review saved totals in **Activity → Plan**. These entries record future updates, not transfers. If the browser has fewer bills than the saved plan, compare all devices before confirming a lower total. If storage fails, preserve the existing browser data and check pending transactions in the explorer before retrying.

Run `npm ci`, `npm test`, `npm run typecheck` and `npm run build`. With Python Playwright and its Chromium browser installed, run `python scripts/smoke.py` from the repository root. Set `CHROMIUM_PATH` to use another Chromium executable. The browser checks serve the local export, block external requests and use sample data. They do not sign or send funds.

Run the contract tests with `cargo test --locked --manifest-path contracts/<name>/Cargo.toml` for each of `deposit-guard`, `reserve-policy` and `escrow-funding`.

## Remaining work

Local checks on December 28 covered 21 application tests, five Rust tests, type checking and the production build. Chromium checks used widths of 360, 390, 430 and 1,440 pixels. Earlier wallet runs are documented separately above.

### Before the Full Orbit submission

- [ ] **Physical mobile check.** Repeat the [public exercise](https://useheadroom.vercel.app/try/) on a phone and reset it.
- [x] **Test Freighter signing.** [Verified cancellation, retry, deposit, payment and Activity receipts](#browser-wallet-results).
- [ ] **Check physical passkey signing.** Repeat with a device passkey and the Freighter fee prompt, including cancellation and retry.
- [x] **Handle missing wallets.** An extension check now offers wallet setup, retry and a wallet-free exercise. Tested in Chromium without an extension.
- [ ] **Test with three people who pay contractors in USDC.** Have each person calculate a deposit limit with their usual method and with Headroom. Use the same anonymized bills for both attempts, vary the order and add a late bill. Record time, mistakes and whether they can explain the new limit without help.
- [ ] **Check the submission.** Include the public demo, the code changes and the testnet receipts. Open each link while signed out and confirm the submission on DoraHacks.

### Separate escrow work

Creating a new agreement on testnet and confirming a funded escrow release in a browser wallet remain open. The payroll example works without escrow.

## Passkey wallet on testnet

Use a browser with Varial or Freighter connected to a funded Stellar testnet account. On the Wallet page, select **Create passkey wallet**. Freighter signs the fee-paying deployment transaction. For later transactions, the passkey authorizes the smart-wallet operation, then Freighter signs the transaction that pays its XLM fee. The fee payer and smart wallet have separate balances.

To prepare a funded demo, copy the new smart wallet's contract address and send it Blend testnet USDC from a funded Stellar account. In Headroom, set a reserve floor in Settings, supply and withdraw a small amount in Savings, then send a scheduled payment and check Activity for the exact ledger receipt.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm test
npm run typecheck
npm run build
python3 -m http.server 4173 --directory out
```

Open http://localhost:4173.

[Technology selection, acceptance checklist and delivery dates](ROADMAP.md)


## Earlier Stellar testnet evidence

The same transaction builders Headroom uses were exercised with disposable, funded Stellar testnet accounts on December 10, 2026. The run deposited 1 test USDC to Blend V2, withdrew 0.9999999 test USDC from that position, and transferred 1 test USDC to a second funded account.

| Action | Ledger | Receipt |
| --- | ---: | --- |
| Deposit | 6171777 | [Blend supply](https://stellar.expert/explorer/testnet/tx/c0fd609f9d3c1800427a507848f658a49a6678aca851ea9b47f73559ab00f264) |
| Withdraw | 6171778 | [Blend withdrawal](https://stellar.expert/explorer/testnet/tx/f5c59074b3f74b315e89593d40b1d770af002e9cb89294938c231d395891f82f) |
| Pay | 6171779 | [USDC transfer](https://stellar.expert/explorer/testnet/tx/e100ac432c087f92ca4a6eac1d89f8c51a6df3c4b27c9fb206e2ae6c690cd666) |

Headroom checks the token contract, sender, recipient and transferred amount before marking a payment paid. Activity records the exact amount in the receipt and CSV. Cash planning rounds down to cents. Blend testnet uses its own [test token and pool deployments](https://docs.blend.capital/mainnet-deployments).

### When a cash plan changes

A new bill can lower the proposed deposit, but it cannot increase the amount you entered. If the saved bill total differs from this browser's total, review both before relying on coverage or the payment forecast. If the cash plan fails to load, you can still withdraw when wallet balances, Blend liquidity and the withdrawal simulation pass.

### When a transaction stays pending

Select **Check status**. If the network no longer has enough history to confirm the outcome, check the transaction ID in your wallet and Stellar Expert. Enter the last six characters to archive it as unverified in **Activity** on this device. This unlocks other actions without resending the transaction or marking a bill paid. The original payment stays blocked to prevent a duplicate. Verify what happened before removing or recreating it.


### Trustless Work on Stellar testnet

Open **Escrow → Inspect sample contract** to read the public single-release contract from the Trustless Work viewer. The smoke check returned two pending milestones and a 0 USDC balance. The inspector reads the contract, token balance and token precision from Stellar RPC. The account balance and payment coverage calculations are independent of escrow results.

For the supported Trustless Work single-release contract version, the assigned service provider can mark a pending milestone delivered. An assigned approver can then approve it. An authorized release signer can review the receiver amount and both fees after the contract is funded and every milestone is approved. Headroom checks the roles, current state, and reviewed payout before signing. It matches the settled contract call and exact USDC transfer events before recording the receipt in Activity. Live agreement creation is pending.

A disposable escrow [marked its milestone delivered](https://stellar.expert/explorer/testnet/tx/d640a9df14fd6360d81832cd6340dbe4cde46113f6125fa029cbc780a0c55146) at ledger 6175758 and [approved the milestone](https://stellar.expert/explorer/testnet/tx/799b17fb0cf629009bfffedcabebba84da530e91169ad0d740c062bc0f8e4c98) at ledger 6175762. The app's transaction builders and receipt verification passed with a disposable classic testnet signer. The approval readback showed the threshold had been met.

The release screen supports the pinned single-release Wasm and Headroom's Blend testnet USDC asset. Set `HEADROOM_TW_TESTNET_FEE_ADDRESS` to the public Stellar testnet fee recipient confirmed by Trustless Work before running `npm run build`. Headroom leaves signing unavailable when this setting is empty. The release confirmation still needs a funded run through the browser wallet.

A second disposable escrow was [funded with 1 test USDC](https://stellar.expert/explorer/testnet/tx/77d428ca42bdfde7516087679bd297d934b8a2c58d020332eeafd97768348203). Headroom blocked preparation before approval. After the milestone was approved, the app's release builder and verifier confirmed the [release at ledger 6176242](https://stellar.expert/explorer/testnet/tx/ff5171af424f05f8bc0cb9aaff27d89403b533dee300cddf066a1889c9415bfa). The receipt showed 0.987 USDC to the receiver, 0.01 USDC as the platform fee, and 0.003 USDC as the Trustless Work fee. All three destinations used the same disposable test account. Stellar RPC confirmed the escrow was released with zero USDC remaining.

[Trustless Work viewer](https://viewer.trustlesswork.com/) · [Sample contract](https://stellar.expert/explorer/testnet/contract/CC2GJZ542YODRMWBM3IHDDIFSEYXK47A7X5Z35YDNJKYBKTUVMJNEP37)

### Funding an existing escrow

Connect a testnet wallet, set its on-chain reserve in **Settings**, then inspect an open agreement in **Escrow** and select **Review funding**. Headroom supports the pinned Trustless Work single-release Wasm and the Blend testnet USDC asset. The funding review shows the amount needed to reach the agreement total, the escrow contract address, and the agreement receiver.

Headroom reserves cash for scheduled payments in the workspace. The funding guard enforces the on-chain reserve and the reviewed escrow balance in the same transaction as the deposit. A changed escrow balance or changed agreement terms require a fresh review. Headroom records the exact deposit in Activity after matching the contract call and USDC transfer on Stellar. Deposits held in escrow stay outside available cash.

```sh
cargo test --locked --manifest-path contracts/escrow-funding/Cargo.toml
npx ctg build escrow_funding
npx ctg deploy escrow_funding --network testnet --source YOUR_FUNDED_TESTNET_IDENTITY --no-generate --if-changed
```

In a funded testnet run, the guard rejected a deposit before the wallet set a reserve. The escrow started at 0.25 USDC. Headroom reconciled the [0.75 USDC deposit at ledger 6176414](https://stellar.expert/explorer/testnet/tx/fe0f110e340adfce89071dcb8b4d5b7a696c427c4c12611032fef43a2a7538eb), and Stellar RPC showed exactly 1 USDC held in escrow. A repeat simulation using the old balance failed. This run used a disposable classic testnet signer. Browser passkey and extension signing still need a funded run. [Funding guard deployment](https://stellar.expert/explorer/testnet/contract/CCQEEGKFRKJENLB63VMYBV2RF4XOUQM4ZKVLVFBYJQ5MY5SIWN7G2YL2)

### Soroban reserve policy

The reserve policy pins one Stellar asset at deployment. A wallet owner sets its own minimum balance and authorizes each guarded payment. The policy rejects a payment if the post-payment balance would fall below that minimum. It does not take custody or govern direct wallet transfers, lending deposits, or payments made through other contracts. A missing policy blocks guarded payments. On the testnet workspace, Settings signs a floor update and Headroom routes scheduled USDC payments through the policy contract. The app verifies the settled contract call and transfer before marking a payment paid. The browser tests above cover Freighter and a virtual passkey. Physical device verification remains open.

Run the contract tests and build the WASM with Rust, the `wasm32v1-none` target, and Stellar CLI.

```sh
rustup target add wasm32v1-none
cargo test --locked --manifest-path contracts/reserve-policy/Cargo.toml
npx ctg build reserve_policy
npx ctg deploy reserve_policy --network testnet --source YOUR_FUNDED_TESTNET_IDENTITY --no-generate --if-changed
```

The wallet passes reserve and payment amounts to the contract as integer token units. For the configured testnet USDC asset, one USDC equals 10,000,000 units. Caatinga records the deployed address in `caatinga.artifacts.json`.

Caatinga deployed the [reserve policy on Stellar testnet](https://stellar.expert/explorer/testnet/contract/CAVHTHFBUVO3DGPJBUV4XWYIWQG2LDJX5QDHAW4CSIORQTZYQXKEIXQZ) on December 10, 2026. A disposable classic wallet [set its floor](https://stellar.expert/explorer/testnet/tx/db143e7cc723d6b2f563731567c1038e94e6396bce06c2a72acd88c88d70f09b) to 999 test USDC, leaving 1 USDC available. A proposed transfer of 1.0000001 USDC failed simulation with `ReserveViolation` (contract error 3). A [payment of exactly 1 USDC](https://stellar.expert/explorer/testnet/tx/6454f0873ef2efb37d657e76cd4f311babf669c11b05bb1e0fc549df8095ee15) settled at ledger 6171983 and left the payer at the configured floor. Connected wallets can inspect their current on-chain floor or sign an update from Settings.


### Pricing and stress scenarios

The live wallet and simulator show the timestamp of the most recent usable Reflector XLM/USD quote. Quotes older than 20 minutes, unavailable quotes, and invalid responses leave XLM unpriced. Refresh the snapshot to retry the feed. The simulator treats XLM price changes as changes in estimated portfolio value. Only wallet USDC and estimated recoverable Blend USDC count toward payment coverage. A liquidity reduction or unexpected expense can create a projected shortfall without moving funds.


### Funded passkey authorization evidence

A disposable software WebAuthn credential deployed and reconnected a smart wallet. A separate classic testnet account signed the fee-paying transaction envelopes. The smart wallet received 0.05 Blend testnet USDC. The test exercised the app's deployment receipt verification and passkey authorization helpers with live Stellar transactions. See the [later browser tests](#browser-wallet-results) for the extension and virtual passkey results.

| Action | Ledger | Receipt |
| --- | ---: | --- |
| Set reserve to 0.02 USDC | 6172167 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/4b53b32c11081f0b827486d79c079e0804b1e1d5173a0d91678867af96ecb7e2) |
| Deposit 0.02 USDC | 6172171 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/05266a47a47c21c20c228a9387c05516aeeba22433a65c12ed36868499f0f06e) |
| Withdraw 0.01 USDC | 6172176 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/933d5ad329425f521ff15d22994386ac23a1798c1517d1661b1a9460cf61b751) |
| Pay 0.01 USDC through the reserve policy | 6172181 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/aa2b5cc6bd1a923344abf50454cc040a4da7eefc92cb20e898c21c2a24e764ac) |
