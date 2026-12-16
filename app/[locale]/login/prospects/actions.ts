"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentSessionId } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { searchPlaces } from "@/lib/places";
import { PROSPECT_STATUSES, toRow, type ProspectInput, type ProspectStatus } from "@/lib/prospects";
import { slugify, type DemoContent } from "@/lib/demo";
import { generateDemoContent } from "@/lib/demo-ai";
import { connectDomain } from "@/lib/site-sale";
import { buyDomain, detachDomain, dnsStatus, domainAvailable, domainPrice, normalizeDomain, vercelConfigured, verifyDomain } from "@/lib/vercel-domains";

const PATH = "/en/login/prospects";
/** Keeps one run well inside the function timeout (each query = up to 3 API calls). */
const MAX_QUERIES = 60;

async function guard() {
    if (!(await currentSessionId())) redirect("/en/login");
    const supabase = getSupabaseAdmin();
    if (!supabase) throw new Error("Supabase non configurato");
    return supabase;
}

type Supa = NonNullable<ReturnType<typeof getSupabaseAdmin>>;

/** Upserts on place_id; status/notes/created_at are never sent, so they survive re-searches. */
async function save(supabase: Supa, inputs: ProspectInput[]) {
    const byId = new Map<string, ReturnType<typeof toRow>>();
    for (const p of inputs) if (p.place_id && p.name?.trim()) byId.set(p.place_id, toRow(p));
    const rows = [...byId.values()];
    if (!rows.length) return { saved: 0, fresh: 0, rows };

    const ids = rows.map((r) => r.place_id);
    const existing = new Set<string>();
    for (let i = 0; i < ids.length; i += 200) {
        const { data } = await supabase.from("prospects").select("place_id").in("place_id", ids.slice(i, i + 200));
        for (const r of data ?? []) existing.add(r.place_id);
    }
    for (let i = 0; i < rows.length; i += 500) {
        const { error } = await supabase.from("prospects").upsert(rows.slice(i, i + 500), { onConflict: "place_id" });
        if (error) throw new Error(error.message);
    }
    return { saved: rows.length, fresh: rows.filter((r) => !existing.has(r.place_id)).length, rows };
}

export interface SearchSummary {
    ok: boolean;
    error?: string;
    queries: number;
    calls: number;
    found: number;
    fresh: number;
    noSite: number;
    social: number;
    errors: string[];
}

export async function runSearch(input: {
    categories: string[];
    zones: string[];
    city: string;
    maxPages: number;
}): Promise<SearchSummary> {
    const supabase = await guard();
    const clean = (a: string[]) => [...new Set(a.map((s) => s.trim()).filter(Boolean))];
    const categories = clean(input.categories).slice(0, 20);
    const city = input.city.trim() || "Roma";
    const zones = clean(input.zones);
    const maxPages = Math.min(3, Math.max(1, Math.round(input.maxPages) || 1));
    const empty = { queries: 0, calls: 0, found: 0, fresh: 0, noSite: 0, social: 0, errors: [] };
    if (!categories.length) return { ok: false, error: "Scegli almeno una categoria.", ...empty };

    const pairs = categories.flatMap((c) => (zones.length ? zones : [""]).map((z) => ({ c, z })));
    if (pairs.length > MAX_QUERIES) {
        return { ok: false, error: `Troppe ricerche (${pairs.length}). Massimo ${MAX_QUERIES} per volta: riduci categorie o zone.`, ...empty };
    }

    const all: ProspectInput[] = [];
    const errors: string[] = [];
    let calls = 0;
    // Small batches in parallel: fast, but gentle on the API quota.
    for (let i = 0; i < pairs.length; i += 4) {
        const batch = await Promise.all(
            pairs.slice(i, i + 4).map(({ c, z }) =>
                searchPlaces(z ? `${c} ${z}, ${city}` : `${c} ${city}`, { maxPages, category: c, zone: z || city }),
            ),
        );
        for (const r of batch) {
            all.push(...r.places);
            calls += r.calls;
            if (r.error) errors.push(r.error);
        }
        // A missing key or a disabled API fails every call the same way.
        if (errors.length && all.length === 0 && i === 0) break;
    }

    let saved = { saved: 0, fresh: 0, rows: [] as ReturnType<typeof toRow>[] };
    try {
        saved = await save(supabase, all);
    } catch (e) {
        return { ok: false, error: `Salvataggio fallito: ${(e as Error).message}. Hai eseguito supabase/prospects.sql?`, ...empty };
    }
    revalidatePath(PATH);
    return {
        ok: errors.length === 0 || saved.saved > 0,
        error: errors.length && !saved.saved ? errors[0] : undefined,
        queries: pairs.length,
        calls,
        found: saved.saved,
        fresh: saved.fresh,
        noSite: saved.rows.filter((r) => r.site_kind === "none").length,
        social: saved.rows.filter((r) => r.site_kind === "social").length,
        errors: [...new Set(errors)].slice(0, 3),
    };
}

