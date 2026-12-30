'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  CheckCheck,
  Wifi,
  WifiOff,
  Play,
  Pause,
} from 'lucide-react';
import { api } from '@/lib/api';
import { NotificationModel, SimulatorStateModel } from '@/lib/types';
import { useTheme } from '@/components/ui/ThemeProvider';

interface TopBarProps {
  title?: string;
  onOpenCommandPalette: () => void;
}

export function TopBar({ onOpenCommandPalette }: TopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const [simState, setSimState] = useState<SimulatorStateModel | null>(null);
  const [notifications, setNotifications] = useState<NotificationModel[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const load = () => {
      Promise.all([api.getSimulatorState(), api.getNotifications()])
        .then(([sState, notifs]) => {
          if (!active) return;
          setSimState(sState);
          setNotifications(notifs);
          setUnreadCount(notifs.filter((n) => !n.read).length);
          setConnected(true);
        })
        .catch(() => {
          if (active) setConnected(false);
        });
    };
    load();
    const interval = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleSimToggle = async () => {
    if (!simState) return;
    try {
      const action = simState.is_running ? 'pause' : 'resume';
      const updated = await api.controlSimulator(action);
      setSimState(updated);
    } catch {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      {/* Left: mobile brand / search button */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white font-heading font-semibold text-xs">
          H
        </span>
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs sm:text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors w-auto sm:w-64 md:w-80 text-left shadow-[var(--shadow-soft)]"
          aria-label="Search or ask your home"
        >
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <span className="truncate hidden sm:inline">Search home, events, or ask...</span>
          <span className="sm:hidden">Search</span>
        </button>
      </div>

      {/* Right: connectivity, simulator pill, theme toggle, notifications */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Live / Demo connectivity indicator */}
        <div
          className={`hidden md:flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
            connected
              ? 'border-[var(--status-healthy-border)] bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]'
              : 'border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] text-[var(--status-caution)]'
          }`}
          title={connected ? 'Backend connected' : 'Waiting for backend'}
        >
          {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          <span>{connected ? 'Connected' : 'Reconnecting'}</span>
        </div>

        {/* Simulator running indicator */}
        {simState && simState.is_running && (
          <button
            type="button"
            onClick={handleSimToggle}
            className="hidden sm:flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)]"
          >
            {simState.is_paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{simState.is_paused ? 'Demo paused' : 'Demo active'}</span>
          </button>
        )}

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Switch to Evening theme' : 'Switch to Light theme'}
          title={theme === 'light' ? 'Evening theme' : 'Light theme'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifs((v) => !v)}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-semibold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-elevated)] z-50">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <h3 className="font-heading text-sm font-semibold text-[var(--text-primary)]">
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] mt-1">
                {notifications.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                    All quiet — no notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <div
                      key={n.id}
                      className={`py-3 px-2 rounded-lg transition-colors ${
                        n.read ? 'opacity-75' : 'bg-[var(--accent-primary-soft)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                          {new Date(n.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
