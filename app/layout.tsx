import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { SoundProvider } from "@/app/_components/sound"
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
    description: "A decision desk for one-run jobs. Change the order only if the first run can still stop.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <head>
                <meta property="og:title" content="Pressroom" />
                <meta property="og:description" content="A decision desk for one-run jobs. Change the order only if the first run can still stop." />
                <meta property="og:image" content="/og.jpg" />
                <meta property="og:image:type" content="image/jpeg" />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta name="twitter:card" content="summary_large_image" />
            </head>
            <body className="min-h-full bg-background text-foreground">
                <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow"
                >
                    Skip to content
                </a>
                <SoundProvider>{children}</SoundProvider>
            </body>
        </html>
    )
}
