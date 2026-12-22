import type { Metadata } from "next";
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
