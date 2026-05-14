import React, { useState, useEffect } from "react";
import { 
  Activity, 
  ShieldAlert,
  Globe,
  ExternalLink,
  ChevronRight,
  Users,
  Layers,
  CheckCircle2,
  XCircle,
  MessageCircle,
  RefreshCw,
  ChevronDown,
  Cpu,
  HardDrive,
  Database
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import axios from "axios";
import { PteroNode, PteroNodeResponse, ConfigStatus, PteroService } from "./types/ptero";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const REFRESH_INTERVAL = 15000; // 15 seconds

function formatUptime(startTime?: number) {
  if (!startTime) return "---";
  const diff = Math.floor((Date.now() - startTime) / 1000);
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  
  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  
  return parts.join(' ');
}

// Simulated data points
const generateHistory = (base: number, volatility: number) => {
  return Array.from({ length: 20 }, (_, i) => ({
    time: i,
    value: Math.max(0, base + (Math.random() - 0.5) * volatility)
  }));
};

export default function App() {
  const [nodes, setNodes] = useState<PteroNode[]>([]);
  const [services, setServices] = useState<PteroService[]>([]);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [serverStats, setServerStats] = useState<PteroNodeResponse['server_stats']>({ total: 0, online: 0, offline: 0 });
  const [discordStats, setDiscordStats] = useState<PteroNodeResponse['discord_stats']>(null);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOffline, setPanelOffline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [, setTick] = useState(0);

  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const [configRes, nodesRes] = await Promise.all([
        axios.get<ConfigStatus>("/api/config-check"),
        axios.get<PteroNodeResponse>("/api/ptero/nodes").catch(e => {
          if (e.response?.status === 400) return null; // Expected if not configured
          throw e;
        })
      ]);

      setConfig(configRes.data);
      if (nodesRes) {
        setNodes(nodesRes.data.data.map(d => d.attributes));
        setServices(nodesRes.data.services || []);
        setTotalUsers(nodesRes.data.total_users || 0);
        setServerStats(nodesRes.data.server_stats || { total: 0, online: 0, offline: 0 });
        setDiscordStats(nodesRes.data.discord_stats);
        setPanelOffline(false);
      }
      setError(null);
    } catch (err: any) {
      if (err.response?.data?.code === 'PANEL_OFFLINE') {
        setPanelOffline(true);
        setError("Warning: Cannot reach the Pterodactyl Panel. Management functions may be limited.");
      } else {
        const backendError = err.response?.data?.details || err.response?.data?.message || err.response?.data?.error;
        setError(backendError ? `${err.message}: ${backendError}` : err.message);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setLastUpdated(new Date());
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL);
    const tickInterval = setInterval(() => setTick(t => t + 1), 1000);
    return () => {
      clearInterval(interval);
      clearInterval(tickInterval);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
          <span className="text-slate-500 font-mono text-sm tracking-widest uppercase">Initializing Telemetry...</span>
        </div>
      </div>
    );
  }

  if (config && !config.configured) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-slate-800 bg-slate-900/40 backdrop-blur-xl p-8 rounded-2xl shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
              <ShieldAlert className="w-6 h-6 text-amber-500" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Configuration Required</h1>
          </div>
          
          <p className="text-slate-400 mb-8 leading-relaxed text-sm">
            PteroStatus needs your Pterodactyl Panel details to monitor node status. Please add the following to your <code className="bg-slate-800 px-1.5 py-0.5 rounded text-amber-500 font-mono">.env</code> file:
          </p>

          <div className="space-y-4 mb-8">
            <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-xl border border-slate-800">
              <span className="text-xs font-mono text-slate-500 uppercase font-bold">PTERODACTYL_URL</span>
              {config.hasUrl ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <XCircle className="w-4 h-4 text-rose-500" />}
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-xl border border-slate-800">
              <span className="text-xs font-mono text-slate-500 uppercase font-bold">PTERODACTYL_API_KEY</span>
              {config.hasKey ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <XCircle className="w-4 h-4 text-rose-500" />}
            </div>
          </div>

          <button 
            onClick={fetchData}
            className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] flex items-center justify-center gap-3"
          >
            <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
            Check Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-transparent rounded-xl flex items-center justify-center transform -rotate-2 overflow-hidden shadow-lg shadow-indigo-600/10">
              <img 
                src="https://raw.githubusercontent.com/Basanta667/HowtosetuppterodactylwingsForFree/refs/heads/main/FakeCloud2.png" 
                alt="FakeCloud Logo"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">FakeCloud Status</h1>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className={cn(
                    "absolute inline-flex h-full w-full rounded-full opacity-75",
                    panelOffline ? "animate-pulse bg-amber-400" : "animate-ping bg-emerald-400"
                  )}></span>
                  <span className={cn(
                    "relative inline-flex rounded-full h-2 w-2",
                    panelOffline ? "bg-amber-500" : "bg-emerald-500"
                  )}></span>
                </span>
                <span className={cn(
                  "text-[10px] uppercase tracking-[0.2em] font-bold",
                  panelOffline ? "text-amber-400" : "text-emerald-400"
                )}>
                  {panelOffline ? "Partial Outage" : "All Systems Online"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold leading-none mb-1">System Time</span>
              <span className="text-xs font-mono text-slate-300 mb-2">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</span>
              <span className="text-[8px] uppercase tracking-[0.2em] text-slate-600 font-bold leading-none">Last Sync: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-10 p-5 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-4 text-rose-500"
          >
            <div className="p-2 bg-rose-500/10 rounded-lg">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
            </div>
            <p className="text-sm font-semibold">{error}</p>
          </motion.div>
        )}

        {/* Real-time Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <div className="bg-slate-900/40 border border-slate-800 p-5 sm:p-8 rounded-[2rem] flex items-center gap-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 blur-[60px] -mr-16 -mt-16 group-hover:bg-indigo-600/10 transition-all" />
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 shrink-0">
                <Layers className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-1">Compute Resources</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-bold tracking-tighter text-white">{nodes.length}</span>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-400 whitespace-nowrap">Total Nodes</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 p-4 sm:p-8 rounded-[2rem] flex items-center gap-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[60px] -mr-16 -mt-16 group-hover:bg-indigo-500/10 transition-all" />
            <div className="flex items-center gap-3 sm:gap-6">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 shrink-0">
                <Database className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Server</span>
                <div className="flex items-center gap-2 sm:gap-4">
                  <div className="flex flex-col">
                    <span className="text-2xl sm:text-4xl font-bold tracking-tighter text-white leading-none">{serverStats?.total ?? 0}</span>
                    <span className="text-[7px] sm:text-[8px] text-slate-500 font-bold uppercase tracking-wider mt-1 whitespace-nowrap">Total</span>
                  </div>
                  <div className="h-6 sm:h-8 w-[1px] bg-slate-800" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      <span className="text-lg sm:text-xl font-bold tracking-tighter text-emerald-400 leading-none">{serverStats?.online ?? 0}</span>
                    </div>
                    <span className="text-[7px] sm:text-[8px] text-emerald-500/40 font-bold uppercase tracking-wider mt-1 whitespace-nowrap">Online</span>
                  </div>
                  <div className="h-6 sm:h-8 w-[1px] bg-slate-800" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]" />
                      <span className="text-lg sm:text-xl font-bold tracking-tighter text-rose-400 leading-none">{serverStats?.offline ?? 0}</span>
                    </div>
                    <span className="text-[7px] sm:text-[8px] text-rose-500/40 font-bold uppercase tracking-wider mt-1 whitespace-nowrap">Offline</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 p-5 sm:p-8 rounded-[2rem] flex items-center gap-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-[60px] -mr-16 -mt-16 group-hover:bg-emerald-500/10 transition-all" />
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-400 shrink-0">
                <Users className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-1">Community Growth</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-bold tracking-tighter text-white">{totalUsers}</span>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-400 whitespace-nowrap">Panel Users</span>
                </div>
              </div>
            </div>
          </div>

          <a 
            href="https://discord.com/invite/jyPz22PjEH" 
            target="_blank" 
            rel="noopener noreferrer"
            className="bg-slate-900/40 border border-slate-800 p-4 sm:p-8 rounded-[2rem] flex items-center gap-6 shadow-2xl relative overflow-hidden group cursor-pointer hover:border-indigo-500/30 transition-all"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[60px] -mr-16 -mt-16 group-hover:bg-indigo-500/10 transition-all" />
            <div className="flex items-center gap-3 sm:gap-6">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-[#5865F2]/10 border border-[#5865F2]/20 rounded-2xl flex items-center justify-center text-[#5865F2] shrink-0">
                <MessageCircle className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Discord Ecosystem</span>
                <div className="flex items-baseline gap-1.5 sm:gap-4 mb-2">
                  <div className="flex flex-col">
                    <span className="text-xl sm:text-2xl font-bold tracking-tighter text-white">{discordStats?.total ?? "..."}</span>
                    <span className="text-[8px] sm:text-[9px] text-slate-500 font-bold uppercase tracking-tighter whitespace-nowrap">Members</span>
                  </div>
                  <div className="h-6 w-[1px] bg-slate-800" />
                  <div className="flex flex-col">
                    <span className="text-xl sm:text-2xl font-bold tracking-tighter text-emerald-400">{discordStats?.online ?? "..."}</span>
                    <span className="text-[8px] sm:text-[9px] text-emerald-500/40 font-bold uppercase tracking-tighter whitespace-nowrap">Online</span>
                  </div>
                  <div className="h-6 w-[1px] bg-slate-800" />
                  <div className="flex flex-col">
                    <span className="text-xl sm:text-2xl font-bold tracking-tighter text-slate-400">{discordStats?.offline ?? "..."}</span>
                    <span className="text-[8px] sm:text-[9px] text-slate-600 font-bold uppercase tracking-tighter whitespace-nowrap">Offline</span>
                  </div>
                </div>
              </div>
            </div>
          </a>
        </section>


        {/* Platform Services */}
        {services.length > 0 && (
          <section className="mb-16">
            <div className="mb-8 flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold tracking-tight">Platform Control Plane</h2>
                <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Web Interfaces & Core Services</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {services.map(service => (
                <div 
                  key={service.url}
                  className="bg-slate-900/40 border border-slate-800 p-5 sm:p-6 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between hover:border-slate-700 transition-all shadow-xl group gap-4 sm:gap-0"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center border transition-colors shadow-lg shrink-0",
                      service.is_online 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                    )}>
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-slate-100 truncate">{service.name}</span>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <span className="text-[10px] font-mono text-slate-500 truncate max-w-[120px] sm:max-w-[150px]">{service.url}</span>
                        {service.is_online && (
                          <div className="flex items-center gap-2 bg-slate-950/50 px-2 py-0.5 rounded-md border border-slate-800/50">
                            <div className="flex items-center gap-1">
                              <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="text-[9px] text-emerald-500/80 font-black tracking-tight uppercase">
                                {service.uptime_percentage}% 
                              </span>
                            </div>
                            <div className="w-[1px] h-2 bg-slate-800" />
                            <span className="text-[9px] text-slate-400 font-mono font-bold">
                               {formatUptime(service.last_changed)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[9px] sm:text-[10px] font-black tracking-widest border",
                      service.is_online 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                    )}>
                      {service.is_online ? "Online" : "Offline"}
                    </span>
                    <a 
                      href={service.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="p-2 sm:p-2.5 rounded-xl border border-slate-800 bg-slate-900/40 hover:bg-slate-800 hover:text-white transition-all shadow-lg"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Node Infrastructure View */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-bold tracking-tight">Infrastructure Nodes</h2>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Real-time Performance Telemetry</p>
          </div>
          <div className="flex gap-2">
             <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                {nodes.length} Nodes Detected
             </div>
          </div>
        </div>

        <div className="overflow-hidden bg-slate-900/40 rounded-3xl border border-slate-800 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-slate-400 text-[10px] uppercase tracking-[0.2em] border-b border-slate-800 bg-slate-950/50">
                  <th className="px-8 py-5 font-bold">Node Identifier</th>
                  <th className="px-8 py-5 font-bold">Network Status</th>
                  <th className="px-8 py-5 font-bold text-center">Servers</th>
                  <th className="px-8 py-5 font-bold text-center">Ping</th>
                  <th className="px-8 py-5 font-bold text-center">Uptime</th>
                  <th className="px-8 py-5 font-bold text-center">RAM Usage</th>
                  <th className="px-8 py-5 font-bold text-center">Disk Usage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                <AnimatePresence mode="popLayout">
                  {nodes.map((node, index) => (
                    <NodeTableRow key={node.uuid} node={node} index={index} />
                  ))}
                </AnimatePresence>
                {nodes.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="px-8 py-20 text-center text-slate-500 italic font-medium">
                      No nodes discovered on the network.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="border-t border-slate-800 p-6 bg-slate-950/50 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">
              Live Monitor v1.2.4
            </span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-12 px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8 text-slate-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden">
               <img 
                src="https://raw.githubusercontent.com/Basanta667/HowtosetuppterodactylwingsForFree/refs/heads/main/FakeCloud2.png" 
                alt="FakeCloud Logo"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold tracking-tight text-slate-400">FakeCloud Status Page</span>
              <span className="text-[10px] text-slate-600 font-bold">Power by FakeCloud</span>
            </div>
          </div>
          <div className="flex items-center gap-10 text-[10px] uppercase tracking-[0.2em] font-black">
            <a href="#" className="hover:text-indigo-400 transition-colors">API Documentation</a>
            <a href="#" className="hover:text-indigo-400 transition-colors">Incident History</a>
            <a href="#" className="hover:text-indigo-400 transition-colors">Infrastructure Logs</a>
          </div>
          <div className="text-[10px] text-slate-600 font-bold uppercase tracking-widest text-center md:text-right">
            <div>Nodes Monitored: <span className="text-slate-400">{nodes.length}</span></div>
            <div className="mt-1 opacity-50">© {new Date().getFullYear()} FakeCloud. All rights reserved.</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

interface NodeRowProps {
  node: PteroNode;
  index: number;
}

const NodeTableRow: React.FC<NodeRowProps> = ({ node, index }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isOnline = node.is_online ?? false;
  const isMaintenance = node.maintenance_mode;
  const memoryUsedPercent = ((node.memory_allocated || 0) / (node.memory || 1)) * 100;
  const diskUsedPercent = ((node.disk_allocated || 0) / (node.disk || 1)) * 100;

  // Initial history data with load-style decimals
  const [history] = useState(() => ({
    ram: generateHistory(memoryUsedPercent / 100, 0.1),
    disk: generateHistory(diskUsedPercent / 100, 0.05),
    ping: generateHistory(node.ping || 50, 10)
  }));

  const currentRamLoad = (memoryUsedPercent / 100 + (Math.random() - 0.5) * 0.1).toFixed(2);
  const currentDiskLoad = (diskUsedPercent / 100 + (Math.random() - 0.5) * 0.05).toFixed(2);

  return (
    <>
      <motion.tr
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.05 }}
        className={cn(
          "hover:bg-slate-800/30 transition-colors group cursor-pointer border-l-2 border-transparent", 
          index % 2 === 0 ? "bg-slate-900/10" : "",
          isExpanded ? "bg-slate-800/50 border-l-indigo-500" : ""
        )}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <td className="px-8 py-6">
          <div className="flex flex-col gap-1">
            <div className="font-bold text-slate-100 tracking-tight flex items-center gap-2 text-base">
              {node.name}
              <span className={cn(
                "w-2 h-2 rounded-full",
                isOnline ? "bg-emerald-500 animate-pulse" : isMaintenance ? "bg-amber-500" : "bg-rose-500"
              )} title={isMaintenance ? "Maintenance" : isOnline ? "Online" : "Offline"} />
            </div>
            <div className="flex flex-col">
              <div className="text-[10px] text-slate-500 font-mono flex items-center gap-2">
                <Globe className="w-3 h-3" />
                {node.fqdn}
              </div>
            </div>
          </div>
        </td>
        <td className="px-8 py-6">
          <div className="flex flex-col gap-1">
            <span className={cn(
              "inline-flex items-center justify-center px-6 py-1.5 rounded-full text-[10px] font-black tracking-widest border min-w-[110px]",
              isOnline 
                ? "bg-emerald-500/5 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_-3px_rgba(16,185,129,0.1)]" 
                : isMaintenance 
                  ? "bg-amber-500/5 text-amber-500 border-amber-500/20 shadow-[0_0_15px_-3px_rgba(245,158,11,0.1)]" 
                  : "bg-rose-500/5 text-rose-500 border-rose-500/20 shadow-[0_0_15px_-3px_rgba(244,63,94,0.1)]"
            )}>
              {isMaintenance ? "Maintenance" : isOnline ? "Online" : "Offline"}
            </span>
          </div>
        </td>
        <td className="px-8 py-6">
          <div className="flex flex-col items-center gap-1 text-center font-mono">
            <span className={cn(
              "text-lg font-black",
              isOnline ? "text-indigo-400" : "text-slate-600"
            )}>
              {node.server_count || 0} <span className="text-slate-600 text-sm mx-0.5">/</span> {node.allocations?.total || 0}
            </span>
            <span className="text-[8px] uppercase text-slate-500 tracking-widest font-bold">Instances</span>
          </div>
        </td>
        <td className="px-8 py-6">
          <div className="flex flex-col items-center gap-1 text-center font-mono">
            <span className={cn(
              "text-base font-black",
              isOnline ? (node.ping && node.ping < 100 ? "text-emerald-400" : "text-amber-400") : "text-slate-600"
            )}>
              {isOnline ? `${node.ping}ms` : "---" }
            </span>
            <span className="text-[8px] uppercase text-slate-500 tracking-widest font-bold">Latency</span>
          </div>
        </td>
        <td className="px-8 py-6">
          <div className="flex flex-col items-center gap-1 text-center">
            <div className="flex items-center gap-1.5">
              <span className={cn(
                "text-base font-mono font-black",
                isOnline ? "text-indigo-400" : "text-slate-600"
              )}>
                {isOnline ? `${node.uptime_percentage}%` : "---"}
              </span>
            </div>
            {node.last_changed && (
              <div className="mt-1 px-2 py-0.5 rounded bg-slate-950/50 border border-slate-800/50">
                <span className="text-[8px] text-indigo-300 font-mono font-bold uppercase whitespace-nowrap">
                  {isOnline ? "UP" : "DOWN"}: {formatUptime(node.last_changed)}
                </span>
              </div>
            )}
          </div>
        </td>
        <td className="px-6 py-6">
          <div className={cn(
            "flex flex-col p-4 rounded-xl border transition-all shadow-lg min-w-[170px]",
            !isOnline ? "bg-rose-500/10 border-rose-500/30" : 
            isMaintenance ? "bg-amber-500/10 border-amber-500/30" :
            memoryUsedPercent > 80 ? "bg-rose-500/20 border-rose-500/40" : "bg-emerald-500/10 border-emerald-500/20"
          )}>
            <div className="flex items-center justify-between mb-2">
              <span className={cn(
                "text-[8px] font-black uppercase tracking-widest",
                !isOnline ? "text-rose-400" : isMaintenance ? "text-amber-400" : "text-emerald-400"
              )}>Memory Allocated</span>
              <Cpu className={cn("w-3.5 h-3.5", !isOnline ? "text-rose-400" : isMaintenance ? "text-amber-400" : "text-emerald-400")} />
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="text-base font-mono font-black text-white">{node.memory_allocated?.toLocaleString()}</span>
              <span className="text-[10px] font-mono text-slate-400">/ {node.memory?.toLocaleString()} MiB</span>
            </div>
            <div className="w-full bg-slate-950/80 h-2 rounded-full overflow-hidden border border-white/5 shadow-inner">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(memoryUsedPercent, 100)}%` }}
                className={cn(
                  "h-full transition-all duration-1000", 
                  !isOnline ? "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" : 
                  isMaintenance ? "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" : 
                  (memoryUsedPercent > 80 ? "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" : "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]")
                )} 
              />
            </div>
          </div>
        </td>
        <td className="px-6 py-6">
          <div className={cn(
            "flex flex-col p-4 rounded-xl border transition-all shadow-lg min-w-[170px]",
            !isOnline ? "bg-rose-500/10 border-rose-500/30" : 
            isMaintenance ? "bg-amber-500/10 border-amber-500/30" :
            diskUsedPercent > 85 ? "bg-rose-500/20 border-rose-500/40" : "bg-indigo-500/10 border-indigo-500/20"
          )}>
            <div className="flex items-center justify-between mb-2">
              <span className={cn(
                "text-[8px] font-black uppercase tracking-widest",
                !isOnline ? "text-rose-400" : isMaintenance ? "text-amber-400" : "text-indigo-400"
              )}>Disk Space Allocated</span>
              <HardDrive className={cn("w-3.5 h-3.5", !isOnline ? "text-rose-400" : isMaintenance ? "text-amber-400" : "text-indigo-400")} />
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="text-base font-mono font-black text-white">{node.disk_allocated?.toLocaleString()}</span>
              <span className="text-[10px] font-mono text-slate-400">/ {node.disk?.toLocaleString()} MiB</span>
            </div>
            <div className="w-full bg-slate-950/80 h-2 rounded-full overflow-hidden border border-white/5 shadow-inner">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(diskUsedPercent, 100)}%` }}
                className={cn(
                  "h-full transition-all duration-1000", 
                  !isOnline ? "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" : 
                  isMaintenance ? "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" : 
                  (diskUsedPercent > 85 ? "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" : "bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]")
                )} 
              />
            </div>
          </div>
        </td>
      </motion.tr>

      <AnimatePresence>
        {isExpanded && (
          <motion.tr
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-slate-900/60"
          >
            <td colSpan={7} className="px-8 py-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* RAM Chart */}
                <div className="bg-slate-950/80 border border-slate-800 p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-[60px] -mr-16 -mt-16 group-hover:bg-emerald-500/10 transition-all" />
                  <div className="flex items-center justify-between mb-6 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-black uppercase tracking-widest text-slate-400">Memory Utilization</span>
                        <div className="flex items-center gap-2">
                           <span className="text-[11px] font-mono text-emerald-500 font-bold">System Load Index:</span>
                           <span className="text-sm font-mono text-emerald-500 font-black bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">{currentRamLoad}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-2xl font-mono font-black text-emerald-400">{memoryUsedPercent.toFixed(2)}%</span>
                    </div>
                  </div>
                  <div className="h-48 w-full relative z-10">
                    <ResponsiveContainer width="100%" height="100%">                        <AreaChart data={history.ram}>
                        <defs>
                          <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={[0, 'auto']} />
                        <Area 
                          type="monotone" 
                          dataKey="value" 
                          stroke="#10b981" 
                          fillOpacity={1} 
                          fill="url(#colorRam)" 
                          strokeWidth={2} 
                          isAnimationActive={false}
                          dot={false}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                          itemStyle={{ color: '#10b981' }}
                          labelStyle={{ display: 'none' }}
                          formatter={(val: number) => [val.toFixed(2), "Load"]}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Disk Chart */}
                <div className="bg-slate-950/80 border border-slate-800 p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 blur-[80px] -mr-24 -mt-24 group-hover:bg-indigo-500/10 transition-all" />
                  <div className="flex items-center justify-between mb-6 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                        <HardDrive className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-black uppercase tracking-widest text-slate-400">Storage Throughput</span>
                        <div className="flex items-center gap-2">
                           <span className="text-[11px] font-mono text-indigo-500 font-bold">I/O Load:</span>
                           <span className="text-sm font-mono text-indigo-500 font-black bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{currentDiskLoad}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-2xl font-mono font-black text-indigo-400">{diskUsedPercent.toFixed(2)}%</span>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Utilization</span>
                    </div>
                  </div>
                  <div className="h-48 w-full relative z-10">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={history.disk}>
                        <defs>
                          <linearGradient id="colorDisk" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={[0, 'auto']} />
                        <Area 
                          type="monotone" 
                          dataKey="value" 
                          stroke="#6366f1" 
                          fillOpacity={1} 
                          fill="url(#colorDisk)" 
                          strokeWidth={2} 
                          isAnimationActive={false}
                          dot={false}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                          itemStyle={{ color: '#6366f1' }}
                          labelStyle={{ display: 'none' }}
                          formatter={(val: number) => [val.toFixed(2), "I/O"]}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Network Chart */}
                <div className="bg-slate-950/80 border border-slate-800 p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 blur-[80px] -mr-24 -mt-24 group-hover:bg-amber-500/10 transition-all" />
                  <div className="flex items-center justify-between mb-6 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 border border-amber-500/20">
                        <Database className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-black uppercase tracking-widest text-slate-400">Network Performance</span>
                        <div className="flex items-center gap-2">
                           <span className="text-[11px] font-mono text-amber-500 font-bold">Latency:</span>
                           <span className="text-sm font-mono text-amber-500 font-black bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">{(node.ping || 0).toFixed(2)}ms</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-2xl font-mono font-black text-amber-400">{node.ping}ms</span>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">RTT Delay</span>
                    </div>
                  </div>
                  <div className="h-48 w-full relative z-10">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={history.ping}>
                        <defs>
                          <linearGradient id="colorPing" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={[0, 'auto']} />
                        <Area 
                          type="monotone" 
                          dataKey="value" 
                          stroke="#f59e0b" 
                          fillOpacity={1} 
                          fill="url(#colorPing)" 
                          strokeWidth={2} 
                          isAnimationActive={false}
                          dot={false}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                          itemStyle={{ color: '#f59e0b' }}
                          labelStyle={{ display: 'none' }}
                          formatter={(val: number) => [`${val.toFixed(2)}ms`, "Latency"]}
                        />
                      </AreaChart>
                      </ResponsiveContainer>
                  </div>
                </div>


              </div>
            </td>
          </motion.tr>
        )}
      </AnimatePresence>
    </>
  );
};
