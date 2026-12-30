'use client';

import React, { useState, useRef } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Wrench,
  FileText,
  Info,
} from 'lucide-react';
import { api } from '@/lib/api';
import { AssistantQueryResponseModel } from '@/lib/types';
import { AmbientCard, StatusPill } from '@/components/ui/AmbientPrimitives';

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  responseMeta?: AssistantQueryResponseModel;
}

interface SpeechRecognitionResultLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const DEFAULT_SUGGESTIONS = [
  'What happened while I was away?',
  'When was the last delivery?',
  'Is anything unusual happening?',
  'Has anything similar happened before?',
  'Check the status of our sensors',
];

export function AIChatInterface({ initialQuery }: { initialQuery?: string }) {
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: 'msg_welcome',
      role: 'assistant',
      content:
        'Hello. I can help you look back through household moments, explain Guardian alerts, check device health, or review learned routines. Ask whenever you are ready.',
    },
  ]);
  const [input, setInput] = useState(initialQuery || '');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});
  const [voiceMuted, setVoiceMuted] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speechSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  });

  const msgCounterRef = useRef(1);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const nextMsgId = (prefix: string) => `${prefix}_${msgCounterRef.current++}`;

  const speakText = (text: string) => {
    if (voiceMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore synthesis errors
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const toggleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    setVoiceNotice(null);

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setVoiceNotice('Voice input is not supported in this browser. You can type your question below.');
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = (ev) => {
        setVoiceNotice(`Microphone input stopped: ${ev.error}. Please check microphone permission.`);
        setIsRecording(false);
      };
      recognition.onend = () => {
        setIsRecording(false);
      };
      recognitionRef.current = recognition;
      setIsRecording(true);
      recognition.start();
    } catch {
      setVoiceNotice('Could not start microphone recognition.');
      setIsRecording(false);
    }
  };

  const handleSend = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const userMsg: MessageItem = {
      id: nextMsgId('usr'),
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setVoiceNotice(null);

    try {
      const res = await api.queryAssistant(trimmed, conversationId);
      setConversationId(res.conversation_id);
      const assistantMsg: MessageItem = {
        id: nextMsgId('ast'),
        role: 'assistant',
        content: res.response,
        responseMeta: res,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      speakText(res.response);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to reach assistant service';
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('err'),
          role: 'assistant',
          content: `I could not complete that request right now: ${message}.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const latestMeta = [...messages].reverse().find((m) => m.responseMeta)?.responseMeta;

  return (
    <AmbientCard className="flex flex-col h-[calc(100vh-230px)] min-h-[540px] max-h-[780px] overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-sm font-semibold text-[var(--text-primary)]">
              HOME//OS Companion
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              {latestMeta
                ? `${latestMeta.ai_provider}`
                : 'Grounded household assistant'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusPill
            label={latestMeta?.is_live_ai ? 'Live AI' : 'Deterministic fallback'}
            tone={latestMeta?.is_live_ai ? 'healthy' : 'neutral'}
            showIcon={false}
            className="py-0.5 text-[11px]"
          />
          <button
            type="button"
            onClick={() => {
              const next = !voiceMuted;
              setVoiceMuted(next);
              if (next) stopSpeaking();
            }}
            aria-label={voiceMuted ? 'Enable spoken responses' : 'Mute spoken responses'}
            title={voiceMuted ? 'Enable spoken responses' : 'Mute spoken responses'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {voiceMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const meta = msg.responseMeta;
          const isExpanded = Boolean(expandedEvidence[msg.id]);

          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-3 ${
                  isUser
                    ? 'bg-[var(--accent-primary)] text-white rounded-br-sm'
                    : 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>

                {!isUser && meta && (meta.tools_executed.length > 0 || meta.grounded_evidence.length > 0) && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedEvidence((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                      }
                      className="flex items-center justify-between w-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        {meta.grounded_evidence.length} source record
                        {meta.grounded_evidence.length === 1 ? '' : 's'}
                        {meta.tools_executed.length > 0 && ` · ${meta.tools_executed.length} tool(s)`}
                      </span>
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>

                    {isExpanded && (
                      <div className="space-y-2 pt-1">
                        {meta.tools_executed.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                            <Wrench className="h-3 w-3" />
                            <span>Executed:</span>
                            {meta.tools_executed.map((t, idx) => (
                              <span
                                key={`${t}-${idx}`}
                                className="rounded-md bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[var(--text-secondary)]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        {meta.grounded_evidence.map((ev) => (
                          <div
                            key={`${ev.type}-${ev.id}`}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-xs space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[var(--text-primary)] truncate">
                                {ev.title}
                              </span>
                              {ev.timestamp && (
                                <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                                  {ev.timestamp}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)]">{ev.snippet}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!isUser && meta?.suggested_followups && meta.suggested_followups.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {meta.suggested_followups.slice(0, 3).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleSend(s)}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--text-muted)]">
              Checking household records...
            </div>
          </div>
        )}
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="px-5 pb-3 flex flex-wrap gap-2">
          {DEFAULT_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSend(s)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Voice status notice */}
      {voiceNotice && (
        <div className="mx-5 mb-2 flex items-center gap-2 rounded-xl border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] px-3 py-2 text-xs text-[var(--status-caution)]">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>{voiceNotice}</span>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          aria-label={isRecording ? 'Stop voice recording' : 'Start voice input'}
          title={
            speechSupported
              ? isRecording
                ? 'Stop recording'
                : 'Speak your question'
              : 'Voice input unavailable in this browser'
          }
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            isRecording
              ? 'border-[var(--status-critical)] bg-[var(--status-critical-bg)] text-[var(--status-critical)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isRecording ? 'Listening...' : 'Ask about your home, deliveries, or alerts...'}
          className="flex-1 min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-4 text-sm font-medium text-white disabled:opacity-50 transition-colors shrink-0"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </AmbientCard>
  );
}
