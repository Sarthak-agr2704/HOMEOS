'use client';

import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Send,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Database,
  Layers
} from 'lucide-react';
import { api } from '@/lib/api';
import { AssistantQueryResponseModel, GroundedEvidenceModel } from '@/lib/types';

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  responseMeta?: AssistantQueryResponseModel;
}

const DEFAULT_SUGGESTIONS = [
  'What happened while I was away?',
  'Is anything unusual happening?',
  'When was the last delivery?',
  'Has anything similar happened before?',
  'What is the status of our sensors?'
];

export function AIChatInterface() {
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: 'msg_welcome',
      role: 'assistant',
      content:
        'HOME//OS intelligence core is synchronized. I can reconstruct household timeline memory, evaluate Guardian incident evidence, or analyze predictive delivery routines. How can I assist you?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const msgCounterRef = useRef(1);
  const nextMsgId = (prefix: string) => `${prefix}_${msgCounterRef.current++}`;

  const handleSend = async (queryText: string) => {
    if (!queryText.trim() || loading) return;

    const userMsg: MessageItem = {
      id: nextMsgId('usr'),
      role: 'user',
      content: queryText
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.queryAssistant(queryText, conversationId);
      setConversationId(res.conversation_id);

      const assistantMsg: MessageItem = {
        id: nextMsgId('ast'),
        role: 'assistant',
        content: res.response,
        responseMeta: res
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to connect to service';
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('err'),
          role: 'assistant',
          content: `Intelligence engine communication fault: ${message}.`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[750px] rounded-2xl border border-[#1C2638] bg-[#0D111B]/90 shadow-2xl backdrop-blur-xl overflow-hidden">
      {/* Assistant Header */}
      <div className="flex items-center justify-between border-b border-[#1C2638] bg-[#080B12] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#54E7FF]/20 to-[#A78BFA]/20 border border-[#54E7FF]/30 text-[#54E7FF]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-wide text-[#F4F7FF]">Ask HOME//OS</h2>
              <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[9px] font-mono text-[#54E7FF]">
                GROUNDED REASONING
              </span>
            </div>
            <p className="text-[11px] text-[#929DB2]">
              Source of truth: Persistent Physical Event Memory & Hardware Telemetry
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#1C2638] bg-[#121927] px-3 py-1 text-[11px] font-mono text-[#929DB2]">
          <Database className="h-3.5 w-3.5 text-[#5EE6A8]" />
          <span>Active Grounded Provider</span>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          const meta = m.responseMeta;

          return (
            <div
              key={m.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-in fade-in duration-200`}
            >
              <div
                className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-gradient-to-r from-[#54E7FF]/20 to-[#A78BFA]/20 border border-[#54E7FF]/40 text-[#F4F7FF]'
                    : 'bg-[#121927] border border-[#1C2638] text-[#F4F7FF] shadow-lg'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>

                {/* Grounding Telemetry Meta (if assistant response) */}
                {meta && (
                  <div className="mt-4 pt-3 border-t border-[#1C2638] space-y-3">
                    {/* Tool Execution Chips */}
                    {meta.tools_executed.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono text-[#5E6A80] uppercase">Executed:</span>
                        {meta.tools_executed.map((tool) => (
                          <span
                            key={tool}
                            className="rounded bg-[#080B12] px-2 py-0.5 font-mono text-[9px] text-[#54E7FF] border border-[#1C2638]"
                          >
                            {tool}()
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Observed Facts */}
                    {meta.observed_facts.length > 0 && (
                      <div className="rounded-lg bg-[#080B12] p-2.5 border border-[#1C2638]">
                        <span className="text-[10px] font-mono uppercase text-[#54E7FF] flex items-center gap-1 mb-1">
                          <CheckCircle2 className="h-3 w-3 text-[#5EE6A8]" />
                          Observed Facts
                        </span>
                        <ul className="space-y-1 text-[11px] text-[#929DB2]">
                          {meta.observed_facts.map((fact, idx) => (
                            <li key={idx}>• {fact}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Grounded Evidence Citations */}
                    {meta.grounded_evidence.length > 0 && (
                      <div>
                        <span className="text-[10px] font-mono uppercase text-[#929DB2] block mb-1">
                          Evidence References ({meta.grounded_evidence.length})
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {meta.grounded_evidence.map((ev) => (
                            <div
                              key={ev.id}
                              className="rounded-lg border border-[#1C2638] bg-[#080B12] p-2 text-[10px]"
                            >
                              <div className="flex items-center justify-between text-[#54E7FF] font-semibold">
                                <span className="truncate">{ev.title}</span>
                                <span className="text-[#5E6A80] font-mono">{ev.timestamp}</span>
                              </div>
                              <p className="text-[#929DB2] truncate mt-0.5">{ev.snippet}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#54E7FF] animate-pulse">
            <Sparkles className="h-4 w-4" />
            <span>Retrieving physical event evidence & formulating grounded reasoning...</span>
          </div>
        )}
      </div>

      {/* Suggested Questions Chips */}
      <div className="border-t border-[#1C2638] bg-[#080B12]/80 px-6 py-2.5 overflow-x-auto">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#5E6A80] whitespace-nowrap">
            Suggested:
          </span>
          {DEFAULT_SUGGESTIONS.map((sug) => (
            <button
              key={sug}
              onClick={() => handleSend(sug)}
              className="rounded-full border border-[#1C2638] bg-[#0D111B] px-3 py-1 text-[11px] text-[#929DB2] hover:border-[#54E7FF]/40 hover:text-[#54E7FF] transition-all whitespace-nowrap"
            >
              {sug}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Input Bar */}
      <div className="border-t border-[#1C2638] bg-[#080B12] p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex items-center gap-3 rounded-xl border border-[#1C2638] bg-[#0D111B] px-4 py-2.5 focus-within:border-[#54E7FF]/50 transition-all"
        >
          <input
            type="text"
            placeholder="Ask your home anything (e.g. 'What happened while I was away?', 'When was the last delivery?')..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1 bg-transparent text-xs text-[#F4F7FF] placeholder-[#5E6A80] outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#54E7FF] text-[#080B12] disabled:opacity-40 hover:shadow-[0_0_12px_rgba(84,231,255,0.4)] transition-all"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
