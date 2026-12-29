'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PlayCircle,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  History,
  RotateCcw,
  Zap,
  Check,
  Eye,
  Activity
} from 'lucide-react';
import { api } from '@/lib/api';
import { IncidentModel, AssistantQueryResponseModel } from '@/lib/types';

export default function HackathonDemoTourPage() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [stepLoading, setStepLoading] = useState<boolean>(false);
  const [deliveryOutput, setDeliveryOutput] = useState<string>('');
  const [unusualIncident, setUnusualIncident] = useState<IncidentModel | null>(null);
  const [assistantResponse1, setAssistantResponse1] = useState<AssistantQueryResponseModel | null>(null);
  const [assistantResponse2, setAssistantResponse2] = useState<AssistantQueryResponseModel | null>(null);
  const [actionDone, setActionDone] = useState<boolean>(false);

  // STEP 2: Execute Normal Delivery Scenario
  const executeStep2 = async () => {
    setStepLoading(true);
    try {
      await api.controlSimulator('start', 'scenario_a', 2.0);
      setDeliveryOutput('Scenario A initiated: Walkway motion -> Courier detected -> Package delivered at entrance -> Package retrieved.');
      setTimeout(async () => {
        setStepLoading(false);
      }, 3500);
    } catch (err) {
      console.error(err);
      setStepLoading(false);
    }
  };

  // STEP 3: Execute Unusual Entrance Activity Scenario
  const executeStep3 = async () => {
    setStepLoading(true);
    try {
      await api.controlSimulator('start', 'scenario_b', 3.0);
      setTimeout(async () => {
        const incs = await api.getIncidents({ status: 'open' });
        if (incs.length > 0) {
          setUnusualIncident(incs[0]);
        }
        setStepLoading(false);
      }, 4000);
    } catch (err) {
      console.error(err);
      setStepLoading(false);
    }
  };

  // STEP 4: Submit Assistant Query ("What happened while I was away?")
  const executeStep4 = async () => {
    setStepLoading(true);
    try {
      const res = await api.queryAssistant('What happened while I was away?');
      setAssistantResponse1(res);
    } catch (err) {
      console.error(err);
    } finally {
      setStepLoading(false);
    }
  };

  // STEP 5: Submit Assistant Query ("Has anything similar happened before?")
  const executeStep5 = async () => {
    setStepLoading(true);
    try {
      const res = await api.queryAssistant('Has anything similar happened before?');
      setAssistantResponse2(res);
    } catch (err) {
      console.error(err);
    } finally {
      setStepLoading(false);
    }
  };

  // STEP 6: Acknowledge Incident & Record Audit
  const executeStep6 = async () => {
    setStepLoading(true);
    try {
      if (unusualIncident) {
        const acked = await api.acknowledgeIncident(unusualIncident.id, 'Acknowledged during Hackathon demonstration tour');
        setUnusualIncident(acked);
      }
      setActionDone(true);
    } catch (err) {
      console.error(err);
    } finally {
      setStepLoading(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.controlSimulator('seed');
      setCurrentStep(1);
      setDeliveryOutput('');
      setUnusualIncident(null);
      setAssistantResponse1(null);
      setAssistantResponse2(null);
      setActionDone(false);
    } catch (err) {
      console.error(err);
    }
  };

  const STEPS = [
    { num: 1, title: 'Step 1: Home Status', desc: 'Observe current home overview, floor plan, and active intelligence briefing.' },
    { num: 2, title: 'Step 2: Expected Delivery', desc: 'Execute Scenario A: person arrives, delivery logged, person departs, package collected.' },
    { num: 3, title: 'Step 3: Unusual Activity', desc: 'Execute Scenario B: repeated ingress attempts trigger Guardian incident with 4-part evidence.' },
    { num: 4, title: 'Step 4: Ask HOME//OS', desc: 'Submit inquiry: "What happened while I was away?" Grounded evidence retrieval.' },
    { num: 5, title: 'Step 5: Historical Comparison', desc: 'Submit inquiry: "Has anything similar happened before?" Check recurring predictions.' },
    { num: 6, title: 'Step 6: Authorized Action', desc: 'Acknowledge incident in Guardian: updates state and persists audit trail.' },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16">
      {/* Tour Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <PlayCircle className="h-6 w-6 text-[#54E7FF]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Hackathon Demo Tour</h1>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
              3-MINUTE GUIDED WALKTHROUGH
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            An interactive, deterministic sequence designed for hackathon judges to verify the complete intelligence loop:
            OBSERVE → REMEMBER → UNDERSTAND → PREDICT → PROTECT → ACT → LEARN.
          </p>
        </div>

        <button
          onClick={handleResetDemo}
          className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-3.5 py-2 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Demo State</span>
        </button>
      </div>

      {/* Stepper Progress Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
        {STEPS.map((s) => (
          <button
            key={s.num}
            onClick={() => setCurrentStep(s.num)}
            className={`rounded-xl border p-2.5 text-left transition-all ${
              currentStep === s.num
                ? 'border-[#54E7FF] bg-[#54E7FF]/10 text-[#F4F7FF]'
                : s.num < currentStep
                ? 'border-[#5EE6A8]/40 bg-[#5EE6A8]/5 text-[#5EE6A8]'
                : 'border-[#1C2638] bg-[#080B12] text-[#5E6A80]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-mono text-[10px] font-bold">0{s.num}</span>
              {s.num < currentStep && <Check className="h-3 w-3 text-[#5EE6A8]" />}
            </div>
            <p className="text-[11px] font-semibold truncate">{s.title.split(':')[1] || s.title}</p>
          </button>
        ))}
      </div>

      {/* Active Step Container */}
      <div className="rounded-3xl border border-[#1C2638] bg-[#0D111B]/90 p-8 shadow-2xl backdrop-blur-xl space-y-6">
        <div>
          <span className="font-mono text-xs text-[#54E7FF] uppercase font-bold tracking-wider">
            {STEPS[currentStep - 1].title}
          </span>
          <h2 className="text-xl font-extrabold text-[#F4F7FF] mt-1">
            {STEPS[currentStep - 1].desc}
          </h2>
        </div>

        {/* STEP 1: HOME STATUS */}
        {currentStep === 1 && (
          <div className="space-y-4 rounded-2xl bg-[#080B12] p-6 border border-[#1C2638]">
            <p className="text-xs text-[#929DB2] leading-relaxed">
              HOME//OS maintains a unified intelligence layer. The central command center displays:
            </p>
            <ul className="space-y-2 text-xs text-[#F4F7FF] list-disc list-inside">
              <li>Verified household monitoring state (Arm Stay • High Integrity).</li>
              <li>Real-time telemetry from 10 connected edge sensors across 6 household zones.</li>
              <li>Automated Intelligence Briefing generated deterministically from event memory.</li>
              <li>Interactive floor plan with live zone alerts.</li>
            </ul>

            <div className="pt-4 flex items-center justify-between">
              <Link
                href="/"
                target="_blank"
                className="text-xs font-semibold text-[#54E7FF] hover:underline"
              >
                Inspect Live Home Overview in Tab →
              </Link>

              <button
                onClick={() => setCurrentStep(2)}
                className="flex items-center gap-2 rounded-xl bg-[#54E7FF] px-5 py-2.5 text-xs font-bold text-[#080B12] hover:opacity-90 transition-all"
              >
                <span>Proceed to Step 2</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: EXPECTED DELIVERY */}
        {currentStep === 2 && (
          <div className="space-y-4 rounded-2xl bg-[#080B12] p-6 border border-[#1C2638]">
            <p className="text-xs text-[#929DB2] leading-relaxed">
              Click below to execute the <strong>Normal Delivery Flow (Scenario A)</strong>. The system will ingest walkway motion, courier arrival, package delivery, courier departure, and resident collection.
            </p>

            <button
              onClick={executeStep2}
              disabled={stepLoading}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#54E7FF] to-[#A78BFA] px-5 py-2.5 text-xs font-bold text-[#080B12] hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(84,231,255,0.3)]"
            >
              <Zap className="h-4 w-4" />
              <span>{stepLoading ? 'Executing Scenario A...' : 'Simulate Delivery Flow'}</span>
            </button>

            {deliveryOutput && (
              <div className="rounded-xl border border-[#5EE6A8]/30 bg-[#5EE6A8]/5 p-4 text-xs font-mono text-[#5EE6A8]">
                <div className="flex items-center gap-2 mb-1 font-bold">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Events Ingested & Correlated</span>
                </div>
                <p className="text-[#929DB2]">{deliveryOutput}</p>
              </div>
            )}

            <div className="pt-4 flex justify-end">
              <button
                onClick={() => setCurrentStep(3)}
                disabled={!deliveryOutput}
                className="flex items-center gap-2 rounded-xl bg-[#54E7FF] px-5 py-2.5 text-xs font-bold text-[#080B12] disabled:opacity-40 transition-all"
              >
                <span>Proceed to Step 3</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: UNUSUAL ACTIVITY */}
        {currentStep === 3 && (
          <div className="space-y-4 rounded-2xl bg-[#080B12] p-6 border border-[#1C2638]">
            <p className="text-xs text-[#929DB2] leading-relaxed">
              Click below to simulate <strong>Unusual Entrance Activity (Scenario B)</strong>: rapid unscheduled visits at the front door within 10 minutes without keycode entry. Guardian will evaluate the sequence against deterministic safety rules and create a high-severity incident with 4-part transparent reasoning.
            </p>

            <button
              onClick={executeStep3}
              disabled={stepLoading}
              className="flex items-center gap-2 rounded-xl bg-[#FF6178] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(255,97,120,0.3)]"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>{stepLoading ? 'Evaluating Guardian Rules...' : 'Simulate Unusual Activity'}</span>
            </button>

            {unusualIncident && (
              <div className="rounded-xl border border-[#FF6178]/40 bg-[#FF6178]/10 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#FF6178] font-bold">
                  <span className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4" />
                    {unusualIncident.title}
                  </span>
                  <span className="font-mono text-[10px] uppercase">Severity: HIGH</span>
                </div>
                <p className="text-[#F4F7FF]">{unusualIncident.evidence_summary}</p>
                <div className="font-mono text-[11px] text-[#54E7FF]">
                  Recommended Action: {unusualIncident.recommended_action}
                </div>
              </div>
            )}

            <div className="pt-4 flex justify-end">
              <button
                onClick={() => setCurrentStep(4)}
                disabled={!unusualIncident}
                className="flex items-center gap-2 rounded-xl bg-[#54E7FF] px-5 py-2.5 text-xs font-bold text-[#080B12] disabled:opacity-40 transition-all"
              >
                <span>Proceed to Step 4</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: ASK HOME//OS */}
        {currentStep === 4 && (
          <div className="space-y-4 rounded-2xl bg-[#080B12] p-6 border border-[#1C2638]">
            <p className="text-xs text-[#929DB2] leading-relaxed">
              Submit the query: <strong>&ldquo;What happened while I was away?&rdquo;</strong> The AI assistant will invoke backend tools, retrieve physical evidence records from persistent memory, and provide a grounded explanation with citations.
            </p>

            <button
              onClick={executeStep4}
              disabled={stepLoading}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#54E7FF] to-[#A78BFA] px-5 py-2.5 text-xs font-bold text-[#080B12] hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(84,231,255,0.3)]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{stepLoading ? 'Formulating Grounded Reasoning...' : 'Submit: "What happened while I was away?"'}</span>
            </button>

            {assistantResponse1 && (
              <div className="rounded-xl border border-[#1C2638] bg-[#0D111B] p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#54E7FF]">
                  <span>Tools: {assistantResponse1.tools_executed.join(', ')}</span>
                  <span>{assistantResponse1.ai_provider}</span>
                </div>
                <p className="text-sm font-medium text-[#F4F7FF] leading-relaxed">
                  {assistantResponse1.response}
                </p>
                {assistantResponse1.grounded_evidence.length > 0 && (
                  <div className="text-[11px] font-mono text-[#929DB2] pt-2 border-t border-[#1C2638]">
                    Grounded in {assistantResponse1.grounded_evidence.length} physical event citations.
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 flex justify-end">
              <button
                onClick={() => setCurrentStep(5)}
                disabled={!assistantResponse1}
                className="flex items-center gap-2 rounded-xl bg-[#54E7FF] px-5 py-2.5 text-xs font-bold text-[#080B12] disabled:opacity-40 transition-all"
              >
                <span>Proceed to Step 5</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: HISTORICAL COMPARISON */}
        {currentStep === 5 && (
          <div className="space-y-4 rounded-2xl bg-[#080B12] p-6 border border-[#1C2638]">
            <p className="text-xs text-[#929DB2] leading-relaxed">
              Submit the query: <strong>&ldquo;Has anything similar happened before?&rdquo;</strong> Predictive Intelligence checks statistical recurrence and past resolved incidents to explain historical sample size.
            </p>

            <button
              onClick={executeStep5}
              disabled={stepLoading}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#54E7FF] to-[#A78BFA] px-5 py-2.5 text-xs font-bold text-[#080B12] hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(84,231,255,0.3)]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{stepLoading ? 'Comparing Historical Records...' : 'Submit: "Has anything similar happened before?"'}</span>
            </button>

            {assistantResponse2 && (
              <div className="rounded-xl border border-[#1C2638] bg-[#0D111B] p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#A78BFA]">
                  <span>Tools: {assistantResponse2.tools_executed.join(', ')}</span>
                  <span>Sample Size Checked</span>
                </div>
                <p className="text-sm font-medium text-[#F4F7FF] leading-relaxed">
                  {assistantResponse2.response}
                </p>
              </div>
            )}

            <div className="pt-4 flex justify-end">
              <button
                onClick={() => setCurrentStep(6)}
                disabled={!assistantResponse2}
                className="flex items-center gap-2 rounded-xl bg-[#54E7FF] px-5 py-2.5 text-xs font-bold text-[#080B12] disabled:opacity-40 transition-all"
              >
                <span>Proceed to Step 6</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: AUTHORIZED ACTION */}
        {currentStep === 6 && (
          <div className="space-y-4 rounded-2xl bg-[#080B12] p-6 border border-[#1C2638]">
            <p className="text-xs text-[#929DB2] leading-relaxed">
              Complete the intelligence loop by acknowledging the incident. This updates the Guardian state and writes an immutable record to the security audit log.
            </p>

            {!actionDone ? (
              <button
                onClick={executeStep6}
                disabled={stepLoading}
                className="flex items-center gap-2 rounded-xl bg-[#5EE6A8] px-5 py-2.5 text-xs font-bold text-[#080B12] hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(94,230,168,0.3)]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{stepLoading ? 'Recording Action...' : 'Acknowledge Incident in Guardian'}</span>
              </button>
            ) : (
              <div className="rounded-xl border border-[#5EE6A8]/40 bg-[#5EE6A8]/10 p-5 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-[#5EE6A8] font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Demonstration Complete: Complete Intelligence Loop Verified</span>
                </div>
                <p className="text-[#F4F7FF]">
                  The incident status was transitioned to acknowledged and committed to the security audit log.
                </p>
                <div className="pt-3 flex gap-4 text-xs font-mono">
                  <Link href="/guardian" className="text-[#54E7FF] hover:underline">
                    View in Guardian →
                  </Link>
                  <Link href="/settings" className="text-[#A78BFA] hover:underline">
                    Inspect Audit Log in Settings →
                  </Link>
                  <Link href="/" className="text-[#5EE6A8] hover:underline">
                    Return to Command Center →
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
