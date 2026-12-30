'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AIChatInterface } from '@/components/assistant/AIChatInterface';
import { SectionHeading } from '@/components/ui/AmbientPrimitives';

function AssistantContent() {
  const params = useSearchParams();
  const initialQuery = params.get('q') || undefined;
  return <AIChatInterface initialQuery={initialQuery} />;
}

export default function AssistantPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Conversational intelligence"
        title="Ask your home"
        subtitle="Answers are grounded in your actual event memory, devices, and Guardian reviews. Voice input uses your browser microphone only when you press the mic button."
      />
      <Suspense fallback={<div className="h-96 rounded-2xl bg-[var(--bg-secondary)] animate-pulse" />}>
        <AssistantContent />
      </Suspense>
    </div>
  );
}
