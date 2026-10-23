'use client';

import React from 'react';
import { Sparkles, Database, ShieldAlert, Cpu } from 'lucide-react';
import { AIChatInterface } from '@/components/assistant/AIChatInterface';

export default function AssistantPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-[#1C2638] pb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#54E7FF]" />
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Ask HOME//OS</h1>
          <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
            NATURAL LANGUAGE OPERATING SYSTEM
          </span>
        </div>
        <p className="text-xs text-[#929DB2] mt-1">
          Grounded conversational intelligence with typed tool execution across persistent memory, Guardian incidents, and predictions.
        </p>
      </div>

      {/* Main Chat Interface */}
      <AIChatInterface />
    </div>
  );
}
