'use client';

import React, { useState } from 'react';
import { DailySummaryModel } from '@/lib/types';
import { Play, Pause, RotateCcw, Clock, Calendar, FastForward } from 'lucide-react';

interface DailyScrubberProps {
  summary: DailySummaryModel;
  onHourSelect?: (hour: number) => void;
}

export function DailyScrubber({ summary, onHourSelect }: DailyScrubberProps) {
  const [currentHour, setCurrentHour] = useState<number>(14);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const maxCount = Math.max(...summary.activity_by_hour.map((h) => h.count), 1);

  const handleHourChange = (hour: number) => {
    setCurrentHour(hour);
    if (onHourSelect) onHourSelect(hour);
  };

  const handlePlayToggle = () => {
    if (!isPlaying) {
      setIsPlaying(true);
      let h = currentHour;
      const interval = setInterval(() => {
        h = (h + 1) % 24;
        setCurrentHour(h);
        if (onHourSelect) onHourSelect(h);
      }, 700);

      // Stop after 24 hours
      setTimeout(() => {
        clearInterval(interval);
        setIsPlaying(false);
      }, 700 * 24);
    } else {
      setIsPlaying(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl">
      {/* Scrubber Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-[#1C2638] pb-4 mb-4 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-[#54E7FF]">
              Daily Event Replay Scrubber
            </span>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono text-[#54E7FF]">
              {summary.date}
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-0.5">{summary.briefing}</p>
        </div>

        {/* Playback Scrub Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePlayToggle}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              isPlaying
                ? 'border-[#FFCA72]/50 bg-[#FFCA72]/15 text-[#FFCA72]'
                : 'border-[#54E7FF]/40 bg-[#54E7FF]/15 text-[#54E7FF] hover:bg-[#54E7FF]/25'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause Playback' : 'Replay Day'}</span>
          </button>

          <button
            onClick={() => handleHourChange(0)}
            className="rounded-lg border border-[#1C2638] bg-[#121927] p-2 text-[#929DB2] hover:text-[#F4F7FF]"
            title="Reset to 00:00"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 24-Hour Histogram Graph */}
      <div className="space-y-3">
        <div className="flex items-end gap-1.5 h-28 pt-4 pb-2 border-b border-[#1C2638]">
          {summary.activity_by_hour.map((h) => {
            const heightPercent = Math.max((h.count / maxCount) * 100, 6);
            const isSelected = h.hour === currentHour;

            return (
              <div
                key={h.hour}
                onClick={() => handleHourChange(h.hour)}
                className="group relative flex-1 flex flex-col items-center justify-end h-full cursor-pointer"
                title={`${h.label}: ${h.count} events`}
              >
                {/* Bar */}
                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full rounded-t-sm transition-all duration-150 ${
                    isSelected
                      ? 'bg-[#54E7FF] shadow-[0_0_12px_rgba(84,231,255,0.7)]'
                      : h.count > 0
                      ? 'bg-[#1C2638] group-hover:bg-[#2C3C58]'
                      : 'bg-[#121927]/40'
                  }`}
                />

                {/* Tooltip on hover */}
                <div className="absolute -top-7 hidden group-hover:flex items-center rounded bg-[#192236] px-1.5 py-0.5 text-[9px] font-mono text-[#F4F7FF] whitespace-nowrap z-20">
                  {h.count} evts
                </div>
              </div>
            );
          })}
        </div>

        {/* Timeline Hour Scale */}
        <div className="flex justify-between text-[10px] font-mono text-[#5E6A80] px-1">
          <span>00:00</span>
          <span>04:00</span>
          <span>08:00</span>
          <span>12:00</span>
          <span>16:00</span>
          <span>20:00</span>
          <span>23:59</span>
        </div>

        {/* Current Scrubber Timestamp Display */}
        <div className="flex items-center justify-between rounded-xl border border-[#1C2638] bg-[#080B12] p-3 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#54E7FF]" />
            <span className="font-mono text-sm font-bold text-[#F4F7FF]">
              {currentHour.toString().padStart(2, '0')}:00 - {(currentHour + 1).toString().padStart(2, '0')}:00
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-[#929DB2]">
            <span>
              Activity Volume:{' '}
              <strong className="text-[#54E7FF]">
                {summary.activity_by_hour[currentHour]?.count || 0} Events
              </strong>
            </span>
            <span className="hidden sm:inline">
              Daily Total: <strong className="text-[#F4F7FF]">{summary.total_events}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
