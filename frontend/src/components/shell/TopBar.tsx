'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Bell,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Check,
  AlertTriangle,
  Info
} from 'lucide-react';
import { api } from '@/lib/api';
import { SimulatorStateModel, NotificationModel } from '@/lib/types';

interface TopBarProps {
  title?: string;
  onOpenCommandPalette: () => void;
}

export function TopBar({ title = 'Command Center', onOpenCommandPalette }: TopBarProps) {
  const [simState, setSimState] = useState<SimulatorStateModel | null>(null);
  const [notifications, setNotifications] = useState<NotificationModel[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => {
      Promise.all([api.getSimulatorState(), api.getNotifications()])
        .then(([sState, notifs]) => {
          if (active) {
            setSimState(sState);
            setNotifications(notifs);
            setUnreadCount(notifs.filter((n) => !n.read).length);
          }
        })
        .catch(() => {
          // Graceful fallback during startup
        });
    };
    load();
    const interval = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleSimAction = async (action: string) => {
    try {
      const updated = await api.controlSimulator(action);
      setSimState(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-[#1C2638] bg-[#080B12]/80 px-6 backdrop-blur-xl">
      {/* Title & Environment Badge */}
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold tracking-wide text-[#F4F7FF]">{title}</h1>
        <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-[#54E7FF]/20 bg-[#54E7FF]/10 px-2.5 py-0.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#54E7FF] animate-pulse"></span>
          <span className="text-[10px] font-mono font-medium tracking-wider text-[#54E7FF]">
            DEMO ENVIRONMENT
          </span>
        </div>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center gap-3">
        {/* Command Search Shortcut Button */}
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 rounded-lg border border-[#1C2638] bg-[#0D111B] px-3 py-1.5 text-xs text-[#929DB2] hover:border-[#2C3C58] hover:text-[#F4F7FF] transition-all"
        >
          <Search className="h-3.5 w-3.5 text-[#54E7FF]" />
          <span className="hidden md:inline">Command Palette</span>
          <kbd className="hidden md:inline rounded bg-[#192236] px-1.5 py-0.5 text-[10px] font-mono text-[#54E7FF]">
            Ctrl K
          </kbd>
        </button>

        {/* Simulator Quick Status / Controller */}
        {simState && (
          <div className="hidden lg:flex items-center gap-2 rounded-lg border border-[#1C2638] bg-[#0D111B] px-2.5 py-1">
            <span className="text-[11px] font-mono text-[#929DB2]">
              SIM: {simState.is_running ? (
                <span className="text-[#54E7FF] font-semibold">
                  Step {simState.current_step}/{simState.total_steps}
                </span>
              ) : (
                <span className="text-[#5E6A80]">IDLE</span>
              )}
            </span>

            {simState.is_running ? (
              simState.is_paused ? (
                <button
                  onClick={() => handleSimAction('resume')}
                  className="rounded p-1 text-[#5EE6A8] hover:bg-[#121927]"
                  title="Resume Scenario"
                >
                  <Play className="h-3 w-3" />
                </button>
              ) : (
                <button
                  onClick={() => handleSimAction('pause')}
                  className="rounded p-1 text-[#FFCA72] hover:bg-[#121927]"
                  title="Pause Scenario"
                >
                  <Pause className="h-3 w-3" />
                </button>
              )
            ) : (
              <Link
                href="/demo"
                className="flex items-center gap-1 rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-medium text-[#54E7FF] hover:bg-[#54E7FF]/25"
              >
                <Sparkles className="h-2.5 w-2.5" />
                Launch Demo
              </Link>
            )}

            <button
              onClick={() => handleSimAction('reset')}
              className="rounded p-1 text-[#929DB2] hover:text-[#F4F7FF]"
              title="Reset Simulator"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative rounded-lg border border-[#1C2638] bg-[#0D111B] p-2 text-[#929DB2] hover:border-[#2C3C58] hover:text-[#F4F7FF] transition-all"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF6178] text-[9px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#1C2638] bg-[#0D111B] p-3 shadow-2xl backdrop-blur-2xl z-50">
              <div className="flex items-center justify-between border-b border-[#1C2638] pb-2 mb-2">
                <span className="text-xs font-semibold text-[#F4F7FF]">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[10px] text-[#54E7FF] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#5E6A80]">No notifications recorded.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-lg border p-2 text-xs transition-all ${
                        n.read
                          ? 'border-[#1C2638]/50 bg-[#080B12]/40 text-[#929DB2]'
                          : 'border-[#54E7FF]/30 bg-[#121927] text-[#F4F7FF]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[11px] text-[#54E7FF]">{n.title}</span>
                        <span className="text-[9px] font-mono text-[#5E6A80]">
                          {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#929DB2] leading-snug">{n.message}</p>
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
