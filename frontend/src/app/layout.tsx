import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "../context/LanguageContext";
import { CartProvider } from "../context/CartContext";
import { WishlistProvider } from "../context/WishlistContext";
import { SmoothScroll } from "../components/SmoothScroll";
import { ScrollRevealInit } from "../components/ScrollRevealInit";
import { ScrollToTop } from "../components/ScrollToTop";
import { ScrollRestoration } from "../components/ScrollRestoration";
import { GlobalJsonLd } from "../components/JsonLd";
import { cormorant, lato, notoDeva } from "../components/founder-section/fonts";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#881337",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AstroVD • Sacred Vedic Astrology, Janam Kundli & Consecrated Spiritual Store",
    template: "%s | AstroVD • Dr. Pandit Vishal Dubey (Varanasi)",
  },
  description:
    "Experience authentic Shastric Vedic astrology consultations, Janam Kundli analysis, dosha remedies, and 100% lab-certified consecrated gemstones energized in the holy city of Varanasi by Dr. Pandit Vishal Dubey.",
  keywords: [
    "Vedic Astrology",
    "Janam Kundli",
    "Kundli Milan",
    "Varanasi Astrologer",
    "Vedic Vidvat Parishad",
    "Dr Pandit Vishal Dubey",
    "Certified Gemstones",
    "Original Rudraksha Mala",
    "Dosha Shanti Pooja",
    "Vastu Consultation",
    "Online Puja Booking Varanasi",
    "Maharshi Parashara Jyotish",
  ],
  authors: [{ name: "Dr. Pandit Vishal Dubey", url: `${SITE_URL}/about` }],
  creator: "Dr. Pandit Vishal Dubey",
  publisher: "AstroVD Vedic Sansthan",
  applicationName: "AstroVD",
  category: "Spiritual, Astrology & E-Commerce",
  alternates: {
    canonical: SITE_URL,
    languages: {
      "en-IN": `${SITE_URL}/?lang=en`,
      "hi-IN": `${SITE_URL}/?lang=hi`,
      "x-default": SITE_URL,
    },
  },
  openGraph: {
    title: "AstroVD • Sacred Vedic Astrology & Consecrated Spiritual Store (Varanasi)",
    description:
      "Authentic Vedic horoscope consultations, Janam Kundli analysis, and energized gemstones consecrated by Varanasi Acharyas under Dr. Pandit Vishal Dubey.",
    url: SITE_URL,
    siteName: "AstroVD",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/homepage_orig.png",
        width: 1200,
        height: 630,
        alt: "AstroVD - Dr. Pandit Vishal Dubey Vedic Astrology in Varanasi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AstroVD • Sacred Vedic Astrology & Consecrated Spiritual Store",
    description:
      "Authentic Vedic horoscope analysis and energized gemstones consecrated by Vedic Acharyas.",
    creator: "@AstroVD",
    images: ["/homepage_orig.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    // Geographic Location Optimization (GEO)
    "geo.region": "IN-UP",
    "geo.placename": "Varanasi, Uttar Pradesh, India",
    "geo.position": "25.3176;82.9739",
    ICBM: "25.3176, 82.9739",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "revisit-after": "1 days",
    rating: "safe for kids",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#FFF8EE]`}
      suppressHydrationWarning
    >
      <head>
        <GlobalJsonLd />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;500;600;700;800&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Inter:wght@400;500;600;700&family=Lato:wght@400;600;700&family=Lora:ital,wght@0,500;0,600;0,700;1,400;1,600&family=Manrope:wght@400;500;600;700;800&family=Noto+Serif+Devanagari:wght@400;600;700&family=Outfit:wght@600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${cormorant.variable} ${lato.variable} ${notoDeva.variable} min-h-screen min-h-[100dvh] flex flex-col bg-[#FFF8EE] overflow-x-clip selection:bg-amber-400`} suppressHydrationWarning>
        <SmoothScroll />
        <ScrollRevealInit />
        <LanguageProvider>
          <CartProvider>
            <WishlistProvider>
              {children}
              <Suspense fallback={null}>
                <ScrollRestoration />
                <ScrollToTop />
              </Suspense>
            </WishlistProvider>
          </CartProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
