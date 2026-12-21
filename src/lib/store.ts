/**
 * Storage adapter.
 * - With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY: Supabase Postgres over REST.
 * - Otherwise: a local JSON file in .data/store.json (works with no setup).
 *
 * Reports and leads are stored separately, so the public report payload can
 * never contain an email address or company name.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReportResult } from "./engine";
import type { Workload } from "./workload";

export interface PublicReportPayload {
  workload: Workload;
  result: ReportResult;
}

export interface StoredReport {
  id: string;
  createdAt: string;
  payload: PublicReportPayload;
}

export interface LeadRecord {
  reportId: string | null;
  kind: "report" | "alerts";
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  stack?: string;
  createdAt: string;
}

export interface Store {
  readonly driver: "supabase" | "local";
  saveReport(payload: PublicReportPayload): Promise<StoredReport>;
  getReport(id: string): Promise<StoredReport | null>;
  saveLead(lead: LeadRecord): Promise<void>;
  reserveLlmSpend(day: string, usd: number, capUsd: number): Promise<boolean>;
  settleLlmSpend(day: string, deltaUsd: number): Promise<void>;
  getLlmSpend(day: string): Promise<number>;
}

export function newReportId(): string {
  return randomBytes(9).toString("base64url");
}

const REPORT_ID_RE = /^[A-Za-z0-9_-]{8,32}$/;
export function isValidReportId(id: string): boolean {
  return REPORT_ID_RE.test(id);
}

// ---------------------------------------------------------------------------
// Local JSON fallback
// ---------------------------------------------------------------------------

interface LocalData {
  reports: Record<string, StoredReport>;
  leads: LeadRecord[];
  llmSpend: Record<string, number>;
}

function dataDir(): string {
  return process.env.DATA_DIR || path.join(process.cwd(), ".data");
}

function storePath(): string {
  return path.join(dataDir(), "store.json");
}

let localQueue: Promise<unknown> = Promise.resolve();

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = localQueue.then(fn, fn);
  localQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function readLocal(): Promise<LocalData> {
  try {
    const text = await readFile(storePath(), "utf8");
    const parsed = JSON.parse(text) as Partial<LocalData>;
    return {
      reports: parsed.reports ?? {},
      leads: parsed.leads ?? [],
      llmSpend: parsed.llmSpend ?? {},
    };
  } catch {
    return { reports: {}, leads: [], llmSpend: {} };
  }
}

async function writeLocal(data: LocalData): Promise<void> {
  await mkdir(dataDir(), { recursive: true });
  await writeFile(storePath(), JSON.stringify(data, null, 2), "utf8");
}

export function createLocalStore(): Store {
  return {
    driver: "local",
    async saveReport(payload) {
      return withLocalLock(async () => {
        const data = await readLocal();
        let id = newReportId();
        while (data.reports[id]) id = newReportId();
        const record: StoredReport = { id, createdAt: new Date().toISOString(), payload };
        data.reports[id] = record;
        await writeLocal(data);
        return record;
      });
    },
    async getReport(id) {
      if (!isValidReportId(id)) return null;
      const data = await readLocal();
      return data.reports[id] ?? null;
    },
    async saveLead(lead) {
      await withLocalLock(async () => {
        const data = await readLocal();
        data.leads.push(lead);
        await writeLocal(data);
      });
    },
    async reserveLlmSpend(day, usd, capUsd) {
      return withLocalLock(async () => {
        const data = await readLocal();
        const spent = data.llmSpend[day] ?? 0;
        if (spent + usd > capUsd + 1e-12) return false;
        data.llmSpend[day] = spent + usd;
        await writeLocal(data);
        return true;
      });
    },
    async settleLlmSpend(day, deltaUsd) {
      await withLocalLock(async () => {
        const data = await readLocal();
        const spent = data.llmSpend[day] ?? 0;
        data.llmSpend[day] = Math.max(0, Math.round((spent + deltaUsd) * 1e8) / 1e8);
        await writeLocal(data);
      });
    },
    async getLlmSpend(day) {
      const data = await readLocal();
      return data.llmSpend[day] ?? 0;
    },
  };
}

// ---------------------------------------------------------------------------
// Supabase (PostgREST) adapter. Schema: supabase/schema.sql
// ---------------------------------------------------------------------------

interface SupabaseReportRow {
  id: string;
  created_at: string;
  payload: PublicReportPayload;
}

export function createSupabaseStore(url: string, serviceKey: string): Store {
  const base = `${url.replace(/\/+$/, "")}/rest/v1`;
  const headers: Record<string, string> = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  async function request(pathname: string, init: RequestInit = {}): Promise<Response> {
    const res = await fetch(`${base}${pathname}`, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Supabase ${init.method ?? "GET"} ${pathname} failed: ${res.status} ${body.slice(0, 200)}`);
    }
    return res;
  }

  async function getSpend(day: string): Promise<number> {
    const res = await request(`/llm_spend?day=eq.${encodeURIComponent(day)}&select=usd`);
    const rows = (await res.json()) as { usd: number | string }[];
    return rows.length > 0 ? Number(rows[0].usd) : 0;
  }

  return {
    driver: "supabase",
    async saveReport(payload) {
      let id = newReportId();
      const createdAt = new Date().toISOString();
      // Retry on the rare id collision.
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await request("/reports", {
            method: "POST",
            headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ id, created_at: createdAt, payload }),
          });
          return { id, createdAt, payload };
        } catch (err) {
          if (attempt === 2) throw err;
          id = newReportId();
        }
      }
      throw new Error("Could not save report");
    },
    async getReport(id) {
      if (!isValidReportId(id)) return null;
      const res = await request(`/reports?id=eq.${encodeURIComponent(id)}&select=id,created_at,payload`);
      const rows = (await res.json()) as SupabaseReportRow[];
      if (rows.length === 0) return null;
      const r = rows[0];
      return { id: r.id, createdAt: r.created_at, payload: r.payload };
    },
    async saveLead(lead) {
      await request("/leads", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          report_id: lead.reportId,
          kind: lead.kind,
          email: lead.email,
          company: lead.company ?? null,
          role: lead.role ?? null,
          spend_band: lead.spendBand ?? null,
          stack: lead.stack ?? null,
          created_at: lead.createdAt,
        }),
      });
    },
    async reserveLlmSpend(day, usd, capUsd) {
      const spent = await getSpend(day);
      if (spent + usd > capUsd + 1e-12) return false;
      await request("/llm_spend", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ day, usd: spent + usd }),
      });
      return true;
    },
    async settleLlmSpend(day, deltaUsd) {
      const spent = await getSpend(day);
      const next = Math.max(0, Math.round((spent + deltaUsd) * 1e8) / 1e8);
      await request(`/llm_spend?day=eq.${encodeURIComponent(day)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ usd: next }),
      });
    },
    async getLlmSpend(day) {
      return getSpend(day);
    },
  };
}

let cachedStore: Store | null = null;

export function getStore(env: Record<string, string | undefined> = process.env): Store {
  if (cachedStore) return cachedStore;
  const url = (env.SUPABASE_URL ?? "").trim();
  const key = (env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  cachedStore = url && key ? createSupabaseStore(url, key) : createLocalStore();
  return cachedStore;
}

/** Test helper: drop the cached store so env changes take effect. */
export function resetStoreForTests(): void {
  cachedStore = null;
}
