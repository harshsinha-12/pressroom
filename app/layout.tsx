import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"

const geistSans = Geist({
    variable: "--font-sans",
    subsets: ["latin"],
})

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
})

export const metadata: Metadata = {
    title: "Pressroom",
    description: "A festival print desk that decides whether a last-minute colour change is still allowed.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <head>
                <meta property="og:title" content="Pressroom" />
                <meta property="og:description" content="A festival print desk that decides whether a last-minute colour change is still allowed." />
                <meta property="og:image" content="/og.jpg" />
                <meta property="og:image:type" content="image/jpeg" />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta name="twitter:card" content="summary_large_image" />
            </head>
            <body className="min-h-full bg-background text-foreground">{children}</body>
        </html>
    )
}
