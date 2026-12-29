import { siteUrl } from "@/lib/seo";
import { winterSettings } from "@/lib/winter";
import {localizePublicMetadata} from "@/lib/public-metadata";
import type { CSSProperties } from "react";
import { VisualContentProvider } from "@/components/VisualContent";
import { getVisualContent, visualCssVariables, visualPages } from "@/lib/visual-content-server";
import {getAdminSession} from "@/lib/admin-auth";
import {prisma} from "@/lib/prisma";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/cyrillic-400.css";
import "@fontsource/inter/cyrillic-500.css";
import "@fontsource/inter/cyrillic-600.css";
import "@fontsource/montserrat/latin-700.css";
import "@fontsource/montserrat/cyrillic-700.css";
import "./globals.css";
import "./signature.css";
import "./design-3.css";
import "./interface.css";
import "./typography.css";
import { getLocale } from "@/lib/locale";
import { LocaleProvider } from "@/components/LocaleProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";

export async function generateMetadata() {
  return localizePublicMetadata({
  icons: {
    shortcut: "/favicon.ico?v=2",
    icon: [
      { url: "/favicon.ico?v=2", sizes: "16x16 32x32 48x48 64x64", type: "image/x-icon" },
      { url: "/images/flyvision-tab-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: { url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  other: { "apple-mobile-web-app-title": "Flyvision" },
  metadataBase: siteUrl,
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    yandex: process.env.YANDEX_SITE_VERIFICATION || undefined,
  },
  title: {
    default: "Flyvision — музыкальное шоу",
    template: "%s | Flyvision",
  },
  description: "Первый концерт Flyvision и новые выпуски проекта.",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "Flyvision Song Contest",
    title: "Flyvision — музыкальное шоу",
    description: "Первый концерт Flyvision и новые выпуски проекта.",
    images: [{ url: "/images/hero-bg-beijing.jpg", alt: "Flyvision Song Contest" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Flyvision — музыкальное шоу",
    description: "Первый концерт Flyvision и новые выпуски проекта.",
    images: ["/images/hero-bg-beijing.jpg"],
  },
}, await getLocale());
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale,session,winter]=await Promise.all([getLocale(),getAdminSession(),winterSettings()]);
  const canPreview=!!(session&&await prisma.adminUser.findFirst({where:{id:session.id,role:"ADMIN"},select:{id:true}}).catch(()=>null));
  const visualContent=await getVisualContent(!canPreview);
  return (
    <html lang={locale} data-theme="dark" suppressHydrationWarning style={visualCssVariables(visualContent) as CSSProperties}>
      <body>
        <LocaleProvider locale={locale}>
        <VisualContentProvider content={visualContent} pages={visualPages} canPreview={canPreview}>
        <ScrollReveal />
        <Header winter={winter} />
        {children}
        <Footer winter={winter} />
        </VisualContentProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
