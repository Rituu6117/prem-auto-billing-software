// Client-side API Service for Prem Auto Service Center
import { User } from "../types";

const API_BASE = "/api";

let authToken = localStorage.getItem("prem_token") || "";

export function setToken(token: string) {
  authToken = token;
  if (token) {
    localStorage.setItem("prem_token", token);
  } else {
    localStorage.removeItem("prem_token");
  }
}

export function getToken(): string {
  return authToken;
}

// Check offline status
export function getOfflineMode(): boolean {
  return !navigator.onLine;
}

// Request dispatcher with offline caching support
async function request<T>(endpoint: string, options: RequestInit = {}, useCache = false): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers || {});
  
  headers.set("Content-Type", "application/json");
  if (authToken) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }

  const fetchOptions = {
    ...options,
    headers,
  };

  const cacheKey = `prem_cache_${endpoint.replace(/\//g, "_")}`;

  try {
    const response = await fetch(url, fetchOptions);
    
    if (response.status === 401) {
      // Clear token on auth failure
      setToken("");
      window.dispatchEvent(new CustomEvent("auth-failed"));
      throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.message || `Request failed with status ${response.status}`);
    }

    const data = await response.json();
    
    // Save to cache for offline capabilities
    if (useCache && options.method === undefined || options.method === "GET") {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    }

    return data;
  } catch (err: any) {
    // If we are offline or server is down, retrieve from cache
    if (useCache && (err.message.includes("Failed to fetch") || !navigator.onLine)) {
      console.warn(`System Offline: Serving cached results for: ${endpoint}`);
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        return JSON.parse(cached) as T;
      }
    }
    throw err;
  }
}

export const api = {
  auth: {
    login: async (credentials: { email: string; password: string }) => {
      const res = await request<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      setToken(res.token);
      return res;
    },
    register: async (data: { name: string; email: string; password: string; role: string }) => {
      return request<{ message: string; user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    logout: () => {
      setToken("");
    },
    getProfile: async () => {
      return request<{ user: User }>("/auth/me", {}, true);
    },
    updateProfile: async (data: { name?: string; email?: string; password?: string }) => {
      return request<any>("/auth/profile", { method: "PUT", body: JSON.stringify(data) });
    },
  },

  customers: {
    list: async () => request<any[]>("/customers", {}, true),
    get: async (id: string) => request<any>(`/customers/${id}`, {}, true),
    getHistory: async (id: string) => request<any>(`/customers/${id}/history`, {}, true),
    create: async (data: any) => request<any>("/customers", { method: "POST", body: JSON.stringify(data) }),
    update: async (id: string, data: any) => request<any>(`/customers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: async (id: string) => request<any>(`/customers/${id}`, { method: "DELETE" }),
  },

  inventory: {
    list: async () => request<any[]>("/inventory", {}, true),
    get: async (id: string) => request<any>(`/inventory/${id}`, {}, true),
    create: async (data: any) => request<any>("/inventory", { method: "POST", body: JSON.stringify(data) }),
    update: async (id: string, data: any) => request<any>(`/inventory/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    adjustStock: async (id: string, adjustment: number) => request<any>(`/inventory/${id}/adjust`, { method: "POST", body: JSON.stringify({ adjustment }) }),
    delete: async (id: string) => request<any>(`/inventory/${id}`, { method: "DELETE" }),
  },

  services: {
    list: async () => request<any[]>("/services", {}, true),
    create: async (data: any) => request<any>("/services", { method: "POST", body: JSON.stringify(data) }),
    update: async (id: string, data: any) => request<any>(`/services/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: async (id: string) => request<any>(`/services/${id}`, { method: "DELETE" }),
  },

  invoices: {
    list: async () => request<any[]>("/invoices", {}, true),
    get: async (id: string) => request<any>(`/invoices/${id}`, {}, true),
    getPublic: async (id: string) => request<any>(`/invoices/public/${id}`, {}, false),
    create: async (data: any) => request<any>("/invoices", { method: "POST", body: JSON.stringify(data) }),
    update: async (id: string, data: any) => request<any>(`/invoices/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: async (id: string) => request<any>(`/invoices/${id}`, { method: "DELETE" }),
  },

  bookings: {
    list: async () => request<any[]>("/bookings", {}, true),
    get: async (id: string) => request<any>(`/bookings/${id}`, {}, true),
    submitPublic: async (data: any) => request<any>("/bookings/public", { method: "POST", body: JSON.stringify(data) }),
    trackPublic: async (bikeNumber: string) =>
      request<any[]>(`/bookings/public/track?bikeNumber=${encodeURIComponent(bikeNumber)}`, {}, false),
    updateStatus: async (id: string, status: string) => request<any>(`/bookings/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }),
    delete: async (id: string) => request<any>(`/bookings/${id}`, { method: "DELETE" }),
  },

  reports: {
    getStats: async () => request<any>("/reports/dashboard-stats", {}, true),
  },

  users: {
    list: async () => request<any[]>("/users", {}, true),
    create: async (data: any) => request<any>("/users", { method: "POST", body: JSON.stringify(data) }),
    update: async (id: string, data: any) => request<any>(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: async (id: string) => request<any>(`/users/${id}`, { method: "DELETE" }),
  },

  db: {
    getStatus: async () => request<{ isMongoConnected: boolean; mongoUri: string; databaseName: string; storageMode: string; collections?: Record<string, number> }>("/db/status", {}, false),
    syncToMongo: async (force = false) => request<{ message: string }>("/db/sync", { method: "POST", body: JSON.stringify({ force }) }),
    downloadBackup: async () => {
      const response = await fetch(`${API_BASE}/db/backup`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!response.ok) throw new Error("Backup failed.");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `prem_auto_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    restoreBackup: async (backupData: any) => request<any>("/db/restore", { method: "POST", body: JSON.stringify({ backupData }) }),
  },

  settings: {
    get: async () => request<any>("/settings", {}, true),
    update: async (data: any) => request<any>("/settings", { method: "PUT", body: JSON.stringify(data) }),
  }
};
