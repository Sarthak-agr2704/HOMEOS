'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  ShieldCheck,
  BookOpen,
  Network,
  Sparkles,
  MessageCircle,
  SlidersHorizontal,
  Cpu,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Menu,
  X,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  mobilePrimary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/', icon: Home, mobilePrimary: true },
  { label: 'Guardian', href: '/guardian', icon: ShieldCheck, mobilePrimary: true },
  { label: 'Life Replay', href: '/replay', icon: BookOpen, mobilePrimary: true },
  { label: 'Home Map', href: '/graph', icon: Network },
  { label: 'Insights', href: '/predictions', icon: Sparkles },
  { label: 'Assistant', href: '/assistant', icon: MessageCircle, mobilePrimary: true },
  { label: 'Automations', href: '/automations', icon: SlidersHorizontal },
  { label: 'Devices', href: '/devices', icon: Cpu },
  { label: 'Demo Studio', href: '/demo', icon: PlayCircle },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Primary navigation"
      className={`hidden lg:flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition-[width] duration-200 shrink-0 ${
        collapsed ? 'w-[76px]' : 'w-[252px]'
      }`}
    >
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-[72px] border-b border-[var(--border-subtle)]">
        <Link
          href="/"
          className={`flex items-center gap-3 min-w-0 ${collapsed ? 'justify-center w-full' : ''}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white font-heading font-semibold text-sm shadow-sm">
            H
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-heading text-sm font-semibold text-[var(--text-primary)] tracking-tight truncate">
                HOME//OS
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                Ambient Living
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="p-3 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4" />
              <span>Collapse menu</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryItems = NAV_ITEMS.filter((i) => i.mobilePrimary);
  const secondaryItems = NAV_ITEMS.filter((i) => !i.mobilePrimary);

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 backdrop-blur-md px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {primaryItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                  isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[64px]">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open more navigation"
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <Menu className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Secondary menu drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative rounded-t-3xl border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 pb-8 shadow-[var(--shadow-elevated)]">
            <div className="flex items-center justify-between mb-4">
              <span className="font-heading text-base font-semibold text-[var(--text-primary)]">
                Explore HOME//OS
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
