# Headroom

Headroom helps Stellar users see how much USDC they can put into savings while keeping upcoming payments and a cash reserve covered.

The demo uses sample balances. The testnet workspace reads Blend V2 and Reflector and includes wallet-signed USDC transfers. Escrow is simulated, and cash reserve rules run in the app. Testnet signing and funded transaction flows are still being verified.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm test
npm run build
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173.
