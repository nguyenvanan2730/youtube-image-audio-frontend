import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { MSWInit } from "@/mocks/init";
import { AuthProvider } from "@/contexts/AuthContext";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "YouTube Video Production System",
  description: "Streamline your video production workflow from script to export",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased`}>
        <MSWInit>
          <Providers>
            <AuthProvider>{children}</AuthProvider>
          </Providers>
        </MSWInit>
      </body>
    </html>
  );
}
