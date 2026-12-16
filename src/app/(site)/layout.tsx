import { Suspense } from "react";
import Script from "next/script";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CookieConsent } from "@/components/layout/CookieConsentClient";
import { Analytics } from "@/components/analytics/Analytics";
import { SitewideJsonLd } from "@/components/seo/SitewideJsonLd";
import StickyContactBar from "@/components/StickyContactBar";
import { getCourtDistrictMap } from "@/lib/db/district-content";

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const courtDistrictsBySlug = await getCourtDistrictMap();

  return (
    <>
      <SitewideJsonLd />
      <Header />
      {children}
      <Suspense fallback={null}>
        <ChatWidget />
      </Suspense>
      <Footer />
      <StickyContactBar courtDistrictsBySlug={courtDistrictsBySlug} />
      <CookieConsent />
      <Analytics gaId={process.env.NEXT_PUBLIC_GA_ID || "G-3NLK4X21QL"} />
      <Script
        src="https://news.google.com/swg/js/v1/publisher.js"
        preferred-sources-control="manual"
        strategy="lazyOnload"
      />
      <Script id="preferred-source-init" strategy="lazyOnload">
        {`
          (self.PREFERRED_SOURCE = self.PREFERRED_SOURCE || []).push(function(preferredSource) {
            self.__PREFERRED_SOURCE_LOADED__ = true;
            preferredSource.init({ theme: 'light', lang: 'es' });
          });
        `}
      </Script>
    </>
  );
}
