'use client';

import React, { useState } from 'react';
import './globals.css';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { CommandPalette } from '@/components/shell/CommandPalette';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  return (
    <html lang="en" className="dark">
      <head>
        <title>HOME//OS — The AI Operating System for the Physical World</title>
        <meta
          name="description"
          content="Transforming physical-world events into contextual understanding, persistent memory, and predictive intelligence."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="bg-[#080B12] text-[#F4F7FF] antialiased selection:bg-[#54E7FF]/30 selection:text-white">
        <div className="flex h-screen w-screen overflow-hidden obsidian-grid">
          {/* Main Sidebar */}
          <Sidebar />

          {/* Main Content Area */}
          <div className="flex flex-1 flex-col overflow-hidden">
            <TopBar onOpenCommandPalette={() => setCommandPaletteOpen(true)} />

            <main className="flex-1 overflow-y-auto p-6 md:p-8">
              {children}
            </main>
          </div>
        </div>

        {/* Global Accessible Command Palette */}
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
      </body>
    </html>
  );
}
