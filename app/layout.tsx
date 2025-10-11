import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from '@/components/Providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Jira Delivery Coach',
  description:
    'Agentic Jira delivery coach powered by OpenAI and Model Context Protocol'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-slate-950 text-slate-100">
      <body className={`${inter.variable} min-h-screen bg-slate-950 text-slate-200`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
