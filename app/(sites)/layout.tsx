import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";

// Root layout for the prospect demo pages (/demo/<slug>): no site chrome,
// no cookie banner, no analytics — the page must look like the business's own site.
const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DemoLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="it" className={inter.variable}>
            <body className="bg-white text-[#1d1d1f] antialiased">{children}</body>
        </html>
    );
}
