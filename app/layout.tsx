import './globals.css';
import type { Metadata } from 'next';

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
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  );
}
