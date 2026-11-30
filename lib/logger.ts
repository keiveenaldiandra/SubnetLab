export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR";

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  service: string;
  event: string;
  message: string;
  requestId?: string;
  durationMs?: number;
  context?: Record<string, unknown>;
}

export interface LogFilter {
  level?: LogLevel;
  event?: string;
  limit?: number;
}

export interface LogStats {
  total: number;
  byLevel: Record<LogLevel, number>;
}

const MAX_LOG_ENTRIES = 200;
const SERVICE_NAME = "subnetlab-api";

interface GlobalLoggerStore {
  __subnetlabLogs?: LogEntry[];
  __subnetlabLogSeq?: number;
}

const globalStore = globalThis as unknown as GlobalLoggerStore;

function getStore(): LogEntry[] {
  if (!globalStore.__subnetlabLogs) {
    globalStore.__subnetlabLogs = [];
  }
  return globalStore.__subnetlabLogs;
}

function nextId(): string {
  globalStore.__subnetlabLogSeq = (globalStore.__subnetlabLogSeq ?? 0) + 1;
  return `log-${Date.now().toString(36)}-${globalStore.__subnetlabLogSeq}`;
}

export function createRequestId(): string {
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

class CustomLogger {
  private write(
    level: LogLevel,
    event: string,
    message: string,
    meta?: {
      requestId?: string;
      durationMs?: number;
      context?: Record<string, unknown>;
    }
  ): LogEntry {
    const entry: LogEntry = {
      id: nextId(),
      timestamp: new Date().toISOString(),
      level,
      service: SERVICE_NAME,
      event,
      message,
      ...(meta?.requestId ? { requestId: meta.requestId } : {}),
      ...(typeof meta?.durationMs === "number" ? { durationMs: meta.durationMs } : {}),
      ...(meta?.context ? { context: meta.context } : {}),
    };

    const store = getStore();
    store.unshift(entry);
    if (store.length > MAX_LOG_ENTRIES) {
      store.length = MAX_LOG_ENTRIES;
    }

    const serialized = JSON.stringify(entry);
    if (process.env.NODE_ENV !== "test") {
      if (level === "ERROR") {
        console.error(serialized);
      } else if (level === "WARN") {
        console.warn(serialized);
      } else {
        console.log(serialized);
      }
    }

    return entry;
  }

  debug(
    event: string,
    message: string,
    meta?: { requestId?: string; durationMs?: number; context?: Record<string, unknown> }
  ): LogEntry {
    return this.write("DEBUG", event, message, meta);
  }

  info(
    event: string,
    message: string,
    meta?: { requestId?: string; durationMs?: number; context?: Record<string, unknown> }
  ): LogEntry {
    return this.write("INFO", event, message, meta);
  }

  warn(
    event: string,
    message: string,
    meta?: { requestId?: string; durationMs?: number; context?: Record<string, unknown> }
  ): LogEntry {
    return this.write("WARN", event, message, meta);
  }

  error(
    event: string,
    message: string,
    meta?: { requestId?: string; durationMs?: number; context?: Record<string, unknown> }
  ): LogEntry {
    return this.write("ERROR", event, message, meta);
  }

  getLogs(filter?: LogFilter): LogEntry[] {
    let items = [...getStore()];
    if (filter?.level) {
      items = items.filter((entry) => entry.level === filter.level);
    }
    if (filter?.event) {
      const needle = filter.event.toLowerCase();
      items = items.filter((entry) => entry.event.toLowerCase().includes(needle));
    }
    if (typeof filter?.limit === "number" && filter.limit > 0) {
      items = items.slice(0, filter.limit);
    }
    return items;
  }

  getStats(): LogStats {
    const store = getStore();
    const byLevel: Record<LogLevel, number> = {
      DEBUG: 0,
      INFO: 0,
      WARN: 0,
      ERROR: 0,
    };
    for (const entry of store) {
      byLevel[entry.level] += 1;
    }
    return { total: store.length, byLevel };
  }

  clearLogs(): void {
    getStore().length = 0;
  }
}

export const logger = new CustomLogger();
