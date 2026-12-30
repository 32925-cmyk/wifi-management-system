import React, { useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Globe, Layers, Radio, Router, Search, Wifi } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { Drawer, PageHeader, SimulatedNotice, StatusLabel, Surface, inputClass } from '../components/ui/Primitives.tsx';

type TopoKind = 'internet' | 'router' | 'switch' | 'ap' | 'client';

interface TopoNodeData extends Record<string, unknown> {
  label: string;
  subtitle: string;
  kind: TopoKind;
  status: string;
  meta: Record<string, string>;
}

function TopoNode({ data }: NodeProps<Node<TopoNodeData>>) {
  const Icon =
    data.kind === 'internet'
      ? Globe
      : data.kind === 'router'
        ? Router
        : data.kind === 'switch'
          ? Layers
          : data.kind === 'ap'
            ? Wifi
            : Radio;

  const ringColor =
    data.status === 'offline' || data.status === 'blocked'
      ? 'border-[#FF5570]'
      : data.status === 'degraded' || data.status === 'paused'
        ? 'border-[#FFB547]'
        : data.kind === 'internet'
          ? 'border-[#16C7D9]'
          : 'border-[#28D7A0]/70';

  return (
    <div
      className={`min-w-[164px] px-3 py-2.5 rounded-xl bg-white dark:bg-[#151D32] border ${ringColor} shadow-sm text-left`}
    >
      <Handle type="target" position={Position.Top} className="!bg-[#795BFF] !w-2 !h-2 !border-0" />
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-[#795BFF] shrink-0" />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[130px]">
            {data.label}
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
            {data.subtitle}
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-[#16C7D9] !w-2 !h-2 !border-0" />
    </div>
  );
}

const nodeTypes = { topo: TopoNode };

export function TopologyPage() {
  const { routers, accessPoints, clients, sites, selectedSiteId } = useData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'issue'>('all');
  const [selectedNode, setSelectedNode] = useState<TopoNodeData | null>(null);

  const { nodes, edges } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const visibleRouters = routers.filter((r) => selectedSiteId === 'all' || r.siteId === selectedSiteId);
    const visibleAps = accessPoints.filter((ap) => selectedSiteId === 'all' || ap.siteId === selectedSiteId);

    const n: Node<TopoNodeData>[] = [];
    const e: Edge[] = [];

    const centerX = Math.max(460, visibleRouters.length * 145);
    n.push({
      id: 'node-internet',
      type: 'topo',
      position: { x: centerX, y: 20 },
      data: {
        label: 'WAN / Internet',
        subtitle: 'Dual-Uplink Fiber',
        kind: 'internet',
        status: 'online',
        meta: { Transit: '10 Gbps Symmetrical', Provider: 'Tier-1 Metro Fiber', Status: 'Nominal' },
      },
    });

    visibleRouters.forEach((rtr, rIdx) => {
      const rx = 80 + rIdx * 240;
      const ry = 150;
      const rMatches =
        (!q || rtr.name.toLowerCase().includes(q) || rtr.ipAddress.includes(q)) &&
        (statusFilter === 'all' ||
          (statusFilter === 'online' ? rtr.status === 'online' : rtr.status !== 'online'));

      n.push({
        id: rtr.id,
        type: 'topo',
        position: { x: rx, y: ry },
        style: { opacity: rMatches ? 1 : 0.28 },
        data: {
          label: rtr.name,
          subtitle: `${rtr.ipAddress}`,
          kind: 'router',
          status: rtr.status,
          meta: {
            Site: sites.find((s) => s.id === rtr.siteId)?.name || rtr.siteId,
            Model: `${rtr.manufacturer} ${rtr.model}`,
            MAC: rtr.macAddress,
            Firmware: rtr.firmware || '—',
            CPU: `${rtr.cpuPercent || 0}%`,
          },
        },
      });
      e.push({
        id: `e-inet-${rtr.id}`,
        source: 'node-internet',
        target: rtr.id,
        animated: rtr.status === 'online',
        style: { stroke: rtr.status === 'offline' ? '#FF5570' : '#795BFF', strokeWidth: 1.6 },
      });

      const swId = `sw-${rtr.id}`;
      n.push({
        id: swId,
        type: 'topo',
        position: { x: rx, y: 275 },
        style: { opacity: rMatches ? 1 : 0.32 },
        data: {
          label: `SW-${rtr.name.slice(0, 6)}`,
          subtitle: 'PoE+ Distribution',
          kind: 'switch',
          status: rtr.status === 'offline' ? 'offline' : 'online',
          meta: { Uplink: rtr.name, Ports: '24× 2.5G PoE+', Role: 'Core Distribution' },
        },
      });
      e.push({
        id: `e-${rtr.id}-${swId}`,
        source: rtr.id,
        target: swId,
        style: { stroke: rtr.status === 'offline' ? '#FF5570' : '#16C7D9', strokeWidth: 1.4 },
      });

      const childAps = visibleAps.filter((ap) => ap.routerId === rtr.id);
      childAps.forEach((ap, aIdx) => {
        const ax = rx + (aIdx - (childAps.length - 1) / 2) * 195;
        const ay = 405;
        const apMatches =
          (!q || ap.name.toLowerCase().includes(q)) &&
          (statusFilter === 'all' ||
            (statusFilter === 'online' ? ap.status === 'online' : ap.status !== 'online'));

        n.push({
          id: ap.id,
          type: 'topo',
          position: { x: ax, y: ay },
          style: { opacity: apMatches ? 1 : 0.28 },
          data: {
            label: ap.name,
            subtitle: ap.channel || ap.model || 'AP',
            kind: 'ap',
            status: ap.status,
            meta: {
              Model: ap.model || 'Enterprise AP',
              IP: ap.ipAddress || '—',
              MAC: ap.macAddress || '—',
              Clients: String(ap.clientsCount || 0),
            },
          },
        });
        e.push({
          id: `e-${swId}-${ap.id}`,
          source: swId,
          target: ap.id,
          style: { stroke: ap.status === 'offline' ? '#FF5570' : '#28D7A0', strokeWidth: 1.3 },
        });

        const apClients = clients.filter((c) => c.accessPointId === ap.id).slice(0, 2);
        apClients.forEach((cli, cIdx) => {
          const cx = ax + (cIdx === 0 ? -92 : 92);
          const cy = 530;
          n.push({
            id: cli.id,
            type: 'topo',
            position: { x: cx, y: cy },
            style: { opacity: !q || cli.name.toLowerCase().includes(q) ? 1 : 0.25 },
            data: {
              label: cli.name.split('—')[0].trim(),
              subtitle: cli.ipAddress || cli.macAddress,
              kind: 'client',
              status: cli.status,
              meta: {
                MAC: cli.macAddress,
                Vendor: cli.vendor || cli.deviceType,
                Status: cli.status,
                Trust: cli.trustLevel,
              },
            },
          });
          e.push({
            id: `e-${ap.id}-${cli.id}`,
            source: ap.id,
            target: cli.id,
            style: { stroke: cli.status === 'blocked' ? '#FF5570' : 'rgba(148,163,184,0.45)', strokeDasharray: '4 3' },
          });
        });
      });
    });

    return { nodes: n, edges: e };
  }, [accessPoints, clients, routers, search, selectedSiteId, sites, statusFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb="Operations / Network Topology"
        title="Interactive Network Topology"
        description="Explore relationships from WAN uplink through routers, switches, access points, and endpoints."
        actions={<SimulatedNotice label="Topology derived from workspace records" />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Highlight node by name or IP..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#151D32] border border-slate-200 dark:border-slate-800">
          {(['all', 'online', 'issue'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize ${
                statusFilter === key ? 'bg-white dark:bg-[#795BFF] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {key === 'issue' ? 'Degraded / Offline' : key}
            </button>
          ))}
        </div>
      </div>

      <Surface className="h-[620px] overflow-hidden relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          onNodeClick={(_ev, node) => setSelectedNode(node.data)}
        >
          <Background color="rgba(148,163,184,0.16)" gap={24} />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </Surface>

      <Drawer
        open={Boolean(selectedNode)}
        onClose={() => setSelectedNode(null)}
        title={selectedNode?.label || ''}
        subtitle={selectedNode?.subtitle}
      >
        {selectedNode && (
          <div className="space-y-4 text-xs">
            <StatusLabel status={selectedNode.status} />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {Object.entries(selectedNode.meta).map(([k, v]) => (
                <div key={k} className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-mono text-right text-slate-900 dark:text-slate-100">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
