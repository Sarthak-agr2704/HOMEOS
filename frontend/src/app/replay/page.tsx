'use client';

import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Filter,
  Calendar,
  X,
  Package,
  DoorClosed,
  Activity,
  ShieldAlert,
  ChevronRight,
  Clock,
  Layers
} from 'lucide-react';
import { api } from '@/lib/api';
import { EventModel, EventDetailModel, DailySummaryModel } from '@/lib/types';
import { DailyScrubber } from '@/components/replay/DailyScrubber';

export default function LifeReplayPage() {
  const [events, setEvents] = useState<EventModel[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummaryModel | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventDetail, setEventDetail] = useState<EventDetailModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');

  const loadData = async (queryText?: string) => {
    setLoading(true);
    try {
      const [sumData, evts] = await Promise.all([
        api.getDailySummary(),
        queryText ? api.searchEvents({ query: queryText }) : api.getTimeline()
      ]);
      setDailySummary(sumData);
      setEvents(evts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getDailySummary(), api.getTimeline()])
      .then(([sumData, evts]) => {
        if (active) {
          setDailySummary(sumData);
          setEvents(evts);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData(searchQuery);
  };

  const handleSelectEvent = async (id: string) => {
    setSelectedEventId(id);
    try {
      const detail = await api.getEventDetail(id);
      setEventDetail(detail);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredEvents = events.filter((e) => {
    if (selectedSeverity === 'all') return true;
    return e.severity === selectedSeverity;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#54E7FF]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Life Replay</h1>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
              PERSISTENT HOUSEHOLD MEMORY
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Reconstruct temporal sequences, search past physical activities, and scrub through verified daily history.
          </p>
        </div>
      </div>

      {/* Daily Timeline Scrubber */}
      {dailySummary && (
        <DailyScrubber summary={dailySummary} />
      )}

      {/* Natural Language Memory Search Bar */}
      <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#54E7FF]" />
            <input
              type="text"
              placeholder="Search memory in natural language (e.g. 'between 7 PM and 9 PM yesterday', 'package-related events', 'front door opened')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[#1C2638] bg-[#080B12] pl-11 pr-4 py-3 text-xs text-[#F4F7FF] placeholder-[#5E6A80] outline-none focus:border-[#54E7FF]/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  loadData();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5E6A80] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[#54E7FF] px-5 py-3 text-xs font-bold text-[#080B12] hover:opacity-90 shadow-[0_0_15px_rgba(84,231,255,0.3)] transition-all"
          >
            Search Memory
          </button>
        </form>

        {/* Severity Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-[#1C2638]/60 text-xs">
          <span className="text-[10px] font-mono uppercase text-[#5E6A80] mr-2">Filter Severity:</span>
          {['all', 'info', 'medium', 'high', 'critical'].map((s) => (
            <button
              key={s}
              onClick={() => setSelectedSeverity(s)}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-mono uppercase transition-all ${
                selectedSeverity === s
                  ? 'bg-[#54E7FF] text-[#080B12] font-bold'
                  : 'bg-[#121927] text-[#929DB2] hover:bg-[#192236] hover:text-[#F4F7FF]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Layout: Timeline List & Event Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Vertical Timeline Feed */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[#929DB2]">
            Chronological Physical Events ({filteredEvents.length})
          </h3>

          <div className="relative pl-6 space-y-4 border-l-2 border-[#1C2638]">
            {filteredEvents.length === 0 ? (
              <p className="text-xs text-[#5E6A80] italic py-8">No matching physical events found.</p>
            ) : (
              filteredEvents.map((e) => {
                const isSelected = selectedEventId === e.id;
                return (
                  <div
                    key={e.id}
                    onClick={() => handleSelectEvent(e.id)}
                    className={`relative rounded-xl border p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#54E7FF] bg-[#121927] shadow-[0_0_15px_rgba(84,231,255,0.15)]'
                        : 'border-[#1C2638] bg-[#0D111B]/80 hover:border-[#2C3C58] hover:bg-[#121927]'
                    }`}
                  >
                    {/* Node Dot on Timeline */}
                    <span
                      className={`absolute -left-[31px] top-5 h-3.5 w-3.5 rounded-full border-2 border-[#080B12] ${
                        e.severity === 'critical' || e.severity === 'high'
                          ? 'bg-[#FF6178]'
                          : 'bg-[#54E7FF]'
                      }`}
                    />

                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-[#F4F7FF] capitalize">
                        {e.event_type.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] font-mono text-[#54E7FF]">
                        {new Date(e.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#929DB2]">
                      <span>{e.location_name || 'Home'} • {e.device_name || 'Sensor'}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#5E6A80]" />
                    </div>

                    {e.sequence_id && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded bg-[#54E7FF]/10 px-2 py-0.5 text-[9px] font-mono text-[#54E7FF]">
                        <Layers className="h-2.5 w-2.5" />
                        Sequence Linked
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Event Detail Side Drawer */}
        <div className="lg:col-span-5 sticky top-20 rounded-2xl border border-[#1C2638] bg-[#0D111B] p-5 shadow-2xl backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between border-b border-[#1C2638] pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#929DB2]">
                Event Record Detail
              </span>
              <h3 className="text-sm font-bold text-[#F4F7FF]">
                {eventDetail ? eventDetail.event_type.replace('_', ' ').toUpperCase() : 'Select Event'}
              </h3>
            </div>
            {eventDetail && (
              <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono text-[#54E7FF]">
                {eventDetail.severity.toUpperCase()}
              </span>
            )}
          </div>

          {eventDetail ? (
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-mono text-[#5E6A80] block mb-0.5">EVENT ID</span>
                <p className="font-mono text-[11px] text-[#54E7FF] bg-[#080B12] p-1.5 rounded border border-[#1C2638]">
                  {eventDetail.id}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-[#121927] p-2 rounded-lg border border-[#1C2638]">
                  <span className="text-[#5E6A80] block text-[10px] font-mono">LOCATION</span>
                  <span className="text-[#F4F7FF] font-medium">{eventDetail.location_name || 'Home'}</span>
                </div>
                <div className="bg-[#121927] p-2 rounded-lg border border-[#1C2638]">
                  <span className="text-[#5E6A80] block text-[10px] font-mono">TIMESTAMP</span>
                  <span className="text-[#F4F7FF] font-medium">
                    {new Date(eventDetail.occurred_at).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              {/* AI Grounded Explanation */}
              <div className="rounded-xl border border-[#54E7FF]/20 bg-[#54E7FF]/5 p-3">
                <span className="text-[10px] font-mono uppercase text-[#54E7FF] font-bold block mb-1">
                  Contextual Engine Evaluation
                </span>
                <p className="text-[11px] text-[#F4F7FF] leading-relaxed">
                  {eventDetail.ai_explanation}
                </p>
              </div>

              {/* Related Events in Same Sequence */}
              {eventDetail.related_events.length > 0 && (
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#929DB2] block mb-1.5">
                    Correlated Sequence Members ({eventDetail.related_events.length})
                  </span>
                  <div className="space-y-1.5">
                    {eventDetail.related_events.map((rel) => (
                      <div
                        key={rel.id}
                        onClick={() => handleSelectEvent(rel.id)}
                        className="flex items-center justify-between rounded bg-[#080B12] p-2 hover:border-[#54E7FF]/30 border border-[#1C2638] cursor-pointer"
                      >
                        <span className="text-[#F4F7FF] capitalize">{rel.event_type.replace('_', ' ')}</span>
                        <span className="text-[9px] font-mono text-[#5E6A80]">
                          {new Date(rel.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[#5E6A80]">
              Click any event node in the timeline to inspect its raw telemetry payload, sequence correlation, and AI explanation.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
