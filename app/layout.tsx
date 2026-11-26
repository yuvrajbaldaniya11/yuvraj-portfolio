import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { rootMetadata } from "@/lib/seo";
import { themeScript } from "@/lib/theme";
import { ThemeSync } from "@/components/theme/ThemeSync";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { CustomCursor } from "@/components/layout/CustomCursor";
import { BackToTop } from "@/components/layout/BackToTop";
import { SkipLink } from "@/components/layout/SkipLink";
import { SiteJsonLd } from "@/components/seo/JsonLd";
import "./globals.css";

// Archivo variable with the width axis (font-stretch 100–125% is used for display text).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#131311" },
    { media: "(prefers-color-scheme: light)", color: "#fbfbf9" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-color-mode="dark"
      data-accent="green"
      className={`${archivo.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen overflow-x-clip">
        <ThemeSync />
        <SkipLink />
        <MotionProvider>
          <ScrollProgress />
          {children}
          <BackToTop />
        </MotionProvider>
        <CustomCursor />
        <SiteJsonLd />
      </body>
    </html>
  );
}
