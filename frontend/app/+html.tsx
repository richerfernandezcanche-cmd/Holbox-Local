// @ts-nocheck
import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

const APP_NAME = "Holbox · Guía Local";
const APP_DESC = "Descubre la magia de Isla Holbox. Tours, restaurantes, hoteles, taxis y más. Conecta con negocios locales por WhatsApp.";
const APP_URL = "https://holbox-local.preview.emergentagent.com";
const OG_IMAGE = `${APP_URL}/assets/logo_holbox.png`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es" style={{ height: "100%" }}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        {/* Primary SEO */}
        <title>{APP_NAME}</title>
        <meta name="description" content={APP_DESC} />
        <meta name="theme-color" content="#00B4D8" />
        <meta name="application-name" content="Holbox" />
        <meta name="apple-mobile-web-app-title" content="Holbox" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <link rel="apple-touch-icon" href="/assets/images/icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />

        {/* OpenGraph (Facebook / WhatsApp / Telegram) */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Holbox" />
        <meta property="og:title" content={APP_NAME} />
        <meta property="og:description" content={APP_DESC} />
        <meta property="og:url" content={APP_URL} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="es_MX" />
        <meta property="og:locale:alternate" content="en_US" />

        {/* Twitter card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={APP_NAME} />
        <meta name="twitter:description" content={APP_DESC} />
        <meta name="twitter:image" content={OG_IMAGE} />

        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              body > div:first-child { position: fixed !important; top: 0; left: 0; right: 0; bottom: 0; }
              [role="tablist"] [role="tab"] * { overflow: visible !important; }
              [role="heading"], [role="heading"] * { overflow: visible !important; }
            `,
          }}
        />
      </head>
      <body
        style={{
          margin: 0,
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}
      </body>
    </html>
  );
}
