"use client";

import { useEffect, useState, useCallback } from "react";
import {
  getDetections,
  resetDetections,
  testTrigger,
  getToken,
  API_BASE,
  type Detection,
} from "../../lib/api";
import {
  Search,
  RotateCcw,
  Zap,
  ShieldCheck,
  AlertCircle,
  FileImage,
  X,
  Gauge,
  Video,
  ListRestart,
} from "lucide-react";

export default function DetectionsPage() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);

  // Manual Trigger controls
  const [testDb, setTestDb] = useState(102.5);
  const [isTriggering, setIsTriggering] = useState(false);
  const [triggerStatus, setTriggerStatus] = useState<string | null>(null);

  // Database actions
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const token = getToken();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const dList = await getDetections(100);
      setDetections(dList);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Trigger test alert
  const handleTestTrigger = async () => {
    setIsTriggering(true);
    setTriggerStatus(null);
    try {
      await testTrigger(testDb);
      setTriggerStatus("Successfully simulated acoustic noise event!");
      setTimeout(() => setTriggerStatus(null), 4000);
      // Reload lists a bit later
      setTimeout(loadData, 1000);
    } catch (err) {
      console.error("Test trigger failed", err);
      setTriggerStatus("Failed to send simulation request.");
    } finally {
      setIsTriggering(false);
    }
  };

  // Reset database history
  const handleResetData = async () => {
    setIsResetting(true);
    try {
      await resetDetections();
      setDetections([]);
      setShowResetConfirm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsResetting(false);
    }
  };

  // Filter list
  const filteredDetections = detections.filter((d) => {
    const term = search.toLowerCase();
    const plate = d.plate_number ? d.plate_number.toLowerCase() : "";
    const name = d.class_name ? d.class_name.toLowerCase() : "";
    return plate.includes(term) || name.includes(term) || String(d.track_id).includes(term);
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Vehicle Detections</h1>
          <p className="text-sm text-muted-foreground">Historical records of license plates scanned by the visual AI engine</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {detections.length > 0 && (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-muted/65 hover:bg-muted border border-border rounded-xl text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              <ListRestart className="w-4 h-4 text-muted-foreground" />
              <span>Reset Detections</span>
            </button>
          )}
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 hover:border-primary/30 rounded-xl text-xs font-semibold tracking-wide transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reload Logs</span>
          </button>
        </div>
      </div>

      {/* Control center widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Test Trigger Card */}
        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm space-y-4 lg:col-span-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Test Snapshot Trigger</h3>
              <p className="text-[11px] text-muted-foreground">Simulate camera capture at custom volume</p>
            </div>
          </div>
          
          <div className="space-y-4 pt-1.5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-muted-foreground">
                <span>SIMULATED AMPLITUDE</span>
                <span className="text-primary">{testDb.toFixed(1)} dB</span>
              </div>
              <input
                type="range"
                min="70"
                max="120"
                step="0.5"
                value={testDb}
                onChange={(e) => setTestDb(parseFloat(e.target.value))}
                className="w-full h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground font-semibold">
                <span>70 dB</span>
                <span>120 dB</span>
              </div>
            </div>

            {triggerStatus && (
              <p className="text-xs text-primary font-medium animate-in fade-in pl-0.5">
                {triggerStatus}
              </p>
            )}

            <button
              onClick={handleTestTrigger}
              disabled={isTriggering}
              className="w-full py-2.5 bg-primary hover:bg-primary/95 text-primary-foreground font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isTriggering ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-primary-foreground" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Sending Trigger...</span>
                </>
              ) : (
                <>
                  <Video className="w-4 h-4" />
                  <span>Simulate Capture Signal</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search Panel */}
        <div className="bg-card border border-border p-5 rounded-2xl shadow-sm flex flex-col justify-between lg:col-span-2 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Search Scanner Records</h3>
            <p className="text-[11px] text-muted-foreground">Filter detection events by license number, track sequence, or vehicle class name</p>
          </div>
          
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search plate code (e.g. ABC 123) or class..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border focus:border-primary/50 focus:ring-1 focus:ring-primary/50 rounded-xl text-foreground text-sm placeholder:text-muted-foreground/60 outline-none transition-all"
            />
          </div>
        </div>
      </div>

      {/* Main Table grid */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-card/60 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                <th className="py-4 px-5">Plate Crop</th>
                <th className="py-4 px-5">Plate Number</th>
                <th className="py-4 px-5">Vehicle Class</th>
                <th className="py-4 px-5">Track Sequence</th>
                <th className="py-4 px-5">Scanned Date</th>
                <th className="py-4 px-5 text-right">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 text-sm font-semibold text-foreground">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-muted-foreground font-semibold">
                    <div className="inline-flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Pulling databases...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredDetections.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-muted-foreground font-medium select-none">
                    No matching scanner logs found.
                  </td>
                </tr>
              ) : (
                filteredDetections.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/15 transition-colors">
                    
                    {/* Crop thumbnail */}
                    <td className="py-3 px-5">
                      {d.image_path ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`${API_BASE}/captures/${d.image_path.split('/').pop()}?token=${token}`}
                          alt="Plate crop"
                          onClick={() => setActivePhoto(`${API_BASE}/captures/${d.image_path?.split('/').pop()}?token=${token}`)}
                          className="w-14 h-9 object-cover rounded-lg border border-border cursor-zoom-in hover:opacity-85 transition-opacity"
                        />
                      ) : (
                        <div className="w-14 h-9 bg-muted flex items-center justify-center rounded-lg text-[9px] text-muted-foreground/60 border border-border/80">
                          None
                        </div>
                      )}
                    </td>

                    {/* Plate ID */}
                    <td className="py-3 px-5">
                      <span className="font-mono text-xs font-black bg-muted border border-border px-2 py-0.5 rounded text-foreground uppercase tracking-wide">
                        {d.plate_number || "UNKNOWN"}
                      </span>
                    </td>

                    {/* Class */}
                    <td className="py-3 px-5">
                      <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                        {d.class_name}
                      </span>
                    </td>

                    {/* Track ID */}
                    <td className="py-3 px-5">
                      <span className="text-xs text-muted-foreground">
                        #{d.track_id}
                      </span>
                    </td>

                    {/* Scanned Date */}
                    <td className="py-3 px-5">
                      <span className="text-xs text-muted-foreground/80">
                        {new Date(d.timestamp).toLocaleString()}
                      </span>
                    </td>

                    {/* Confidence */}
                    <td className="py-3 px-5 text-right">
                      <span className="text-xs text-primary font-bold">
                        {(d.confidence * 100).toFixed(0)}%
                      </span>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── PHOTO INSPECTOR OVERLAY ── */}
      {activePhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-w-4xl w-full bg-card border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setActivePhoto(null)}
              className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-black/80 rounded-xl text-white z-10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative aspect-video w-full bg-black flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto}
                alt="Enlarged crop snap"
                className="max-h-[80vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── RESET HISTORY CONFIRM MODAL ── */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-card border border-border max-w-md w-full p-6 rounded-2xl shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-xl bg-destructive/15 border border-destructive/20 flex items-center justify-center text-destructive">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Clear Plate Scanning Logs</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Are you sure you want to flush all vehicle detection logs from database storage? Active track IDs will also be reset.
              </p>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                disabled={isResetting}
                className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-xl text-xs cursor-pointer"
              >
                Keep Logs
              </button>
              <button
                onClick={handleResetData}
                disabled={isResetting}
                className="px-4 py-2 bg-destructive hover:bg-destructive/90 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isResetting && <span className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full" />}
                <span>Clear All Logs</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
