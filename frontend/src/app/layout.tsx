'use client';

import React, { useState } from 'react';
import { Manrope, DM_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { Sidebar, MobileBottomNav } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { CommandPalette } from '@/components/shell/CommandPalette';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  return (
    <html lang="en" className={`${manrope.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        <title>HOME//OS — Your home, in harmony</title>
        <meta
          name="description"
          content="A warm, calm, and intelligent living environment that understands your home."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="antialiased selection:bg-[var(--accent-primary-soft)] selection:text-[var(--text-primary)]">
        <ThemeProvider>
          <div className="flex h-screen w-screen overflow-hidden ambient-canvas">
            <Sidebar />

            <div className="flex flex-1 flex-col overflow-hidden min-w-0">
              <TopBar onOpenCommandPalette={() => setCommandPaletteOpen(true)} />

              <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10">
                {children}
              </main>
            </div>
          </div>

          <MobileBottomNav />

          <CommandPalette
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
