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
    escrow_funding: {
      path: "./contracts/escrow-funding",
      dependsOn: [],
      wasm: "./contracts/escrow-funding/target/wasm32v1-none/release/headroom_escrow_funding.wasm",
      deployArgs: {
        token: "CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU",
        policy: "CAVHTHFBUVO3DGPJBUV4XWYIWQG2LDJX5QDHAW4CSIORQTZYQXKEIXQZ",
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
