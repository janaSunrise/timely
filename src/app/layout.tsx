import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const familjenGrotesk = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Timely",
  description: "Find a time that works for everyone, wherever they are.",
};

// The page background in each theme, for the browser's own bars.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eff2f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1416" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${familjenGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider>
          {children}
          {/* On phones it floats above the panel holding the main button. */}
          <Toaster position="bottom-center" mobileOffset={{ bottom: 200 }} />
        </ThemeProvider>
      </body>
    </html>
  );
}
