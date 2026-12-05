import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { AppShell } from '@/components/app-shell';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'ApexDocs AI — Enterprise Knowledge Base & RAG Support Portal',
    template: '%s | ApexDocs AI',
  },
  description:
    'AI-powered technical documentation portal built with Next.js 15, Sanity Headless CMS, Supabase pgvector Hybrid Search, and Vercel AI SDK with < 0.70 anti-hallucination guardrails.',
  keywords: [
    'Next.js 15',
    'Sanity CMS',
    'Supabase pgvector',
    'RAG',
    'Vercel AI SDK',
    'TypeScript',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen font-sans antialiased`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
