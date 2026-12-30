'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { GraphModel } from '@/lib/types';
import { GraphCanvas } from '@/components/graph/GraphCanvas';
import { SectionHeading, LoadingSkeleton } from '@/components/ui/AmbientPrimitives';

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
    api
      .getGraph()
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
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Connected relationships"
        title="Home Map"
        subtitle="See how rooms, sensors, recorded events, safety reviews, and learned insights relate to one another."
        action={
          <button
            type="button"
            onClick={fetchGraph}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        }
      />

      {loading ? <LoadingSkeleton className="h-[440px]" /> : <GraphCanvas graph={graph} />}
    </div>
  );
}
