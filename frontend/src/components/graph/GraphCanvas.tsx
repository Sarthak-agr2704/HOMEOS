'use client';

import React, { useState } from 'react';
import { GraphModel, GraphNodeModel } from '@/lib/types';
import { AmbientCard, StatusPill } from '@/components/ui/AmbientPrimitives';

const TYPE_COLOR: Record<string, string> = {
  household: 'var(--accent-primary)',
  location: 'var(--accent-sage)',
  device: 'var(--accent-honey)',
  event: 'var(--accent-clay)',
  incident: 'var(--status-critical)',
  prediction: 'var(--accent-olive)',
  sequence: 'var(--text-secondary)',
};

export function GraphCanvas({ graph }: { graph: GraphModel }) {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedNode, setSelectedNode] = useState<GraphNodeModel | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');

  const types = Array.from(new Set(graph.nodes.map((n) => n.type)));
  const visibleNodes =
    selectedType === 'all' ? graph.nodes : graph.nodes.filter((n) => n.type === selectedType);
  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = graph.edges.filter(
    (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
  );

  // Simple deterministic radial layout
  const cx = 360;
  const cy = 220;
  const positions = new Map<string, { x: number; y: number }>();
  const count = Math.max(1, visibleNodes.length);
  visibleNodes.forEach((node, idx) => {
    if (node.type === 'household') {
      positions.set(node.id, { x: cx, y: cy });
    } else {
      const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
      const radius = node.type === 'location' ? 115 : 185;
      positions.set(node.id, {
        x: cx + Math.cos(angle) * radius * 1.35,
        y: cy + Math.sin(angle) * radius * 0.85,
      });
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedType('all')}
            className={`rounded-full px-3 py-1 text-xs font-medium border ${
              selectedType === 'all'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
            }`}
          >
            All ({graph.nodes.length})
          </button>
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedType(t)}
              className={`rounded-full px-3 py-1 text-xs font-medium border capitalize ${
                selectedType === t
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`px-3 py-1 rounded-lg font-medium ${
              viewMode === 'map'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Graph view
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1 rounded-lg font-medium ${
              viewMode === 'list'
                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            List view
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8">
          {viewMode === 'map' ? (
            <AmbientCard className="p-4 overflow-x-auto">
              <svg
                viewBox="0 0 720 440"
                className="w-full h-auto min-w-[340px]"
                role="img"
                aria-label="Home intelligence relationship graph"
              >
                {visibleEdges.map((edge) => {
                  const s = positions.get(edge.source);
                  const t = positions.get(edge.target);
                  if (!s || !t) return null;
                  return (
                    <line
                      key={edge.id}
                      x1={s.x}
                      y1={s.y}
                      x2={t.x}
                      y2={t.y}
                      stroke="var(--border-strong)"
                      strokeWidth="1.25"
                      strokeOpacity="0.85"
                    />
                  );
                })}
                {visibleNodes.map((node) => {
                  const pos = positions.get(node.id);
                  if (!pos) return null;
                  const isSelected = selectedNode?.id === node.id;
                  const color = TYPE_COLOR[node.type] || 'var(--text-muted)';
                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedNode(node)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode(node);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={node.type === 'household' ? 24 : isSelected ? 17 : 13}
                        fill="var(--bg-card)"
                        stroke={color}
                        strokeWidth={isSelected ? 3 : 2}
                      />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={node.type === 'household' ? 9 : 5}
                        fill={color}
                      />
                      <text
                        x={pos.x}
                        y={pos.y + (node.type === 'household' ? 38 : 26)}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="10"
                        fontWeight="500"
                        fontFamily="var(--font-dm-sans), sans-serif"
                      >
                        {node.label.slice(0, 20)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </AmbientCard>
          ) : (
            <AmbientCard className="divide-y divide-[var(--border-subtle)]">
              {visibleNodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {node.label}
                    </p>
                    {node.sub_label && (
                      <p className="text-xs text-[var(--text-muted)] truncate">{node.sub_label}</p>
                    )}
                  </div>
                  <StatusPill label={node.type} tone="neutral" showIcon={false} className="py-0.5 text-[11px] capitalize" />
                </button>
              ))}
            </AmbientCard>
          )}
        </div>

        <div className="lg:col-span-4">
          <AmbientCard className="p-5 space-y-3">
            <h3 className="font-heading text-sm font-semibold text-[var(--text-primary)]">
              {selectedNode ? selectedNode.label : 'Select an entity'}
            </h3>
            {selectedNode ? (
              <>
                <StatusPill label={selectedNode.type} tone="accent" showIcon={false} className="capitalize" />
                {selectedNode.sub_label && (
                  <p className="text-xs text-[var(--text-secondary)]">{selectedNode.sub_label}</p>
                )}
                {selectedNode.status && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Status: <span className="font-medium text-[var(--text-primary)]">{selectedNode.status}</span>
                  </p>
                )}
                <div className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  Connected relationships:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {
                      graph.edges.filter(
                        (e) => e.source === selectedNode.id || e.target === selectedNode.id
                      ).length
                    }
                  </strong>
                </div>
              </>
            ) : (
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Click any room, device, event, or insight node on the Home Map (or switch to the accessible List view) to inspect how everything connects.
              </p>
            )}
          </AmbientCard>
        </div>
      </div>
    </div>
  );
}
