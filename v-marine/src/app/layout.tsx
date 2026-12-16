import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";

const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const body = Manrope({ variable: "--font-body", subsets: ["latin"] });

const title = "V-Marine | Luxury Yachts & Floating Properties, built in Bahrain";
const description =
  "V-Marine designs and builds AQUATOR and RISE yachts, the NERO 75 catamaran and turnkey Floating Properties at its 12,000 m² shipyard in the Kingdom of Bahrain.";

export const metadata: Metadata = {
  metadataBase: new URL("https://v-marine.com"),
  title,
  description,
  alternates: { canonical: "/", languages: { ar: "/ar" } },
  openGraph: { title, description, url: "https://v-marine.com", siteName: "V-Marine", images: [{ url: "/media/home-hero-poster.webp", width: 1280, height: 720 }], type: "website" },
  twitter: { card: "summary_large_image", title, description, images: ["/media/home-hero-poster.webp"] },
  icons: { icon: "/media/v-mark.png" },
};

export const viewport: Viewport = { themeColor: "#0b1214", colorScheme: "dark" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "V-Marine",
  url: "https://v-marine.com",
  logo: "https://v-marine.com/media/v-mark.png",
  telephone: "+973 3702 9000",
  email: "info@v-marine.com",
  address: { "@type": "PostalAddress", streetAddress: "Plot A37, Building 1978, Road 1527, Bahrain Investment Wharf", addressLocality: "Al Hidd", postalCode: "115", addressCountry: "BH" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${body.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] btn btn-light">Skip to content</a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
