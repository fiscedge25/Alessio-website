import "server-only";

// Vercel REST API: put client domains on this same project (one deploy serves
// every client site; the middleware maps the host to the right page) and buy
// domains through the Vercel registrar.
//   VERCEL_API_TOKEN   — Account Settings → Tokens (scope: the team)
//   VERCEL_PROJECT_ID  — Project → Settings → General
//   VERCEL_TEAM_ID     — only when the project lives in a team
//   DOMAIN_CONTACT     — JSON registrant contact for purchases (see .env.local.example)

const API = "https://api.vercel.com";

export const vercelConfigured = () => !!(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID);

type Result<T> = { ok: true; data: T } | { ok: false; error: string; status?: number; code?: string };

async function call<T>(method: string, path: string, body?: unknown, query: Record<string, string> = {}): Promise<Result<T>> {
    const token = process.env.VERCEL_API_TOKEN;
    if (!token) return { ok: false, error: "VERCEL_API_TOKEN mancante" };
    const qs = new URLSearchParams(query);
    if (process.env.VERCEL_TEAM_ID) qs.set("teamId", process.env.VERCEL_TEAM_ID);
    const url = `${API}${path}${qs.size ? `?${qs}` : ""}`;
    try {
        const res = await fetch(url, {
            method,
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: body ? JSON.stringify(body) : undefined,
            cache: "no-store",
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = json?.error ?? json;
            return { ok: false, status: res.status, code: err?.code, error: err?.message || `Vercel ${res.status}` };
        }
        return { ok: true, data: json as T };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

const project = () => encodeURIComponent(process.env.VERCEL_PROJECT_ID ?? "");

/** "https://www.Example.it/" → "example.it"; null when it doesn't look like a domain. */
export function normalizeDomain(input: string): string | null {
    const d = input
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "")
        .replace(/^www\./, "")
        .replace(/\.$/, "");
    return /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d) ? d : null;
}

export async function domainAvailable(domain: string) {
    return call<{ available: boolean }>("GET", `/v1/registrar/domains/${encodeURIComponent(domain)}/availability`);
}

export async function domainPrice(domain: string) {
    const r = await call<{ years: number; purchasePrice: number | string; renewalPrice: number | string }>(
        "GET",
        `/v1/registrar/domains/${encodeURIComponent(domain)}/price`,
        undefined,
        { years: "1" },
    );
    if (!r.ok) return r;
    const n = (v: number | string) => (typeof v === "number" ? v : Number(v));
    return { ok: true as const, data: { years: r.data.years, purchase: n(r.data.purchasePrice), renewal: n(r.data.renewalPrice) } };
}

export function domainContact(): Record<string, string> | null {
    try {
        const c = JSON.parse(process.env.DOMAIN_CONTACT || "null");
        const need = ["firstName", "lastName", "email", "phone", "address1", "city", "state", "zip", "country"];
        return c && need.every((k) => typeof c[k] === "string" && c[k]) ? c : null;
    } catch {
        return null;
    }
}

/** Registers the domain for 1 year with auto-renew, at exactly expectedPrice (USD). */
export async function buyDomain(domain: string, expectedPrice: number) {
    const contactInformation = domainContact();
    if (!contactInformation) return { ok: false as const, error: "DOMAIN_CONTACT mancante o incompleto" };
    return call<{ orderId: string }>("POST", `/v1/registrar/domains/${encodeURIComponent(domain)}/buy`, {
        autoRenew: true,
        years: 1,
        expectedPrice,
        contactInformation,
    });
}

/** Adds apex + www (redirecting to apex) to the project. Already-added counts as success. */
export async function attachDomain(domain: string): Promise<Result<{ verified: boolean }>> {
    const add = async (body: { name: string } & Record<string, unknown>) => {
        const r = await call<{ verified: boolean }>("POST", `/v10/projects/${project()}/domains`, body);
        if (r.ok) return r;
        // Already on this project (a retry, or added by hand): that's success.
        const existing = await call<{ verified: boolean }>("GET", `/v9/projects/${project()}/domains/${encodeURIComponent(body.name)}`);
        return existing.ok ? existing : r;
    };
    const apex = await add({ name: domain });
    if (!apex.ok) return apex;
    await add({ name: `www.${domain}`, redirect: domain, redirectStatusCode: 308 });
    return apex;
}

export async function detachDomain(domain: string) {
    await call("DELETE", `/v9/projects/${project()}/domains/www.${encodeURIComponent(domain)}`);
    return call("DELETE", `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}`);
}

export interface DnsStatus {
    misconfigured: boolean;
    ip: string;
    cname: string;
}

/** Whether DNS points at Vercel (and a certificate can be issued), plus the records to set. */
export async function dnsStatus(domain: string): Promise<Result<DnsStatus>> {
    const r = await call<{
        misconfigured: boolean;
        recommendedIPv4: { rank: number; value: string[] }[];
        recommendedCNAME: { rank: number; value: string }[];
    }>("GET", `/v6/domains/${encodeURIComponent(domain)}/config`, undefined, { projectIdOrName: process.env.VERCEL_PROJECT_ID ?? "" });
    if (!r.ok) return r;
    const best = <T extends { rank: number }>(a: T[]) => [...(a ?? [])].sort((x, y) => x.rank - y.rank)[0];
    return {
        ok: true,
        data: {
            misconfigured: r.data.misconfigured,
            ip: best(r.data.recommendedIPv4)?.value?.[0] ?? "76.76.21.21",
            cname: (best(r.data.recommendedCNAME)?.value ?? "cname.vercel-dns.com").replace(/\.$/, ""),
        },
    };
}

export async function verifyDomain(domain: string) {
    return call<{ verified: boolean }>("POST", `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}/verify`);
}
