// web/src/pages/_app.tsx
import React from "react";
import Head from "next/head";
import dynamic from "next/dynamic";
import "@/styles/tokens.css";
import "@/styles/af.css";
import "./globals.css";
import type { AppProps } from "next/app";
import { inter } from "@/lib/fonts";
import GoogleAnalytics from "@/components/common/GoogleAnalytics";
import PageLayout, { type WithLayout } from "@/components/layout/PageLayout";
import { site } from "@/lib/site";
import { usePageTransitions } from "@/lib/pageTransition";

// Lazy load PrivacyModal since it's only shown on user interaction
const PrivacyModal = dynamic(() => import("@/components/common/PrivacyModal"), {
  ssr: false
});

export default function App({ Component, pageProps, router }: AppProps) {
  usePageTransitions();
  const layout = (Component as WithLayout).layout?.(pageProps);
  const page = <Component {...pageProps} />;
  return (
    <>
      <style jsx global>{`
        :root {
          --font-sans: ${inter.style.fontFamily}, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        }
      `}</style>
      <Head>
        <title>{site.title}</title>
        <meta name="description" content={site.description} />
        <meta name="author" content="Alex Fischman" />
        <meta name="robots" content="index, follow" />
        <link rel="icon" href="/af.ico" />
        <link rel="apple-touch-icon" href="/af_large.png" />
      </Head>
      <GoogleAnalytics />
      <PrivacyModal />
      {layout ? <PageLayout route={router.route} layout={layout}>{page}</PageLayout> : page}
    </>
  );
}
