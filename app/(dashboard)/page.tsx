"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import {
  getStats,
  getSystemStatus,
  createWebSocket,
  getToken,
  API_BASE,
  type Stats,
  type SystemStatus,
} from "../lib/api";
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle,
  Clock,
  Database,
  Eye,
  Radio,
  Server,
  Zap,
} from "lucide-react";

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [liveDb, setLiveDb] = useState(0);
  const [dbThreshold, setDbThreshold] = useState(99);
  const [rtspConnected, setRtspConnected] = useState(false);
  const [websocketConnected, setWebsocketConnected] = useState(false);
  
  // Real-time feeds
  const [recentDetections, setRecentDetections] = useState<any[]>([]);
  const [recentViolations, setRecentViolations] = useState<any[]>([]);
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const token = getToken();

  // Waveform state
  const latestWaveformRef = useRef<number[]>([]);

  // Fetch initial data
  const fetchInitialData = useCallback(async () => {
    try {
      const s = await getStats();
      setStats(s);
      const sys = await getSystemStatus();
      setSystemStatus(sys);
      setRtspConnected(sys.rtsp_connected);
      setDbThreshold(sys.threshold_db);
    } catch (err) {
      console.error("Failed to load initial metrics", err);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
    const interval = setInterval(fetchInitialData, 10000);
    return () => clearInterval(interval);
  }, [fetchInitialData]);

  // Connect WebSocket for live events
  useEffect(() => {
    let ws: WebSocket;
    try {
      ws = createWebSocket((msg: any) => {
        if (msg.event === "db_update") {
          setLiveDb(msg.value);
          setRtspConnected(msg.rtsp_connected);
          setDbThreshold(msg.threshold_db);
          if (msg.waveform) {
            latestWaveformRef.current = msg.waveform;
          }
        } else if (msg.event === "new_detection") {
          setRecentDetections((prev) => [msg.data, ...prev.slice(0, 7)]);
          setStats((prev) => prev ? { ...prev, detections: prev.detections + 1 } : null);
        } else if (msg.event === "new_violation") {
          setRecentViolations((prev) => [msg.data, ...prev.slice(0, 4)]);
          setStats((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              total: prev.total + 1,
              pending: prev.pending + 1,
            };
          });
        }
      });

      ws.onopen = () => setWebsocketConnected(true);
      ws.onclose = () => setWebsocketConnected(false);
      ws.onerror = () => setWebsocketConnected(false);
      websocketRef.current = ws;
    } catch (err) {
      console.error("WebSocket init failed", err);
    }

    return () => {
      if (websocketRef.current) {
        websocketRef.current.close();
      }
    };
  }, []);

  // Draw smooth oscilloscope style waveform
  useEffect(() => {
    let animationId: number;
    
    const drawWaveform = () => {
      animationId = requestAnimationFrame(drawWaveform);
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      
      // Clear background
      ctx.fillStyle = "rgba(10, 10, 10, 0.4)";
      ctx.fillRect(0, 0, w, h);

      // Subtle horizontal center baseline
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const wave = latestWaveformRef.current;
      if (!wave || wave.length === 0) return;

      // Draw oscilloscope wave
      ctx.beginPath();
      ctx.lineWidth = 1.8;
      
      // Change color based on current volume level
      const volumeRatio = liveDb / dbThreshold;
      if (liveDb >= dbThreshold) {
        ctx.strokeStyle = "rgba(239, 68, 68, 0.85)"; // Red alert
        ctx.shadowColor = "rgba(239, 68, 68, 0.5)";
        ctx.shadowBlur = 8;
      } else if (volumeRatio > 0.8) {
        ctx.strokeStyle = "rgba(245, 158, 11, 0.8)"; // Amber warning
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = "var(--color-primary)"; // Theme color
        ctx.shadowBlur = 0;
      }

      const step = w / wave.length;
      for (let i = 0; i < wave.length; i++) {
        // Wave data is usually float -1.0 to 1.0. Scale to canvas height
        const val = wave[i] * (h * 0.4);
        const x = i * step;
        const y = h / 2 + val;
        
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    drawWaveform();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [liveDb, dbThreshold]);

  // Audio bar ratio
  const dbPercentage = Math.min(100, Math.max(0, (liveDb / 120) * 100));
  const isAlarm = liveDb >= dbThreshold;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* ── TOP SECTION: WELCOME & CONNECTIVITY STATUS ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Overview Dashboard</h1>
          <p className="text-sm text-muted-foreground">Real-time surveillance feeds and acoustic violation indicators</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            websocketConnected 
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
              : "bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse"
          }`}>
            <Radio className="w-3.5 h-3.5" />
            <span>Live Sync: {websocketConnected ? "ON" : "OFF"}</span>
          </span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            rtspConnected 
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
              : "bg-rose-500/10 text-rose-400 border-rose-500/20"
          }`}>
            <Camera className="w-3.5 h-3.5" />
            <span>Camera: {rtspConnected ? "CONNECTED" : "DISCONNECTED"}</span>
          </span>
        </div>
      </div>

      {/* ── STATS CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Plates Detections */}
        <div className="bg-card border border-border p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full pointer-events-none group-hover:bg-primary/10 transition-colors" />
          <div className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">Total Plates Detections</div>
          <div className="text-3xl font-black mt-2 tracking-tight">
            {stats ? stats.detections : "—"}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-2">
            <Database className="w-3.5 h-3.5 text-primary" />
            <span>Database entries count</span>
          </div>
        </div>

        {/* Pending Citations */}
        <div className="bg-card border border-border p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-bl-full pointer-events-none" />
          <div className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">Pending Citations</div>
          <div className="text-3xl font-black mt-2 tracking-tight text-amber-400">
            {stats ? stats.pending : "—"}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-2">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Awaiting manual review</span>
          </div>
        </div>

        {/* Cited Violations */}
        <div className="bg-card border border-border p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full pointer-events-none" />
          <div className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">Cited Violations</div>
          <div className="text-3xl font-black mt-2 tracking-tight text-emerald-400">
            {stats ? stats.cited : "—"}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-2">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            <span>Tickets issued in system</span>
          </div>
        </div>

        {/* Average Noise level */}
        <div className="bg-card border border-border p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-bl-full pointer-events-none" />
          <div className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">Avg Decibel Violations</div>
          <div className="text-3xl font-black mt-2 tracking-tight text-rose-400">
            {stats ? `${stats.avg_decibel} dB` : "—"}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-2">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>Threshold is set to {dbThreshold} dB</span>
          </div>
        </div>
      </div>

      {/* ── MAIN FEEDS: VIDEO & SOUND LEVEL MONITOR ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Live Camera Feed & Audio Gauge */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Camera Frame */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm relative group">
            <div className="p-4 border-b border-border bg-card/50 flex items-center justify-between">
              <span className="text-sm font-semibold tracking-wide flex items-center gap-2">
                <Camera className="w-4 h-4 text-primary" />
                <span>Live Video Surveillance Stream</span>
              </span>
              {rtspConnected ? (
                <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>LIVE</span>
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">OFFLINE</span>
              )}
            </div>
            
            {/* Embedded Live MJPEG Image */}
            <div className="relative aspect-video w-full bg-black/90 flex items-center justify-center">
              {rtspConnected && token ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${API_BASE}/api/video_feed?token=${token}`}
                  alt="Live ANPR Stream"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2.5 text-muted-foreground/60 select-none">
                  <Camera className="w-12 h-12 stroke-[1.2] animate-pulse text-muted-foreground/40" />
                  <span className="text-sm">Video Feed Offline</span>
                </div>
              )}
            </div>
          </div>

          {/* Sound Level Audio Dashboard */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  <span>Acoustic Amplitude Detector</span>
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">Captures high decibel sound trigger events</p>
              </div>
              <div className="text-right">
                <span className={`text-2xl font-black tracking-tighter ${isAlarm ? "text-rose-500" : "text-foreground"}`}>
                  {liveDb.toFixed(1)} <span className="text-xs font-medium text-muted-foreground">dB</span>
                </span>
              </div>
            </div>

            {/* Visualizer Bar Gauge */}
            <div className="w-full h-3 bg-muted/50 rounded-full overflow-hidden relative">
              {/* Threshold indicator line overlay */}
              <div 
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500/80 z-10"
                style={{ left: `${(dbThreshold / 120) * 100}%` }}
                title={`Threshold: ${dbThreshold} dB`}
              />
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  isAlarm 
                    ? "bg-rose-500 shadow-md shadow-rose-500/50" 
                    : liveDb / dbThreshold > 0.8
                    ? "bg-amber-500"
                    : "bg-primary"
                }`}
                style={{ width: `${dbPercentage}%` }}
              />
            </div>
            
            <div className="flex justify-between text-[10px] text-muted-foreground font-semibold uppercase px-0.5">
              <span>20 dB</span>
              <span style={{ marginLeft: `${(dbThreshold / 120) * 100 - 8}%` }} className="text-rose-500">
                Limit ({dbThreshold} dB)
              </span>
              <span>120 dB</span>
            </div>

            {/* Waveform Canvas */}
            <div className="border border-border/80 rounded-xl overflow-hidden bg-black/50">
              <canvas 
                ref={canvasRef} 
                width={600} 
                height={80} 
                className="w-full h-[80px] block"
              />
            </div>
          </div>
        </div>

        {/* Live Detections Feed Sidebar */}
        <div className="bg-card border border-border rounded-2xl shadow-sm flex flex-col max-h-[640px]">
          <div className="p-4 border-b border-border bg-card/50 flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wide flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              <span>Real-time Detections</span>
            </h3>
            <span className="text-[10px] bg-primary/10 border border-primary/20 text-primary px-2 py-0.5 rounded-full font-bold">
              WS STREAM
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {recentDetections.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-20 text-muted-foreground/60 select-none text-center">
                <Database className="w-8 h-8 stroke-[1.2] mb-2 text-muted-foreground/40" />
                <p className="text-xs">No active plates scanned</p>
                <p className="text-[10px] text-muted-foreground/40 mt-0.5">Scanned plates appear here instantly</p>
              </div>
            ) : (
              recentDetections.map((det, idx) => (
                <div 
                  key={det.id || idx}
                  className="flex items-center gap-3.5 p-3 rounded-xl bg-background border border-border/60 hover:border-border transition-all animate-in fade-in slide-in-from-bottom-2 duration-200"
                >
                  {det.image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={`${API_BASE}/captures/${det.image_path.split('/').pop()}?token=${token}`}
                      alt="Crop" 
                      className="w-12 h-12 object-cover rounded-lg border border-border/80"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-muted flex items-center justify-center rounded-lg text-[10px] text-muted-foreground border border-border/80">
                      Crop
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold bg-muted/65 px-2 py-0.5 border border-border rounded text-foreground">
                        {det.plate_number || "UNKNOWN"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(det.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-muted-foreground">
                      <span>Track: #{det.track_id}</span>
                      <span className="font-semibold text-primary">Conf: {(det.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
      {/* ── BOTTOM SECTION: LATEST NOISE VIOLATIONS ── */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-semibold tracking-wide flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <span>Latest Sound Violations</span>
        </h3>
        
        {recentViolations.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground/60 bg-background/50 border border-dashed border-border rounded-xl select-none">
            No noise violation events recorded in this session.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentViolations.map((v, idx) => (
              <div 
                key={v.id || idx}
                className="bg-background border border-border rounded-xl p-3.5 space-y-3.5 hover:border-primary/50 transition-all animate-in zoom-in-95 duration-200"
              >
                <div className="relative aspect-video w-full bg-black rounded-lg overflow-hidden border border-border/60">
                  {v.image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${API_BASE}/captures/${v.image_path.split('/').pop()}?token=${token}`}
                      alt="Violation Snapshot"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                      No capture
                    </div>
                  )}
                  <div className="absolute top-2 left-2 bg-rose-600/90 text-white font-bold text-xs px-2 py-0.5 rounded shadow">
                    {v.decibel_level.toFixed(1)} dB
                  </div>
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold tracking-wide">
                      {v.plate_number || "PLATE NOT SCAN"}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Location: {v.location}</span>
                    <span className="text-amber-500 font-semibold uppercase text-[10px]">
                      {v.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
    </div>
  );
}
