import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Filter, ZoomIn, ZoomOut, Maximize2, Info, X, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import { graphApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import StatusBadge from '../components/ui/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

// Node color map by entity type
const NODE_COLORS: Record<string, string> = {
  document: '#3b82f6',
  wiki_entry: '#8b5cf6',
  knowledge_gap: '#f97316',
  chat_session: '#06b6d4',
  training_example: '#10b981',
  product: '#ec4899',
  category: '#6366f1',
}

const NODE_SHAPES: Record<string, string> = {
  document: 'rectangle',
  wiki_entry: 'ellipse',
  knowledge_gap: 'diamond',
  chat_session: 'round-rectangle',
  training_example: 'triangle',
}

function NodeDetailPanel({ nodeId, onClose }: { nodeId: string; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['graph-node', nodeId],
    queryFn: () => graphApi.getNodeDetail(nodeId),
    enabled: !!nodeId,
  })

  return (
    <div className="absolute right-0 top-0 h-full w-80 card border-l border-slate-700/60 rounded-none overflow-y-auto z-20 shadow-2xl animate-slide-in">
      <div className="p-4 border-b border-slate-700/60 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-100">Node Detail</h3>
        <button onClick={onClose} className="btn-ghost py-1 px-1.5">
          <X className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8"><LoadingSpinner /></div>
      ) : data?.node ? (
        <div className="p-4 space-y-4">
          <div>
            <p className="text-xs text-slate-500 mb-1">Label</p>
            <p className="text-sm font-medium text-slate-200">{data.node.label}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-500 mb-1">Type</p>
              <span className="badge badge-indigo">{data.node.entity_type}</span>
            </div>
            {data.node.status && (
              <div>
                <p className="text-xs text-slate-500 mb-1">Status</p>
                <StatusBadge status={data.node.status} />
              </div>
            )}
          </div>
          {data.node.category && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Category</p>
              <p className="text-sm text-slate-300">{data.node.category}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-slate-500 mb-1">Created</p>
            <p className="text-xs text-slate-400">
              {formatDistanceToNow(new Date(data.node.created_at), { addSuffix: true })}
            </p>
          </div>

          {data.connections?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                Connections ({data.connections.length})
              </p>
              <div className="space-y-2">
                {data.connections.slice(0, 10).map((conn: any) => (
                  <div key={conn.id} className="bg-surface-950 rounded-lg px-3 py-2">
                    <p className="text-xs text-slate-400">
                      <span className="text-brand-400">{conn.relationship_type}</span>
                      {' → '}
                      {conn.source_node_id === data.node.id ? conn.target_label : conn.source_label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 text-sm text-slate-500">Node not found</div>
      )}
    </div>
  )
}

export default function KnowledgeGraphPage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<any>(null)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [stats, setStats] = useState({ nodes: 0, edges: 0 })
  const qc = useQueryClient()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['graph', typeFilter],
    queryFn: () => graphApi.getGraph({ entityType: typeFilter || undefined }),
  })

  const rebuildMutation = useMutation({
    mutationFn: graphApi.rebuild,
    onSuccess: (data) => {
      toast.success(`Graph rebuilt: ${data.stats.node_count} nodes, ${data.stats.edge_count} edges`)
      qc.invalidateQueries({ queryKey: ['graph'] })
    },
  })

  useEffect(() => {
    if (!data?.elements || !containerRef.current) return

    const initCytoscape = async () => {
      const cytoscape = (await import('cytoscape')).default

      if (cyRef.current) {
        cyRef.current.destroy()
      }

      const elements = data.elements.map((el: any) => {
        if (!el.data.source) {
          // Node
          const color = NODE_COLORS[el.data.entityType] || '#64748b'
          return {
            ...el,
            data: { ...el.data, color },
          }
        }
        return el
      })

      const cy = cytoscape({
        container: containerRef.current,
        elements,
        style: [
          {
            selector: 'node',
            style: {
              'background-color': 'data(color)',
              'background-opacity': 0.85,
              'border-color': 'data(color)',
              'border-width': 1.5,
              'border-opacity': 0.6,
              label: 'data(label)',
              'font-size': '10px',
              'font-family': 'Inter, sans-serif',
              color: '#f1f5f9',
              'text-valign': 'bottom',
              'text-margin-y': 5,
              width: 28,
              height: 28,
              'text-wrap': 'wrap',
              'text-max-width': '80px',
              'text-overflow-wrap': 'anywhere',
            },
          },
          {
            selector: 'node[entityType="document"]',
            style: { shape: 'rectangle', width: 26, height: 18 },
          },
          {
            selector: 'node[entityType="wiki_entry"]',
            style: { shape: 'ellipse' },
          },
          {
            selector: 'node[entityType="knowledge_gap"]',
            style: { shape: 'diamond', width: 24, height: 24 },
          },
          {
            selector: 'node:selected',
            style: {
              'border-color': '#818cf8',
              'border-width': 3,
              'background-opacity': 1,
            },
          },
          {
            selector: 'edge',
            style: {
              width: 1,
              'line-color': '#334155',
              'target-arrow-color': '#475569',
              'target-arrow-shape': 'triangle',
              'curve-style': 'bezier',
              label: 'data(relationship)',
              'font-size': '8px',
              color: '#64748b',
              'text-opacity': 0.7,
            },
          },
          {
            selector: 'edge:selected',
            style: { 'line-color': '#818cf8', 'target-arrow-color': '#818cf8' },
          },
        ],
        layout: {
          name: 'cose',
          animate: true,
          animationDuration: 800,
          nodeRepulsion: () => 8000,
          edgeElasticity: () => 100,
          gravity: 1,
          numIter: 500,
          randomize: true,
        },
        wheelSensitivity: 0.3,
        minZoom: 0.1,
        maxZoom: 4,
      })

      cy.on('tap', 'node', (e: any) => {
        setSelectedNode(e.target.id())
      })
      cy.on('tap', (e: any) => {
        if (e.target === cy) setSelectedNode(null)
      })

      setStats({
        nodes: cy.nodes().length,
        edges: cy.edges().length,
      })

      cyRef.current = cy
    }

    initCytoscape()

    return () => {
      if (cyRef.current) {
        cyRef.current.destroy()
        cyRef.current = null
      }
    }
  }, [data])

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem-3rem)] gap-4">
      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input w-auto text-sm py-1.5"
          >
            <option value="">All node types</option>
            {Object.keys(NODE_COLORS).map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs text-slate-500">
            <span className="text-slate-300 font-medium">{stats.nodes}</span> nodes ·{' '}
            <span className="text-slate-300 font-medium">{stats.edges}</span> edges
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Legend */}
          <div className="flex items-center gap-3 mr-2">
            {Object.entries(NODE_COLORS).slice(0, 4).map(([type, color]) => (
              <div key={type} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-xs text-slate-500">{type.replace(/_/g, ' ')}</span>
              </div>
            ))}
          </div>

          <button onClick={() => refetch()} className="btn-ghost">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => rebuildMutation.mutate()}
            disabled={rebuildMutation.isPending}
            className="btn-secondary"
          >
            {rebuildMutation.isPending ? <LoadingSpinner size="sm" /> : <RotateCcw className="w-4 h-4" />}
            Rebuild Graph
          </button>
          <button onClick={() => cyRef.current?.fit()} className="btn-ghost">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Graph container */}
      <div className="relative flex-1 card overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-900/80 z-10">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {!isLoading && (!data?.elements || data.elements.length === 0) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <Info className="w-8 h-8 text-slate-500 mb-3" />
            <p className="text-sm text-slate-400">No graph data yet</p>
            <p className="text-xs text-slate-600 mt-1">Upload documents and generate wiki entries to build the graph</p>
            <button
              onClick={() => rebuildMutation.mutate()}
              className="btn-primary mt-4"
            >
              Initialize Graph
            </button>
          </div>
        )}

        <div ref={containerRef} className="w-full h-full" style={{ background: 'transparent' }} />

        {/* Zoom controls */}
        <div className="absolute bottom-4 left-4 flex flex-col gap-1">
          <button onClick={() => cyRef.current?.zoom(cyRef.current.zoom() * 1.3)} className="btn-ghost p-2">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={() => cyRef.current?.zoom(cyRef.current.zoom() * 0.7)} className="btn-ghost p-2">
            <ZoomOut className="w-4 h-4" />
          </button>
        </div>

        {selectedNode && (
          <NodeDetailPanel nodeId={selectedNode} onClose={() => setSelectedNode(null)} />
        )}
      </div>
    </div>
  )
}
