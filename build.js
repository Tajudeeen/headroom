import { build } from "esbuild";
import { copyFileSync, mkdirSync, rmSync } from "node:fs";

const outdir = "public/workspace";
rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });
copyFileSync("brand.svg", "public/brand.svg");
copyFileSync("node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2", "public/dm.woff2");

// The existing workspace stays runnable while individual views move to React.
await build({
  entryPoints: ["app.js"],
  outdir,
  bundle: true,
  format: "esm",
  splitting: true,
  inject: ["shim.js"],
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.HEADROOM_TW_TESTNET_FEE_ADDRESS": JSON.stringify(process.env.HEADROOM_TW_TESTNET_FEE_ADDRESS || ""),
    global: "globalThis",
  },
  minify: true,
  platform: "browser",
  target: "es2022",
});
