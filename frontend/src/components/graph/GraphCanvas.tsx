'use client';

import React, { useState, useMemo } from 'react';
import { GraphModel, GraphNodeModel, GraphEdgeModel } from '@/lib/types';
import {
  Network,
  Home,
  MapPin,
  Cpu,
  Activity,
  ShieldAlert,
  BrainCircuit,
  Filter,
  X,
  ExternalLink
} from 'lucide-react';

interface GraphCanvasProps {
  graph: GraphModel;
}

export function GraphCanvas({ graph }: GraphCanvasProps) {
  const [selectedNode, setSelectedNode] = useState<GraphNodeModel | null>(null);
  const [filterType, setFilterType] = useState<string>('all');

  // Filter nodes based on selected type
  const filteredNodes = useMemo(() => {
    if (filterType === 'all') return graph.nodes;
    return graph.nodes.filter((n) => n.type === filterType);
  }, [graph.nodes, filterType]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);

  const filteredEdges = useMemo(() => {
    return graph.edges.filter((e) => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target));
  }, [graph.edges, filteredNodeIds]);

  // Compute node coordinates in a circular/layered layout
  const nodePositions = useMemo(() => {
    const pos = new Map<string, { x: number; y: number }>();
    const centerX = 420;
    const centerY = 240;

    // Household at center
    const household = filteredNodes.find((n) => n.type === 'household');
    if (household) pos.set(household.id, { x: centerX, y: centerY });

    // Locations in inner ring
    const locs = filteredNodes.filter((n) => n.type === 'location');
    locs.forEach((loc, idx) => {
      const angle = (idx / Math.max(locs.length, 1)) * 2 * Math.PI;
      pos.set(loc.id, {
        x: centerX + Math.cos(angle) * 150,
        y: centerY + Math.sin(angle) * 110
      });
    });

    // Devices & Incidents in middle ring
    const middleNodes = filteredNodes.filter((n) => ['device', 'incident', 'sequence'].includes(n.type));
    middleNodes.forEach((node, idx) => {
      const angle = (idx / Math.max(middleNodes.length, 1)) * 2 * Math.PI + 0.3;
      pos.set(node.id, {
        x: centerX + Math.cos(angle) * 260,
        y: centerY + Math.sin(angle) * 170
      });
    });

    // Events & Predictions in outer ring
    const outerNodes = filteredNodes.filter((n) => ['event', 'prediction'].includes(n.type));
    outerNodes.forEach((node, idx) => {
      const angle = (idx / Math.max(outerNodes.length, 1)) * 2 * Math.PI + 0.6;
      pos.set(node.id, {
        x: centerX + Math.cos(angle) * 350,
        y: centerY + Math.sin(angle) * 200
      });
    });

    return pos;
  }, [filteredNodes]);

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'household':
        return '#54E7FF';
      case 'location':
        return '#A78BFA';
      case 'device':
        return '#5EE6A8';
      case 'incident':
        return '#FF6178';
      case 'event':
        return '#FFCA72';
      case 'prediction':
        return '#929DB2';
      default:
        return '#54E7FF';
    }
  };

  return (
    <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl">
      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between border-b border-[#1C2638] pb-4 mb-4 gap-4">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[#54E7FF]" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
            Persistent Home Intelligence Graph
          </h3>
          <span className="rounded bg-[#54E7FF]/10 px-2 py-0.5 text-[10px] font-mono text-[#54E7FF]">
            {filteredNodes.length} Nodes • {filteredEdges.length} Edges
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {['all', 'location', 'device', 'incident', 'event', 'prediction'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`rounded-lg px-2.5 py-1 font-mono uppercase text-[10px] transition-all ${
                filterType === t
                  ? 'bg-[#54E7FF] text-[#080B12] font-bold shadow-[0_0_12px_rgba(84,231,255,0.4)]'
                  : 'bg-[#121927] text-[#929DB2] hover:text-[#F4F7FF] hover:bg-[#192236]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SVG Graph Canvas */}
        <div className="lg:col-span-8 relative rounded-xl border border-[#1C2638] bg-[#080B12] overflow-hidden p-2">
          <svg viewBox="0 0 840 480" className="w-full h-auto select-none">
            {/* Background Grid Pattern */}
            <defs>
              <pattern id="graphGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#162032" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="840" height="480" fill="url(#graphGrid)" />

            {/* EDGES */}
            {filteredEdges.map((edge) => {
              const p1 = nodePositions.get(edge.source);
              const p2 = nodePositions.get(edge.target);
              if (!p1 || !p2) return null;

              const isHighlighted =
                selectedNode && (selectedNode.id === edge.source || selectedNode.id === edge.target);

              return (
                <line
                  key={edge.id}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isHighlighted ? '#54E7FF' : '#1C2638'}
                  strokeWidth={isHighlighted ? '2' : '1'}
                  strokeDasharray={edge.relation === 'TRIGGERED_BY' ? '3 3' : undefined}
                  className="transition-colors duration-200"
                />
              );
            })}

            {/* NODES */}
            {filteredNodes.map((node) => {
              const pos = nodePositions.get(node.id);
              if (!pos) return null;

              const isSelected = selectedNode?.id === node.id;
              const color = getNodeColor(node.type);

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  onClick={() => setSelectedNode(node)}
                  className="cursor-pointer group"
                >
                  {/* Halo on selection */}
                  {isSelected && (
                    <circle r="22" fill={color} fillOpacity="0.2" className="animate-pulse" />
                  )}

                  <circle
                    r={node.type === 'household' ? '18' : node.type === 'location' ? '14' : '10'}
                    fill="#080B12"
                    stroke={isSelected ? '#54E7FF' : color}
                    strokeWidth={isSelected ? '2.5' : '1.5'}
                    className="transition-all group-hover:stroke-white"
                  />

                  {/* Core Icon or Dot */}
                  <circle
                    r={node.type === 'household' ? '6' : '4'}
                    fill={color}
                  />

                  {/* Node Label Text */}
                  <text
                    y={node.type === 'household' ? '28' : '22'}
                    textAnchor="middle"
                    fill={isSelected ? '#54E7FF' : '#F4F7FF'}
                    fontSize="9"
                    fontFamily="monospace"
                    className="select-none pointer-events-none font-medium"
                  >
                    {node.label.length > 18 ? node.label.slice(0, 16) + '...' : node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Entity Node Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-[#1C2638] bg-[#080B12] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1C2638] pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#929DB2]">
                Entity Inspector
              </span>
              <h4 className="text-sm font-bold text-[#F4F7FF]">
                {selectedNode ? selectedNode.label : 'Select Node'}
              </h4>
            </div>

            {selectedNode && (
              <span
                className="rounded px-2 py-0.5 text-[10px] font-mono uppercase font-semibold"
                style={{
                  backgroundColor: `${getNodeColor(selectedNode.type)}20`,
                  color: getNodeColor(selectedNode.type)
                }}
              >
                {selectedNode.type}
              </span>
            )}
          </div>

          {selectedNode ? (
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] font-mono text-[#5E6A80] block mb-0.5">SUBTITLE / STATUS</span>
                <p className="text-[#F4F7FF] font-medium">{selectedNode.sub_label || 'Nominal'}</p>
              </div>

              <div>
                <span className="text-[10px] font-mono text-[#5E6A80] block mb-0.5">ENTITY IDENTIFIER</span>
                <p className="font-mono text-[11px] text-[#54E7FF] bg-[#121927] p-1.5 rounded border border-[#1C2638]">
                  {selectedNode.id}
                </p>
              </div>

              {Object.keys(selectedNode.metadata).length > 0 && (
                <div>
                  <span className="text-[10px] font-mono text-[#5E6A80] block mb-1">METADATA PROPERTIES</span>
                  <div className="space-y-1 bg-[#121927]/60 p-2 rounded-lg border border-[#1C2638]">
                    {Object.entries(selectedNode.metadata).map(([k, v]) => (
                      <div key={k} className="flex justify-between text-[11px]">
                        <span className="text-[#929DB2] capitalize">{k}:</span>
                        <span className="font-mono text-[#F4F7FF]">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Connected Relationships */}
              <div>
                <span className="text-[10px] font-mono text-[#5E6A80] block mb-1">CONNECTED RELATIONS</span>
                <div className="space-y-1">
                  {graph.edges
                    .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
                    .map((e) => {
                      const otherId = e.source === selectedNode.id ? e.target : e.source;
                      const otherNode = graph.nodes.find((n) => n.id === otherId);
                      return (
                        <div
                          key={e.id}
                          onClick={() => otherNode && setSelectedNode(otherNode)}
                          className="flex items-center justify-between rounded bg-[#121927] p-2 hover:border-[#54E7FF]/40 border border-transparent cursor-pointer transition-all"
                        >
                          <span className="font-mono text-[10px] text-[#54E7FF]">{e.relation}</span>
                          <span className="text-[#F4F7FF] truncate max-w-[140px] text-right">
                            {otherNode?.label || otherId}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[#5E6A80]">
              Click any node in the graph to inspect its connected relations, metadata, and telemetry links.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
