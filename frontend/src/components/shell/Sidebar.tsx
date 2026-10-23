'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  ShieldAlert,
  History,
  Network,
  BrainCircuit,
  Sparkles,
  Sliders,
  Cpu,
  Settings,
  PlayCircle,
  Activity,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { name: 'Home Overview', href: '/', icon: Home },
  { name: 'Live Intelligence', href: '/events', icon: Activity },
  { name: 'Guardian Safety', href: '/guardian', icon: ShieldAlert },
  { name: 'Life Replay', href: '/replay', icon: History },
  { name: 'Home Graph', href: '/graph', icon: Network },
  { name: 'Predictions', href: '/predictions', icon: BrainCircuit },
  { name: 'Ask HOME//OS', href: '/assistant', icon: Sparkles },
  { name: 'Automations', href: '/automations', icon: Sliders },
  { name: 'Devices', href: '/devices', icon: Cpu },
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'Hackathon Tour', href: '/demo', icon: PlayCircle, badge: 'DEMO' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`relative flex flex-col border-r border-[#1C2638] bg-[#0A0E18]/90 backdrop-blur-xl transition-all duration-300 z-30 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-18 items-center justify-between border-b border-[#1C2638] px-4">
        {!collapsed ? (
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#54E7FF] to-[#A78BFA] p-0.5 shadow-[0_0_15px_rgba(84,231,255,0.3)]">
              <div className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#080B12]">
                <span className="font-mono text-sm font-black tracking-tighter text-[#54E7FF]">H//</span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-sm font-bold tracking-wider text-[#F4F7FF]">HOME//OS</span>
                <span className="rounded bg-[#54E7FF]/15 px-1 py-0.2 text-[9px] font-semibold text-[#54E7FF]">v1.0</span>
              </div>
              <p className="text-[10px] text-[#929DB2] tracking-tight">Physical World AI</p>
            </div>
          </Link>
        ) : (
          <Link href="/" className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#54E7FF]/15 text-[#54E7FF]">
            <span className="font-mono text-sm font-black">H//</span>
          </Link>
        )}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded p-1 text-[#929DB2] hover:bg-[#121927] hover:text-[#F4F7FF] transition-colors"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#54E7FF]/15 to-transparent text-[#54E7FF] border-l-2 border-[#54E7FF] shadow-[inset_0_1px_0_rgba(84,231,255,0.1)]'
                  : 'text-[#929DB2] hover:bg-[#121927] hover:text-[#F4F7FF]'
              } ${collapsed ? 'justify-center px-2' : 'justify-between'}`}
              title={collapsed ? item.name : undefined}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive ? 'text-[#54E7FF]' : 'text-[#929DB2] group-hover:text-[#F4F7FF]'
                  }`}
                />
                {!collapsed && <span>{item.name}</span>}
              </div>

              {!collapsed && item.badge && (
                <span className="rounded bg-[#A78BFA]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#A78BFA]">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Household Profile & Connection Footer */}
      <div className="border-t border-[#1C2638] p-3">
        {!collapsed ? (
          <div className="rounded-lg bg-[#121927]/60 p-2.5 border border-[#1C2638]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#929DB2]">Active Core</span>
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#5EE6A8] animate-pulse"></span>
                <span className="text-[10px] font-medium text-[#5EE6A8]">ONLINE</span>
              </div>
            </div>
            <p className="truncate text-xs font-semibold text-[#F4F7FF]">Haven Obsidian</p>
            <p className="text-[10px] text-[#5E6A80]">Arm Stay • High Integrity</p>
          </div>
        ) : (
          <div className="flex justify-center" title="Haven Obsidian Residence (Online)">
            <span className="h-2 w-2 rounded-full bg-[#5EE6A8] animate-pulse"></span>
          </div>
        )}
      </div>
    </aside>
  );
}