/** Rows already parsed in the browser from a gosom JSON/CSV export (sent in chunks). */
export async function importRows(rows: ProspectInput[]): Promise<{ ok: boolean; saved: number; fresh: number; error?: string }> {
    const supabase = await guard();
    try {
        const r = await save(
            supabase,
            rows.slice(0, 1000).map((p) => ({ ...p, source: "gosom" })),
        );
        revalidatePath(PATH);
        return { ok: true, saved: r.saved, fresh: r.fresh };
    } catch (e) {
        return { ok: false, saved: 0, fresh: 0, error: (e as Error).message };
    }
}

export async function setProspectStatus(ids: string[], status: ProspectStatus): Promise<{ ok: boolean }> {
    const supabase = await guard();
    if (!(PROSPECT_STATUSES as readonly string[]).includes(status) || !ids.length) return { ok: false };
    const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
    if (status === "contacted") patch.contacted_at = new Date().toISOString();
    const { error } = await supabase.from("prospects").update(patch).in("id", ids.slice(0, 1000));
    return { ok: !error };
}

export async function setProspectNotes(id: string, notes: string): Promise<{ ok: boolean }> {
    const supabase = await guard();
    const { error } = await supabase
        .from("prospects")
        .update({ notes: notes.slice(0, 4000) || null, updated_at: new Date().toISOString() })
        .eq("id", id);
    return { ok: !error };
}

export async function deleteProspects(ids: string[]): Promise<{ ok: boolean }> {
    const supabase = await guard();
    if (!ids.length) return { ok: false };
    const { error } = await supabase.from("prospects").delete().in("id", ids.slice(0, 1000));
    revalidatePath(PATH);
    return { ok: !error };
}

// ─── Demo sites ─────────────────────────────────────────────────────────────

async function uniqueSlug(supabase: Supa, base: string, ownId: string) {
    const root = base || "demo";
    for (let i = 1; i < 50; i++) {
        const slug = i === 1 ? root : `${root}-${i}`;
        const { data } = await supabase.from("prospects").select("id").eq("demo_slug", slug).maybeSingle();
        if (!data || data.id === ownId) return slug;
    }
    return `${root}-${Date.now().toString(36)}`;
}

export interface DemoResult {
    ok: boolean;
    slug?: string;
    demo?: DemoContent;
    created_at?: string;
    warning?: string;
    error?: string;
}

/** Creates (or rewrites) the demo copy for a prospect; the slug never changes once set. */
export async function createDemo(id: string): Promise<DemoResult> {
    const supabase = await guard();
    const { data: p, error } = await supabase
        .from("prospects")
        .select("id, name, category, zone, address, rating, reviews, demo_slug")
        .eq("id", id)
        .maybeSingle();
    if (error) return { ok: false, error: `${error.message}. Hai eseguito supabase/prospects-demo.sql?` };
    if (!p) return { ok: false, error: "Prospect non trovato" };

    const { content, error: aiError } = await generateDemoContent(p);
    const slug = p.demo_slug ?? (await uniqueSlug(supabase, slugify(`${p.name} ${p.zone ?? ""}`), p.id));
    const created_at = new Date().toISOString();
    const { error: upErr } = await supabase
        .from("prospects")
        .update({ demo: content, demo_slug: slug, demo_created_at: created_at, updated_at: created_at })
        .eq("id", id);
    if (upErr) return { ok: false, error: upErr.message };
    return {
        ok: true,
        slug,
        demo: content,
        created_at,
        warning: aiError ? `AI non disponibile (${aiError}): usato il testo standard.` : !content.ai ? "Testo standard (ANTHROPIC_API_KEY non impostata)." : undefined,
    };
}

export async function deleteDemo(id: string): Promise<{ ok: boolean }> {
    const supabase = await guard();
    const { error } = await supabase
        .from("prospects")
        .update({ demo: null, demo_slug: null, demo_created_at: null, demo_views: 0, demo_last_view_at: null })
        .eq("id", id);
    return { ok: !error };
}

// ─── Sale: price and domain ─────────────────────────────────────────────────

export async function setPrice(id: string, euros: string): Promise<{ ok: boolean; price_cents?: number | null }> {
    const supabase = await guard();
    const v = euros.trim().replace(",", ".");
    const price_cents = v === "" ? null : Math.round(Number(v) * 100);
    if (price_cents !== null && (!Number.isFinite(price_cents) || price_cents < 100)) return { ok: false };
    const { error } = await supabase.from("prospects").update({ price_cents }).eq("id", id);
    return { ok: !error, price_cents };
}

