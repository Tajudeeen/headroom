import { defineConfig } from "@caatinga/core";

export default defineConfig({
  project: "headroom",
  defaultNetwork: "testnet",
  contracts: {
    reserve_policy: {
      path: "./contracts/reserve-policy",
      dependsOn: [],
      wasm: "./contracts/reserve-policy/target/wasm32v1-none/release/headroom_reserve_policy.wasm",
      deployArgs: {
        token: "CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU",
      },
    },
  },
  networks: {
    testnet: {
      rpcUrl: "https://soroban-testnet.stellar.org",
      networkPassphrase: "Test SDF Network ; September 2015",
    },
  },
});
