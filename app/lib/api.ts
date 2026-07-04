const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const API_BASE = API_URL;

export interface Violation {
  id: number;
  plate_number: string | null;
  decibel_level: number;
  timestamp: string;
  image_path: string | null;
  confidence: number | null;
  location: string;
  status: "pending" | "cited" | "dismissed";
  notes: string | null;
}

export interface Detection {
  id: number;
  track_id: number;
  class_name: string;
  confidence: number;
  plate_number: string | null;
  timestamp: string;
  image_path: string | null;
}

export interface Stats {
  total: number;
  pending: number;
  cited: number;
  dismissed: number;
  avg_decibel: number;
  detections: number;
}

export interface SystemStatus {
  rtsp_connected: boolean;
  current_db: number;
  threshold_db: number;
  trigger_duration_ms: number;
  unique_vehicles: number;
}

// ── Cookie Utilities ──────────────────────────────────────────────────────────
export function setCookie(name: string, value: string, days = 7) {
  if (typeof window === "undefined") return;
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  const expires = "; expires=" + date.toUTCString();
  document.cookie = name + "=" + (value || "") + expires + "; path=/; SameSite=Lax";
}

export function getCookie(name: string): string | null {
  if (typeof window === "undefined") return null;
  const nameEQ = name + "=";
  const ca = document.cookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
}

export function eraseCookie(name: string) {
  if (typeof window === "undefined") return;
  document.cookie = name + "=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;";
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("anpr_token") || getCookie("anpr_token");
}

// ── Authenticated fetch wrapper ──────────────────────────────────────────────
async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = { ...options.headers } as Record<string, string>;
  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return fetch(url, {
    ...options,
    headers,
  });
}

// ── Authentication endpoints ──────────────────────────────────────────────────
export async function login(username: string, password: string): Promise<string> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Login failed" }));
    throw new Error(err.detail || "Login failed");
  }
  const data = await res.json();
  const token = data.token;
  
  // Store both in localStorage and Cookie for Client and Middleware access
  if (typeof window !== "undefined") {
    localStorage.setItem("anpr_token", token);
    setCookie("anpr_token", token, 7);
  }
  return token;
}

export async function logout(): Promise<void> {
  if (typeof window !== "undefined") {
    localStorage.removeItem("anpr_token");
    eraseCookie("anpr_token");
  }
}

export async function verifyToken(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/auth/verify`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Violation Endpoints ─────────────────────────────────────────────────────
export async function getViolations(limit = 50, offset = 0): Promise<Violation[]> {
  const res = await authFetch(`${API_URL}/api/violations?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error("Failed to fetch violations");
  return res.json();
}

export async function updateViolationStatus(
  id: number,
  status: string,
  notes?: string
): Promise<void> {
  const params = new URLSearchParams({ status });
  if (notes) params.append("notes", notes);
  const res = await authFetch(`${API_URL}/api/violations/${id}?${params}`, { method: "PATCH" });
  if (!res.ok) throw new Error("Failed to update violation");
}

export async function clearViolations(): Promise<{ deleted_records: number; deleted_files: number }> {
  const res = await authFetch(`${API_URL}/api/violations/clear`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to clear violations");
  return res.json();
}

// ── Detection Endpoints ──────────────────────────────────────────────────────
export async function getDetections(limit = 50, offset = 0): Promise<Detection[]> {
  const res = await authFetch(`${API_URL}/api/detections?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error("Failed to fetch detections");
  return res.json();
}

export async function resetDetections(): Promise<void> {
  const res = await authFetch(`${API_URL}/api/detections/reset`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to reset detections");
}

// ── Stats and Status Endpoints ──────────────────────────────────────────────
export async function getStats(): Promise<Stats> {
  const res = await authFetch(`${API_URL}/api/stats`);
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function getSystemStatus(): Promise<SystemStatus> {
  const res = await authFetch(`${API_URL}/api/status`);
  if (!res.ok) throw new Error("Failed to fetch status");
  return res.json();
}

// ── Testing Endpoints ────────────────────────────────────────────────────────
export async function testTrigger(dbLevel = 99.5): Promise<void> {
  const res = await authFetch(`${API_URL}/api/trigger/test?db_level=${dbLevel}`, { method: "POST" });
  if (!res.ok) throw new Error("Test trigger failed");
}

// ── WebSocket Live Notifications ─────────────────────────────────────────────
export function createWebSocket(onMessage: (data: any) => void): WebSocket {
  const wsUrl = API_URL.replace("http", "ws");
  const token = getToken();
  const ws = new WebSocket(`${wsUrl}/ws/live${token ? `?token=${token}` : ""}`);
  ws.onmessage = (event) => {
    try {
      onMessage(JSON.parse(event.data));
    } catch {}
  };
  return ws;
}
