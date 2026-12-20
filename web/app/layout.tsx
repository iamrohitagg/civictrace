import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'CivicTrace | Every issue deserves a resolution',
  description:
    'Document civic infrastructure issues, build a shared record and follow the evidence through resolution.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
