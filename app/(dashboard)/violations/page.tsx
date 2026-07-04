"use client";

import { useEffect, useState, useCallback } from "react";
import {
  getViolations,
  updateViolationStatus,
  clearViolations,
  getToken,
  API_BASE,
  type Violation,
} from "../../lib/api";
import {
  Search,
  SlidersHorizontal,
  Trash2,
  AlertTriangle,
  X,
  FileImage,
  MessageSquare,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
  CheckCircle,
} from "lucide-react";

export default function ViolationsPage() {
  const [violations, setViolations] = useState<Violation[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  
  // Note/Status updating states
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Confirm delete clear
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const token = getToken();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const vList = await getViolations(100);
      setViolations(vList);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle inline update
  const handleUpdate = async (id: number) => {
    setIsUpdating(true);
    try {
      await updateViolationStatus(id, editStatus, editNotes);
      setEditingId(null);
      // Reload violations to get updated state
      await loadData();
    } catch (err) {
      console.error("Failed to update status", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const startEdit = (v: Violation) => {
    setEditingId(v.id);
    setEditStatus(v.status);
    setEditNotes(v.notes || "");
  };

  // Handle clearing violations
  const handleClearAll = async () => {
    setIsClearing(true);
    try {
      await clearViolations();
      setViolations([]);
      setShowClearConfirm(false);
    } catch (err) {
      console.error("Failed to clear logs", err);
    } finally {
      setIsClearing(false);
    }
  };

  // Filter logic
  const filteredViolations = violations.filter((v) => {
    const matchesSearch = v.plate_number
      ? v.plate_number.toLowerCase().includes(search.toLowerCase())
      : search === "" || "unknown".includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Violations Log</h1>
          <p className="text-sm text-muted-foreground">Manage and audit vehicles violating acoustic sound thresholds</p>
        </div>
        <div>
          {violations.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-destructive/10 hover:bg-destructive/15 text-destructive border border-destructive/20 hover:border-destructive/30 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Violations Log</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-card border border-border p-4.5 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
        
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search by license plate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-background border border-border focus:border-primary/50 focus:ring-1 focus:ring-primary/50 rounded-xl text-foreground text-sm placeholder:text-muted-foreground/60 outline-none transition-all"
          />
        </div>

        {/* Tab Filters */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold mr-1.5 uppercase tracking-wide">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
          </div>
          {["all", "pending", "cited", "dismissed"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4.5 py-2.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer border ${
                statusFilter === status
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background text-muted-foreground border-border hover:text-foreground hover:bg-muted/40"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Violations Display */}
      {isLoading ? (
        <div className="py-24 text-center text-sm text-muted-foreground/80 flex items-center justify-center gap-3">
          <svg className="animate-spin h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Loading acoustic violations...</span>
        </div>
      ) : filteredViolations.length === 0 ? (
        <div className="py-20 bg-card border border-border rounded-2xl flex flex-col items-center justify-center text-center p-8 shadow-sm">
          <AlertTriangle className="w-10 h-10 stroke-[1.2] text-muted-foreground/50 mb-3" />
          <h3 className="font-semibold text-foreground">No violations found</h3>
          <p className="text-xs text-muted-foreground max-w-xs mt-1.5">
            There are no logs matching your current search queries or filter selections.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredViolations.map((v) => {
            const isEditing = editingId === v.id;
            
            return (
              <div 
                key={v.id}
                className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col shadow-sm hover:border-border-hover transition-all"
              >
                {/* Snapshot Image Container */}
                <div className="relative aspect-video w-full bg-black/90 group select-none">
                  {v.image_path ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`${API_BASE}/captures/${v.image_path.split('/').pop()}?token=${token}`}
                        alt="Scanned Violation Crop"
                        className="w-full h-full object-cover transition-all group-hover:opacity-90"
                      />
                      <button
                        onClick={() => setActivePhoto(`${API_BASE}/captures/${v.image_path?.split('/').pop()}?token=${token}`)}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5 cursor-pointer backdrop-blur-[1px]"
                      >
                        <FileImage className="w-4 h-4" />
                        <span>Inspect Capture</span>
                      </button>
                    </>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-muted-foreground/60 select-none">
                      No capture recorded
                    </div>
                  )}

                  {/* Decibel tag overlay */}
                  <div className="absolute top-3.5 left-3.5 bg-rose-600 font-black text-xs text-white px-2.5 py-1 rounded-lg shadow-lg flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{v.decibel_level.toFixed(1)} dB</span>
                  </div>

                  {/* Status overlay badge */}
                  <div className={`absolute top-3.5 right-3.5 text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg shadow-lg tracking-wider border ${
                    v.status === "cited"
                      ? "bg-emerald-500/90 text-white border-emerald-500/20"
                      : v.status === "dismissed"
                      ? "bg-zinc-600/90 text-zinc-200 border-zinc-500/20"
                      : "bg-amber-500/90 text-black border-amber-500/20"
                  }`}>
                    {v.status}
                  </div>
                </div>

                {/* Details Panel */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3.5">
                    {/* Plate ID */}
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-base font-black bg-background border border-border/80 px-3 py-1 rounded-lg text-foreground tracking-wide">
                        {v.plate_number || "UNKNOWN"}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-semibold">
                        ID: #{v.id}
                      </span>
                    </div>

                    {/* Meta info columns */}
                    <div className="space-y-1.5 text-xs text-muted-foreground font-semibold">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 shrink-0 text-muted-foreground/75" />
                        <span>{new Date(v.timestamp).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 shrink-0 text-muted-foreground/75" />
                        <span>Location: {v.location}</span>
                      </div>
                    </div>
                    
                    {/* Notes Box */}
                    <div className="text-xs border-t border-border/55 pt-3.5">
                      <div className="flex items-center gap-1.5 text-muted-foreground font-bold mb-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Notes</span>
                      </div>
                      <p className="text-muted-foreground/90 italic pl-0.5">
                        {v.notes || "No log notes added."}
                      </p>
                    </div>
                  </div>

                  {/* Actions / Editing buttons */}
                  <div className="pt-2">
                    {isEditing ? (
                      <div className="p-3 bg-background border border-border rounded-xl space-y-3">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">
                            Status
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                            className="w-full bg-card border border-border rounded-lg text-xs py-1.5 px-2 text-foreground outline-none focus:border-primary"
                          >
                            <option value="pending">Pending</option>
                            <option value="cited">Cited</option>
                            <option value="dismissed">Dismissed</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">
                            Notes
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Add action notes..."
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            className="w-full bg-card border border-border rounded-lg text-xs p-2 text-foreground outline-none resize-none placeholder:text-muted-foreground/50"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setEditingId(null)}
                            disabled={isUpdating}
                            className="px-2.5 py-1.5 bg-muted hover:bg-muted/75 text-foreground rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleUpdate(v.id)}
                            disabled={isUpdating}
                            className="px-3 py-1.5 bg-primary hover:bg-primary/95 text-primary-foreground rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            {isUpdating && <span className="animate-spin w-3 h-3 border-2 border-primary-foreground border-t-transparent rounded-full" />}
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => startEdit(v)}
                        className="w-full py-2 bg-muted/50 hover:bg-muted border border-border hover:border-border-hover text-foreground font-semibold rounded-xl text-xs transition-colors cursor-pointer text-center block"
                      >
                        Edit Status & Notes
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── PHOTO INSPECTOR MODAL ── */}
      {activePhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-w-4xl w-full bg-card border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col">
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
                alt="Enlarged surveillance snap"
                className="max-h-[80vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── DANGER LOG CLEAR CONFIRM MODAL ── */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-card border border-border max-w-md w-full p-6 rounded-2xl shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-xl bg-destructive/15 border border-destructive/20 flex items-center justify-center text-destructive">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Confirm Database Deletion</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                Are you sure you want to delete all acoustic sound violations and their respective image snapshot files from local storage? This action is permanent and cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                disabled={isClearing}
                className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-xl text-xs cursor-pointer"
              >
                Keep Log
              </button>
              <button
                onClick={handleClearAll}
                disabled={isClearing}
                className="px-4 py-2 bg-destructive hover:bg-destructive/90 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isClearing && <span className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full" />}
                <span>Clear Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
