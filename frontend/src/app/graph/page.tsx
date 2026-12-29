'use client';

import React, { useState, useEffect } from 'react';
import { Network, RefreshCw, Info, Layers } from 'lucide-react';
import { api } from '@/lib/api';
import { GraphModel } from '@/lib/types';
import { GraphCanvas } from '@/components/graph/GraphCanvas';

export default function HomeGraphPage() {
  const [graph, setGraph] = useState<GraphModel>({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);

  const fetchGraph = async () => {
    setLoading(true);
    try {
      const data = await api.getGraph();
      setGraph(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.getGraph()
      .then((data) => {
        if (active) setGraph(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Network className="h-5 w-5 text-[#54E7FF]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Home Intelligence Graph</h1>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
              UNIFIED TOPOLOGY
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Connected spatial, sensory, and behavioral representation linking events, rooms, devices, and Guardian assessments.
          </p>
        </div>

        <button
          onClick={fetchGraph}
          className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-3.5 py-2 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Graph</span>
        </button>
      </div>

      {/* Graph Visual Canvas */}
      <GraphCanvas graph={graph} />
    </div>
  );
}
