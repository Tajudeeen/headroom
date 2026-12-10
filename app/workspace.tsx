"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

export default function Workspace({ screen }: { screen: string }) {
  const [mounted, setMounted] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.body.dataset.page = screen;
    try {
      setShowSplash(!sessionStorage.floatStarted);
      sessionStorage.floatStarted = "1";
    } catch {
      // A browser that blocks storage can still render the workspace shell.
    }
    setMounted(true);
  }, [screen]);

  return (
    <>
      {showSplash && <div id="splash"><img src="/brand.svg" width="72" alt="Headroom" /></div>}
      <canvas id="waves" aria-hidden="true" />
      <div id="app" />
      <dialog />
      <div role="status" id="toast" />
      {mounted && <Script src="/workspace/app.js" type="module" strategy="afterInteractive" onError={() => setFailed(true)} />}
      {failed && <p className="wrap" role="alert">The workspace could not load. Reload this page to retry.</p>}
      <noscript>Headroom requires JavaScript to connect wallets and calculate payment coverage.</noscript>
    </>
  );
}
