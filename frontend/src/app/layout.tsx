import type { Metadata } from "next"
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google"

import { Providers } from "@/components/providers"

import "./globals.css"

const fontSans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const fontHeading = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
})

const fontMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    default: "Orbitin — PESCE Student Mentorship & Collaboration Platform",
    template: "%s | Orbitin",
  },
  description:
    "Connect. Collaborate. Grow. Intracollege mentorship, hackathon team formation, community Q&A, and learning resources for PES College of Engineering, Mandya.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontHeading.variable} ${fontMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
