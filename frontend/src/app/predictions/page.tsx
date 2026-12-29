'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BrainCircuit,
  Check,
  ThumbsUp,
  ThumbsDown,
  XCircle,
  Clock,
  Sparkles,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import { PredictionModel } from '@/lib/types';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';

export default function PredictionsPage() {
  const [predictions, setPredictions] = useState<PredictionModel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPredictions = useCallback(async () => {
    try {
      const data = await api.getPredictions();
      setPredictions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.getPredictions()
      .then((data) => {
        if (active) setPredictions(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFeedback = async (id: string, feedback: 'useful' | 'incorrect' | 'dismissed') => {
    try {
      const updated = await api.submitPredictionFeedback(id, feedback);
      setPredictions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-[#A78BFA]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Predictive Intelligence</h1>
            <span className="rounded bg-[#A78BFA]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#A78BFA]">
              QUALIFIED PATTERNS
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Statistical recurrence patterns derived strictly from verified event observations (min sample N=5). No fabricated predictions.
          </p>
        </div>

        <button
          onClick={fetchPredictions}
          className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-3.5 py-2 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Analysis</span>
        </button>
      </div>

      {/* Simulator Shortcut to Qualify Patterns via Scenario D */}
      <ScenarioBar onEventGenerated={fetchPredictions} />

      {/* Predictions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {predictions.map((p) => {
          const isColdStart = p.status === 'insufficient_data';

          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-6 shadow-2xl backdrop-blur-xl transition-all ${
                isColdStart
                  ? 'border-[#1C2638] bg-[#0D111B]/60 opacity-80'
                  : 'border-[#54E7FF]/30 bg-gradient-to-br from-[#0D111B] via-[#121927] to-[#0A0E18]'
              }`}
            >
              {/* Card Top */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#A78BFA]">
                  {p.prediction_type.replace('_', ' ')}
                </span>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-mono font-bold uppercase ${
                      isColdStart
                        ? 'bg-[#1C2638] text-[#929DB2]'
                        : 'bg-[#5EE6A8]/20 text-[#5EE6A8]'
                    }`}
                  >
                    {isColdStart ? 'Cold Start' : `${Math.round(p.confidence * 100)}% Confidence`}
                  </span>
                </div>
              </div>

              {/* Title & Description */}
              <h3 className="text-base font-bold text-[#F4F7FF] mb-2">{p.title}</h3>
              <p className="text-xs text-[#929DB2] leading-relaxed mb-4">{p.description}</p>

              {/* Window & Sample Size Badge */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-[#080B12] p-3 rounded-xl border border-[#1C2638] mb-4">
                <div>
                  <span className="text-[10px] text-[#5E6A80] block">TIME WINDOW</span>
                  <span className="text-[#54E7FF] font-semibold">{p.time_window || 'Calibrating'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#5E6A80] block">SAMPLE SIZE</span>
                  <span className="text-[#F4F7FF] font-semibold">N = {p.sample_size} Verified</span>
                </div>
              </div>

              {/* Evidence Text */}
              <p className="text-[11px] text-[#5E6A80] font-mono mb-4">
                Evidence: <span className="text-[#929DB2]">{p.evidence}</span>
              </p>

              {/* Feedback Actions */}
              <div className="flex items-center justify-between border-t border-[#1C2638] pt-4">
                <span className="text-[10px] text-[#5E6A80] font-mono">
                  {p.feedback ? `Feedback: ${p.feedback.toUpperCase()}` : 'Provide Prediction Feedback:'}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleFeedback(p.id, 'useful')}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-all ${
                      p.feedback === 'useful'
                        ? 'border-[#5EE6A8] bg-[#5EE6A8]/20 text-[#5EE6A8]'
                        : 'border-[#1C2638] bg-[#121927] text-[#929DB2] hover:text-[#5EE6A8]'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span>Useful</span>
                  </button>

                  <button
                    onClick={() => handleFeedback(p.id, 'incorrect')}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-all ${
                      p.feedback === 'incorrect'
                        ? 'border-[#FF6178] bg-[#FF6178]/20 text-[#FF6178]'
                        : 'border-[#1C2638] bg-[#121927] text-[#929DB2] hover:text-[#FF6178]'
                    }`}
                  >
                    <ThumbsDown className="h-3 w-3" />
                    <span>Incorrect</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
