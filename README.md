# Headroom

Headroom helps Stellar users see how much USDC they can put into savings while keeping upcoming payments and a cash reserve covered.

The demo uses sample balances. The testnet workspace reads Blend V2 and Reflector and includes wallet-signed USDC transfers. The Escrow screen can inspect live Trustless Work single-release contracts on testnet. Escrow creation and release are simulated in the demo. Cash reserve rules run in the app. The funded classic-account testnet flow has verified ledger receipts below. Browser passkey signing still needs end-to-end verification.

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


## Stellar testnet evidence

The same transaction builders Headroom uses were exercised with disposable, funded Stellar testnet accounts on December 10, 2026. The run deposited 1 test USDC to Blend V2, withdrew 0.9999999 test USDC from that position, and transferred 1 test USDC to a second funded account.

| Action | Ledger | Receipt |
| --- | ---: | --- |
| Deposit | 6171777 | [Blend supply](https://stellar.expert/explorer/testnet/tx/c0fd609f9d3c1800427a507848f658a49a6678aca851ea9b47f73559ab00f264) |
| Withdraw | 6171778 | [Blend withdrawal](https://stellar.expert/explorer/testnet/tx/f5c59074b3f74b315e89593d40b1d770af002e9cb89294938c231d395891f82f) |
| Pay | 6171779 | [USDC transfer](https://stellar.expert/explorer/testnet/tx/e100ac432c087f92ca4a6eac1d89f8c51a6df3c4b27c9fb206e2ae6c690cd666) |

Headroom checks the token contract, sender, recipient and transferred amount before marking a payment paid. Activity records the exact amount in the receipt and CSV. Cash planning rounds down to cents. Blend testnet uses its own [test token and pool deployments](https://docs.blend.capital/mainnet-deployments).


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

The reserve policy pins one Stellar asset at deployment. A wallet owner sets its own minimum balance and authorizes each guarded payment. The policy rejects a payment if the post-payment balance would fall below that minimum. It does not take custody or govern direct wallet transfers, lending deposits, or payments made through other contracts. A missing policy blocks guarded payments. On the testnet workspace, Settings signs a floor update and Headroom routes scheduled USDC payments through the policy contract. The app verifies the settled contract call and transfer before marking a payment paid. Browser passkey signing still needs a funded end-to-end run.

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

A disposable software WebAuthn credential deployed and reconnected a smart wallet. A separate classic testnet account signed the fee-paying transaction envelopes. The smart wallet received 0.05 Blend testnet USDC. The test exercised the app's deployment receipt verification and passkey authorization helpers with live Stellar transactions. Device authentication and the Freighter browser extension prompt still require a browser run.

| Action | Ledger | Receipt |
| --- | ---: | --- |
| Set reserve to 0.02 USDC | 6172167 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/4b53b32c11081f0b827486d79c079e0804b1e1d5173a0d91678867af96ecb7e2) |
| Deposit 0.02 USDC | 6172171 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/05266a47a47c21c20c228a9387c05516aeeba22433a65c12ed36868499f0f06e) |
| Withdraw 0.01 USDC | 6172176 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/933d5ad329425f521ff15d22994386ac23a1798c1517d1661b1a9460cf61b751) |
| Pay 0.01 USDC through the reserve policy | 6172181 | [Testnet receipt](https://stellar.expert/explorer/testnet/tx/aa2b5cc6bd1a923344abf50454cc040a4da7eefc92cb20e898c21c2a24e764ac) |