type DomainPatch = { domain?: string | null; domain_mode?: "own" | "buy" | null; domain_status?: string | null; domain_note?: string | null };

async function domainRow(supabase: Supa, id: string) {
    const { data } = await supabase.from("prospects").select("domain, domain_mode, domain_status, domain_note").eq("id", id).maybeSingle<DomainPatch>();
    return data;
}

/** Step 1 of buying: is it free, and what does it cost (USD, 1 year)? */
export async function domainQuote(id: string): Promise<{ ok: boolean; available?: boolean; purchase?: number; renewal?: number; error?: string }> {
    const supabase = await guard();
    const row = await domainRow(supabase, id);
    if (!row?.domain) return { ok: false, error: "Nessun dominio" };
    if (!vercelConfigured()) return { ok: false, error: "VERCEL_API_TOKEN / VERCEL_PROJECT_ID mancanti" };
    const [avail, price] = await Promise.all([domainAvailable(row.domain), domainPrice(row.domain)]);
    if (!avail.ok) return { ok: false, error: avail.error };
    if (!price.ok) return { ok: false, error: price.error };
    return { ok: true, available: avail.data.available, purchase: price.data.purchase, renewal: price.data.renewal };
}

/** Step 2 of buying: registers at exactly the quoted price, then attaches it to the project. */
export async function domainBuy(id: string, expectedPrice: number): Promise<{ ok: boolean; patch?: DomainPatch; error?: string }> {
    const supabase = await guard();
    const row = await domainRow(supabase, id);
    if (!row?.domain) return { ok: false, error: "Nessun dominio" };
    const bought = await buyDomain(row.domain, expectedPrice);
    if (!bought.ok) {
        const msg = bought.error.slice(0, 300);
        await supabase.from("prospects").update({ domain_note: `Acquisto fallito: ${msg}` }).eq("id", id);
        return { ok: false, error: msg };
    }
    await connectDomain(id, row.domain);
    return { ok: true, patch: (await domainRow(supabase, id)) ?? undefined };
}

/** Sets (or changes) the client's own domain and adds it to the project. */
export async function domainSet(id: string, input: string, mode: "own" | "buy"): Promise<{ ok: boolean; patch?: DomainPatch; error?: string }> {
    const supabase = await guard();
    const domain = normalizeDomain(input);
    if (!domain) return { ok: false, error: "Dominio non valido" };
    const prev = await domainRow(supabase, id);
    if (prev?.domain && prev.domain !== domain && vercelConfigured()) await detachDomain(prev.domain);
    const { error } = await supabase
        .from("prospects")
        .update({ domain, domain_mode: mode, domain_status: mode === "buy" ? "to_buy" : "dns", domain_note: null })
        .eq("id", id);
    if (error) return { ok: false, error: error.message.includes("unique") ? "Dominio già usato da un altro prospect" : error.message };
    if (mode === "own") await connectDomain(id, domain);
    return { ok: true, patch: (await domainRow(supabase, id)) ?? undefined };
}

/** Re-checks DNS and verification; flips to "active" once the domain serves the site. */
export async function domainRefresh(id: string): Promise<{ ok: boolean; patch?: DomainPatch; records?: { ip: string; cname: string }; error?: string }> {
    const supabase = await guard();
    const row = await domainRow(supabase, id);
    if (!row?.domain) return { ok: false, error: "Nessun dominio" };
    if (row.domain_status === "to_buy") return { ok: true, patch: row };
    if (!vercelConfigured()) return { ok: false, error: "Vercel API non configurata" };
    const [verified, dns] = await Promise.all([verifyDomain(row.domain), dnsStatus(row.domain)]);
    if (!dns.ok) return { ok: false, error: dns.error };
    const active = !dns.data.misconfigured && (!verified.ok || verified.data.verified);
    const patch: DomainPatch = {
        domain_status: active ? "active" : "dns",
        domain_note: active ? null : `DNS da impostare: A @ → ${dns.data.ip} · CNAME www → ${dns.data.cname}`,
    };
    await supabase.from("prospects").update(patch).eq("id", id);
    return { ok: true, patch: { ...row, ...patch }, records: { ip: dns.data.ip, cname: dns.data.cname } };
}

export async function domainRemove(id: string): Promise<{ ok: boolean }> {
    const supabase = await guard();
    const row = await domainRow(supabase, id);
    if (row?.domain && vercelConfigured()) await detachDomain(row.domain);
    const { error } = await supabase.from("prospects").update({ domain: null, domain_mode: null, domain_status: null, domain_note: null }).eq("id", id);
    return { ok: !error };
}
