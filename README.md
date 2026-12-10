# Headroom

Headroom helps Stellar users see how much USDC they can put into savings while keeping upcoming payments and a cash reserve covered.

The demo uses sample balances. The testnet workspace reads Blend V2 and Reflector and includes wallet-signed USDC transfers. The Escrow screen can inspect live Trustless Work single-release contracts on testnet. Escrow creation and release are simulated in the demo. Cash reserve rules run in the app. The funded classic-account testnet flow has verified ledger receipts below. Browser passkey signing still needs end-to-end verification.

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


### Trustless Work testnet inspection

Open **Escrow → Inspect sample contract** to read the public single-release contract from the Trustless Work viewer. The smoke check returned two pending milestones and a 0 USDC balance. The inspector reads the contract, token balance and token precision from Stellar RPC. The account balance and payment coverage calculations are independent of escrow results.

[Trustless Work viewer](https://viewer.trustlesswork.com/) · [Sample contract](https://stellar.expert/explorer/testnet/contract/CC2GJZ542YODRMWBM3IHDDIFSEYXK47A7X5Z35YDNJKYBKTUVMJNEP37)

### Soroban reserve policy

The reserve policy pins one Stellar asset at deployment. A wallet owner sets its own minimum balance and authorizes each guarded payment. The policy rejects a payment if the post-payment balance would fall below that minimum. It does not take custody or govern direct wallet transfers, lending deposits, or payments made through other contracts. A missing policy blocks guarded payments. The current web workspace still uses its browser reserve checks while the on-chain signing flow is integrated.

Run the contract tests and build the WASM with Rust, the `wasm32v1-none` target, and Stellar CLI.

```sh
rustup target add wasm32v1-none
cargo test --locked --manifest-path contracts/reserve-policy/Cargo.toml
npx ctg build reserve_policy
npx ctg deploy reserve_policy --network testnet --source YOUR_FUNDED_TESTNET_IDENTITY --no-generate --if-changed
```

The wallet passes reserve and payment amounts to the contract as integer token units. For the configured testnet USDC asset, one USDC equals 10,000,000 units. Caatinga records the deployed address in `caatinga.artifacts.json`.

Caatinga deployed the [reserve policy on Stellar testnet](https://stellar.expert/explorer/testnet/contract/CAVHTHFBUVO3DGPJBUV4XWYIWQG2LDJX5QDHAW4CSIORQTZYQXKEIXQZ) on December 10, 2026. A disposable classic wallet [set its floor](https://stellar.expert/explorer/testnet/tx/db143e7cc723d6b2f563731567c1038e94e6396bce06c2a72acd88c88d70f09b) to 999 test USDC, leaving 1 USDC available. A proposed transfer of 1.0000001 USDC failed simulation with `ReserveViolation` (contract error 3). A [payment of exactly 1 USDC](https://stellar.expert/explorer/testnet/tx/6454f0873ef2efb37d657e76cd4f311babf669c11b05bb1e0fc549df8095ee15) settled at ledger 6171983 and left the payer at the configured floor. Connected wallets can inspect their on-chain floor from Settings.
