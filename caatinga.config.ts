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
    deposit_guard: {
      path: "./contracts/deposit-guard",
      dependsOn: [],
      wasm: "./contracts/deposit-guard/target/wasm32v1-none/release/headroom_deposit_guard.wasm",
      deployArgs: {
        token: "CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU",
        policy: "CAVHTHFBUVO3DGPJBUV4XWYIWQG2LDJX5QDHAW4CSIORQTZYQXKEIXQZ",
        pool: "CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF",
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
