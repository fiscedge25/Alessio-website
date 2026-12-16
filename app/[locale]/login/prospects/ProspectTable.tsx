"use client";

// Filterable list of prospects: call / WhatsApp / Maps, pipeline status,
// notes, bulk actions and CSV export of what the filters show.
import { useMemo, useState, useTransition } from "react";
import { Copy, Download, Eye, ExternalLink, Globe, Loader2, MapPin, MessageCircle, Phone, RefreshCw, Star, Trash2 } from "lucide-react";
import { demoPath } from "@/lib/demo";
import {
    DEFAULT_WA_TEMPLATE,
    PROSPECT_STATUSES,
    PROSPECT_STATUS_COLOR,
    PROSPECT_STATUS_LABEL,
    SITE_KIND_LABEL,
    isClosed,
    isMobile,
    waNumber,
    type Prospect,
    type ProspectStatus,
    type SiteKind,
} from "@/lib/prospects";
import SalePanel from "./SalePanel";
import { createDemo, deleteDemo, deleteProspects, setProspectNotes, setProspectStatus } from "./actions";

type SiteFilter = "nosite" | "none" | "social" | "site" | "all";
type Sort = "score" | "reviews" | "rating" | "recent" | "name" | "views";
type DemoFilter = "" | "with" | "without" | "viewed";

const SITE_COLOR: Record<SiteKind, string> = { none: "#1d8127", social: "#d97706", site: "#86868b" };
const STEP = 100;
const TEMPLATE_KEY = "prospects.waTemplate";

function readTemplate() {
    try {
        return localStorage.getItem(TEMPLATE_KEY) || DEFAULT_WA_TEMPLATE;
    } catch {
        return DEFAULT_WA_TEMPLATE;
    }
}

export default function ProspectTable({ initial, defaultPrice }: { initial: Prospect[]; defaultPrice: number }) {
    // Re-sync when the server sends fresh rows (after a search or import).
    const [source, setSource] = useState(initial);
    const [rows, setRows] = useState(initial);
    if (source !== initial) {
        setSource(initial);
        setRows(initial);
    }

    const [q, setQ] = useState("");
    const [site, setSite] = useState<SiteFilter>("nosite");
    const [minReviews, setMinReviews] = useState(5);
    const [minRating, setMinRating] = useState(0);
    const [category, setCategory] = useState("");
    const [zone, setZone] = useState("");
    const [status, setStatus] = useState<ProspectStatus | "">("new");
    const [phoneOnly, setPhoneOnly] = useState(true);
    const [mobileOnly, setMobileOnly] = useState(false);
    const [hideClosed, setHideClosed] = useState(true);
    const [sort, setSort] = useState<Sort>("score");
    const [shown, setShown] = useState(STEP);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [open, setOpen] = useState<string | null>(null);
    const [template, setTemplate] = useState<string | null>(null);
    const [demoFilter, setDemoFilter] = useState<DemoFilter>("");
    const [busy, setBusy] = useState<Set<string>>(new Set());
    const [flash, setFlash] = useState<string | null>(null);
    const [, start] = useTransition();

    const categories = useMemo(() => [...new Set(rows.map((r) => r.category).filter(Boolean) as string[])].sort(), [rows]);
    const zones = useMemo(() => [...new Set(rows.map((r) => r.zone).filter(Boolean) as string[])].sort(), [rows]);

    const filtered = useMemo(() => {
        const needle = q.trim().toLowerCase();
        const list = rows.filter((r) => {
            if (site === "nosite" ? r.site_kind === "site" : site !== "all" && r.site_kind !== site) return false;
            if (r.reviews < minReviews) return false;
            if (minRating && (r.rating ?? 0) < minRating) return false;
            if (category && r.category !== category) return false;
            if (zone && r.zone !== zone) return false;
            if (status && r.status !== status) return false;
            if (phoneOnly && !r.phone) return false;
            if (mobileOnly && !isMobile(r.phone)) return false;
            if (hideClosed && isClosed(r.business_status)) return false;
            if (demoFilter === "with" && !r.demo_slug) return false;
            if (demoFilter === "without" && r.demo_slug) return false;
            if (demoFilter === "viewed" && !(r.demo_views ?? 0)) return false;
            if (needle && ![r.name, r.address, r.category, r.phone, r.notes].some((v) => v?.toLowerCase().includes(needle))) return false;
            return true;
        });
        const by: Record<Sort, (a: Prospect, b: Prospect) => number> = {
            score: (a, b) => b.score - a.score || b.reviews - a.reviews,
            reviews: (a, b) => b.reviews - a.reviews,
            rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviews - a.reviews,
            recent: (a, b) => b.created_at.localeCompare(a.created_at),
            name: (a, b) => a.name.localeCompare(b.name, "it"),
            views: (a, b) => (b.demo_views ?? 0) - (a.demo_views ?? 0) || (b.demo_last_view_at ?? "").localeCompare(a.demo_last_view_at ?? ""),
        };
        return list.sort(by[sort]);
    }, [rows, q, site, minReviews, minRating, category, zone, status, phoneOnly, mobileOnly, hideClosed, demoFilter, sort]);

    const counts = useMemo(
        () => Object.fromEntries(PROSPECT_STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length])) as Record<ProspectStatus, number>,
        [rows],
    );

    function patch(ids: string[], change: Partial<Prospect>) {
        const set = new Set(ids);
        setRows((rs) => rs.map((r) => (set.has(r.id) ? { ...r, ...change } : r)));
    }

    function changeStatus(ids: string[], next: ProspectStatus) {
        const before = new Map(rows.filter((r) => ids.includes(r.id)).map((r) => [r.id, r.status]));
        patch(ids, { status: next });
        start(async () => {
            const res = await setProspectStatus(ids, next).catch(() => ({ ok: false }));
            if (!res.ok) setRows((rs) => rs.map((r) => (before.has(r.id) ? { ...r, status: before.get(r.id)! } : r)));
        });
    }

    function remove(ids: string[]) {
        if (!ids.length) return;
        const set = new Set(ids);
        setRows((rs) => rs.filter((r) => !set.has(r.id)));
        setSelected(new Set());
        start(async () => {
            await deleteProspects(ids);
        });
    }

    const demoUrl = (slug: string) => `${window.location.origin}${demoPath(slug)}`;

    function waLink(p: Prospect, slug?: string | null) {
        const link = slug ? demoUrl(slug) : "";
        const text = (template ?? readTemplate())
            .replaceAll("{nome}", p.name)
            .replaceAll("{zona}", p.zone ?? "")
            .replaceAll("{categoria}", p.category ?? "")
            .replaceAll("{link}", link);
        return `https://wa.me/${waNumber(p.phone!)}?text=${encodeURIComponent(text)}`;
    }

    /** Generates (or regenerates) the demo; returns its slug, or null on failure. */
    async function makeDemo(id: string): Promise<string | null> {
        setBusy((b) => new Set(b).add(id));
        try {
            const r = await createDemo(id);
            if (!r.ok || !r.slug) {
                setFlash(`Demo non creata: ${r.error ?? "errore"}`);
                return null;
            }
            patch([id], { demo_slug: r.slug, demo: r.demo, demo_created_at: r.created_at });
            if (r.warning) setFlash(r.warning);
            return r.slug;
        } catch (e) {
            setFlash(`Demo non creata: ${(e as Error).message}`);
            return null;
        } finally {
            setBusy((b) => {
                const n = new Set(b);
                n.delete(id);
                return n;
            });
        }
    }

    async function makeDemos(ids: string[]) {
        const todo = rows.filter((r) => ids.includes(r.id) && !r.demo_slug).map((r) => r.id);
        if (!todo.length) return setFlash("Tutti i selezionati hanno già una demo.");
        let done = 0;
        let i = 0;
        const worker = async () => {
            while (i < todo.length) {
                const id = todo[i++];
                if (await makeDemo(id)) done++;
                setFlash(`Demo create: ${done}/${todo.length}…`);
            }
        };
        await Promise.all([worker(), worker(), worker()]);
        setFlash(`Demo create: ${done}/${todo.length}.`);
    }

    async function removeDemo(id: string) {
        patch([id], { demo_slug: null, demo: null, demo_created_at: null, demo_views: 0, demo_last_view_at: null });
        await deleteDemo(id);
    }

    async function copyDemo(slug: string) {
        try {
            await navigator.clipboard.writeText(demoUrl(slug));
            setFlash("Link della demo copiato.");
        } catch {
            setFlash(demoUrl(slug));
        }
    }

    async function whatsApp(p: Prospect) {
        const needsLink = (template ?? readTemplate()).includes("{link}");
        if (!needsLink || p.demo_slug) {
            window.open(waLink(p, p.demo_slug), "_blank", "noopener");
        } else {
            // Open the tab now (popup blockers allow it only inside the click), fill it once the demo exists.
            const w = window.open("about:blank", "_blank");
            const slug = await makeDemo(p.id);
            if (slug && w) w.location.href = waLink(p, slug);
            else w?.close();
            if (!slug) return;
        }
        if (p.status === "new") changeStatus([p.id], "contacted");
    }

    function exportCsv() {
        const cols: (keyof Prospect)[] = ["name", "category", "zone", "address", "phone", "website", "site_kind", "rating", "reviews", "score", "status", "notes", "maps_url", "demo_slug", "demo_views"];
        const esc = (v: unknown) => {
            const s = Array.isArray(v) ? v.join(" ") : v == null ? "" : String(v);
            return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const csv = [cols.join(","), ...filtered.map((r) => cols.map((c) => esc(c === "demo_slug" && r.demo_slug ? demoUrl(r.demo_slug) : r[c])).join(","))].join("\n");
        const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
        const a = Object.assign(document.createElement("a"), { href: url, download: `prospect-${new Date().toISOString().slice(0, 10)}.csv` });
        a.click();
        URL.revokeObjectURL(url);
    }

    const visible = filtered.slice(0, shown);
    const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.id));
    const sel = [...selected];
    const label = "font-mono-meta text-[11px] uppercase text-[color:var(--muted)]";
    const tab = (on: boolean) => (on ? { background: "var(--ink)", color: "var(--paper)", borderColor: "var(--ink)" } : undefined);

    return (
        <section>
            <div className="flex flex-wrap items-center gap-2">
                <button className="tag" style={tab(status === "")} onClick={() => setStatus("")}>
                    Tutti · {rows.length}
                </button>
                {PROSPECT_STATUSES.map((s) => (
                    <button key={s} className="tag" style={tab(status === s)} onClick={() => setStatus(s)}>
                        {PROSPECT_STATUS_LABEL[s]} · {counts[s]}
                    </button>
                ))}
            </div>

            <div className="card mt-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label>
                    <span className={label}>Cerca</span>
                    <input className="field mt-1.5" placeholder="Nome, indirizzo, telefono, note…" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <label>
                    <span className={label}>Sito web</span>
                    <select className="field mt-1.5" value={site} onChange={(e) => setSite(e.target.value as SiteFilter)}>
                        <option value="nosite">Senza sito o solo social</option>
                        <option value="none">Nessun sito</option>
                        <option value="social">Solo social / directory</option>
                        <option value="site">Ha un sito</option>
                        <option value="all">Tutti</option>
                    </select>
                </label>
                <label>
                    <span className={label}>Categoria</span>
                    <select className="field mt-1.5" value={category} onChange={(e) => setCategory(e.target.value)}>
                        <option value="">Tutte</option>
                        {categories.map((c) => (
                            <option key={c}>{c}</option>
                        ))}
                    </select>
                </label>
                <label>
                    <span className={label}>Zona</span>
                    <select className="field mt-1.5" value={zone} onChange={(e) => setZone(e.target.value)}>
                        <option value="">Tutte</option>
                        {zones.map((z) => (
                            <option key={z}>{z}</option>
                        ))}
                    </select>
                </label>
                <label>
                    <span className={label}>Recensioni minime · {minReviews}</span>
                    <input type="range" min={0} max={200} step={5} className="mt-3 w-full" value={minReviews} onChange={(e) => setMinReviews(Number(e.target.value))} />
                </label>
                <label>
                    <span className={label}>Rating minimo</span>
                    <select className="field mt-1.5" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
                        {[0, 3.5, 4, 4.3, 4.5, 4.8].map((v) => (
                            <option key={v} value={v}>
                                {v ? `${v}+ ★` : "Qualsiasi"}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span className={label}>Ordina per</span>
                    <select className="field mt-1.5" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                        <option value="score">Punteggio</option>
                        <option value="reviews">Recensioni</option>
                        <option value="rating">Rating</option>
                        <option value="recent">Più recenti</option>
                        <option value="name">Nome</option>
                        <option value="views">Visite alla demo</option>
                    </select>
                </label>
                <label>
                    <span className={label}>Demo</span>
                    <select className="field mt-1.5" value={demoFilter} onChange={(e) => setDemoFilter(e.target.value as DemoFilter)}>
                        <option value="">Tutte</option>
                        <option value="with">Con demo</option>
                        <option value="without">Senza demo</option>
                        <option value="viewed">Demo visitata 👀</option>
                    </select>
                </label>
                <div className="flex flex-col justify-end gap-1.5 text-sm text-[color:var(--ink-2)]">
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={phoneOnly} onChange={(e) => setPhoneOnly(e.target.checked)} /> Solo con telefono
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={mobileOnly} onChange={(e) => setMobileOnly(e.target.checked)} /> Solo cellulari (WhatsApp)
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={hideClosed} onChange={(e) => setHideClosed(e.target.checked)} /> Nascondi chiusi
                    </label>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[color:var(--ink)]">{filtered.length} risultati</span>
                <span className="mx-1 h-4 w-px bg-[color:var(--line)]" />
                {sel.length > 0 ? (
                    <>
                        <span className="text-[color:var(--muted)]">{sel.length} selezionati →</span>
                        {PROSPECT_STATUSES.map((s) => (
                            <button key={s} className="tag" onClick={() => changeStatus(sel, s)}>
                                {PROSPECT_STATUS_LABEL[s]}
                            </button>
                        ))}
                        <button className="tag" onClick={() => makeDemos(sel)} disabled={busy.size > 0}>
                            <Globe size={13} className="mr-1" /> Crea demo
                        </button>
                        <button className="tag text-red-500" onClick={() => remove(sel)}>
                            <Trash2 size={13} className="mr-1" /> Elimina
                        </button>
                        <button className="tag" onClick={() => setSelected(new Set())}>
                            Deseleziona
                        </button>
                    </>
                ) : (
                    <span className="text-[color:var(--muted)]">Seleziona righe per cambiare stato in blocco</span>
                )}
                <span className="flex-1" />
                <button className="tag" onClick={() => setTemplate(template === null ? readTemplate() : null)}>
                    <MessageCircle size={13} className="mr-1" /> Messaggio WhatsApp
                </button>
                <button className="tag" onClick={exportCsv} disabled={!filtered.length}>
                    <Download size={13} className="mr-1" /> Esporta CSV
                </button>
            </div>

            {flash && (
                <p className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--paper)] px-4 py-2 text-sm text-[color:var(--ink-2)]">
                    <span className="break-all">{flash}</span>
                    <button className="text-[color:var(--muted)] hover:text-[color:var(--ink)]" onClick={() => setFlash(null)} aria-label="Chiudi">
                        ×
                    </button>
                </p>
            )}

            {template !== null && (
                <div className="card mt-3 p-4">
                    <p className={label}>Testo precompilato · usa {"{nome}"}, {"{zona}"}, {"{categoria}"}, {"{link}"} (link alla demo, creata al volo se manca)</p>
                    <textarea
                        className="field mt-2 min-h-24"
                        value={template}
                        onChange={(e) => {
                            setTemplate(e.target.value);
                            try {
                                localStorage.setItem(TEMPLATE_KEY, e.target.value);
                            } catch {
                                /* private mode */
                            }
                        }}
                    />
                    <p className="mt-2 text-xs text-[color:var(--muted)]">
                        Si apre WhatsApp con il testo pronto: lo invii tu, uno per uno. Niente invii automatici di massa (privacy e ban del numero).
                    </p>
                </div>
            )}

            <div className="mt-3 overflow-x-auto rounded-2xl border border-[color:var(--line)] bg-[color:var(--paper-elevated)]">
                <table className="w-full min-w-[860px] text-sm">
                    <thead>
                        <tr className="border-b border-[color:var(--line)] text-left">
                            <th className="w-8 p-3">
                                <input
                                    type="checkbox"
                                    checked={allVisibleSelected}
                                    onChange={() =>
                                        setSelected((s) => {
                                            const n = new Set(s);
                                            for (const r of visible) {
                                                if (allVisibleSelected) n.delete(r.id);
                                                else n.add(r.id);
                                            }
                                            return n;
                                        })
                                    }
                                />
                            </th>
                            {["Attività", "Recensioni", "Sito", "Contatti", "Demo", "Stato", "Score"].map((h) => (
                                <th key={h} className={`p-3 ${label} font-normal`}>
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visible.length === 0 && (
                            <tr>
                                <td colSpan={8} className="p-6 text-[color:var(--muted)]">
                                    {rows.length ? "Nessun risultato con questi filtri." : "Ancora nessun prospect: lancia una ricerca qui sopra."}
                                </td>
                            </tr>
                        )}
                        {visible.map((p) => (
                            <Row
                                key={p.id}
                                p={p}
                                checked={selected.has(p.id)}
                                open={open === p.id}
                                onToggle={() =>
                                    setSelected((s) => {
                                        const n = new Set(s);
                                        if (n.has(p.id)) n.delete(p.id);
                                        else n.add(p.id);
                                        return n;
                                    })
                                }
                                onOpen={() => setOpen(open === p.id ? null : p.id)}
                                onStatus={(s) => changeStatus([p.id], s)}
                                onNotes={(notes) => {
                                    patch([p.id], { notes });
                                    start(async () => {
                                        await setProspectNotes(p.id, notes);
                                    });
                                }}
                                onWhatsApp={() => whatsApp(p)}
                                demoBusy={busy.has(p.id)}
                                onDemo={() => makeDemo(p.id)}
                                onDemoDelete={() => removeDemo(p.id)}
                                onDemoCopy={() => p.demo_slug && copyDemo(p.demo_slug)}
                                defaultPrice={defaultPrice}
                                onPatch={(change) => patch([p.id], change)}
                            />
                        ))}
                    </tbody>
                </table>
            </div>
            {filtered.length > shown && (
                <button className="btn btn-secondary mt-4 w-full" onClick={() => setShown((n) => n + STEP)}>
                    Mostra altri ({filtered.length - shown})
                </button>
            )}
        </section>
    );
}

function Row({
    p,
    checked,
    open,
    onToggle,
    onOpen,
    onStatus,
    onNotes,
    onWhatsApp,
    demoBusy,
    onDemo,
    onDemoDelete,
    onDemoCopy,
    defaultPrice,
    onPatch,
}: {
    p: Prospect;
    checked: boolean;
    open: boolean;
    onToggle: () => void;
    onOpen: () => void;
    onStatus: (s: ProspectStatus) => void;
    onNotes: (notes: string) => void;
    onWhatsApp: () => void;
    demoBusy: boolean;
    onDemo: () => void;
    onDemoDelete: () => void;
    onDemoCopy: () => void;
    defaultPrice: number;
    onPatch: (change: Partial<Prospect>) => void;
}) {
    const [draft, setDraft] = useState(p.notes ?? "");
    const closed = isClosed(p.business_status);
    return (
        <>
            <tr className="border-b border-[color:var(--line)] align-top last:border-0" style={closed ? { opacity: 0.55 } : undefined}>
                <td className="p-3">
                    <input type="checkbox" checked={checked} onChange={onToggle} />
                </td>
                <td className="p-3">
                    <button className="text-left font-medium text-[color:var(--ink)] hover:underline" onClick={onOpen}>
                        {p.name}
                    </button>
                    <p className="mt-0.5 text-xs text-[color:var(--muted)]">
                        {[p.category, p.zone].filter(Boolean).join(" · ")}
                        {closed && <span className="text-red-500"> · chiuso</span>}
                        {p.paid_at && <span style={{ color: "#1d8127" }}> · venduto{p.domain_status === "active" ? ` · ${p.domain}` : ""}</span>}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[color:var(--muted)]">{p.address}</p>
                    {p.notes && !open && <p className="mt-1 line-clamp-1 text-xs text-[color:var(--ink-2)]">📝 {p.notes}</p>}
                </td>
                <td className="whitespace-nowrap p-3">
                    <span className="inline-flex items-center gap-1 text-[color:var(--ink)]">
                        <Star size={13} className="fill-current" style={{ color: "#f5a623" }} />
                        {p.rating ?? "—"}
                    </span>
                    <span className="block text-xs text-[color:var(--muted)]">{p.reviews} recensioni</span>
                </td>
                <td className="p-3">
                    <span
                        className="inline-flex rounded-full px-2 py-0.5 font-mono-meta text-[10px] uppercase"
                        style={{ color: SITE_COLOR[p.site_kind], background: `color-mix(in srgb, ${SITE_COLOR[p.site_kind]} 12%, transparent)` }}
                    >
                        {SITE_KIND_LABEL[p.site_kind]}
                    </span>
                    {p.website && (
                        <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-1 block max-w-[160px] truncate text-xs link-blue">
                            {p.website.replace(/^https?:\/\/(www\.)?/, "")}
                        </a>
                    )}
                </td>
                <td className="p-3">
                    <div className="flex items-center gap-1.5">
                        {p.phone && (
                            <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="tag" title="Chiama">
                                <Phone size={13} />
                            </a>
                        )}
                        {p.phone && isMobile(p.phone) && (
                            <button className="tag" title="WhatsApp" onClick={onWhatsApp} style={{ color: "#1d8127" }}>
                                <MessageCircle size={13} />
                            </button>
                        )}
                        {p.maps_url && (
                            <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="tag" title="Google Maps">
                                <MapPin size={13} />
                            </a>
                        )}
                    </div>
                    {p.phone && <span className="mt-1 block whitespace-nowrap text-xs text-[color:var(--muted)]">{p.phone}</span>}
                </td>
                <td className="p-3">
                    {demoBusy ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[color:var(--muted)]">
                            <Loader2 size={13} className="animate-spin" /> Creo…
                        </span>
                    ) : p.demo_slug ? (
                        <div className="flex items-center gap-1.5">
                            <a href={demoPath(p.demo_slug)} target="_blank" rel="noopener noreferrer" className="tag" title="Apri la demo">
                                <ExternalLink size={13} />
                            </a>
                            <button className="tag" title="Copia link" onClick={onDemoCopy}>
                                <Copy size={13} />
                            </button>
                            <span
                                className="inline-flex items-center gap-1 text-xs"
                                title={p.demo_last_view_at ? `Ultima visita ${new Date(p.demo_last_view_at).toLocaleString("it-IT")}` : "Nessuna visita"}
                                style={{ color: p.demo_views ? "#1d8127" : "var(--muted)" }}
                            >
                                <Eye size={13} /> {p.demo_views ?? 0}
                            </span>
                        </div>
                    ) : (
                        <button className="tag" onClick={onDemo}>
                            <Globe size={13} className="mr-1" /> Crea
                        </button>
                    )}
                </td>
                <td className="p-3">
                    <select
                        className="rounded-lg border border-[color:var(--line)] bg-transparent px-2 py-1 text-xs"
                        style={{ color: PROSPECT_STATUS_COLOR[p.status] }}
                        value={p.status}
                        onChange={(e) => onStatus(e.target.value as ProspectStatus)}
                    >
                        {PROSPECT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {PROSPECT_STATUS_LABEL[s]}
                            </option>
                        ))}
                    </select>
                </td>
                <td className="p-3 font-mono-meta text-[color:var(--ink)]">{p.score}</td>
            </tr>
            {open && (
                <tr className="border-b border-[color:var(--line)] bg-[color:var(--surface)]">
                    <td />
                    <td colSpan={7} className="p-3">
                        <div className="grid gap-3 md:grid-cols-[1fr_auto_minmax(280px,360px)]">
                            <textarea
                                className="field min-h-20 text-sm"
                                placeholder="Note: com'è andata la chiamata, quando richiamare, cosa gli serve…"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onBlur={() => draft !== (p.notes ?? "") && onNotes(draft)}
                            />
                            <div className="space-y-1 text-xs text-[color:var(--muted)]">
                                <p>Fonte: {p.source}</p>
                                {p.query && <p>Ricerca: {p.query}</p>}
                                {p.emails?.length ? <p>Email: {p.emails.join(", ")}</p> : null}
                                {p.contacted_at && <p>Contattato: {new Date(p.contacted_at).toLocaleDateString("it-IT")}</p>}
                                {p.demo_slug && (
                                    <div className="space-y-1 pt-1">
                                        <p>
                                            Demo {p.demo?.ai ? "scritta con AI" : "con testo standard"}
                                            {p.demo_created_at && ` · ${new Date(p.demo_created_at).toLocaleDateString("it-IT")}`}
                                            {` · ${p.demo_views ?? 0} visite`}
                                        </p>
                                        <div className="flex gap-1.5">
                                            <button className="tag" onClick={onDemo} disabled={demoBusy}>
                                                <RefreshCw size={12} className="mr-1" /> Rigenera testi
                                            </button>
                                            <button className="tag text-red-500" onClick={onDemoDelete}>
                                                <Trash2 size={12} className="mr-1" /> Elimina demo
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {p.maps_url && (
                                    <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 link-blue">
                                        Apri su Maps <ExternalLink size={11} />
                                    </a>
                                )}
                            </div>
                            {p.demo_slug ? (
                                <SalePanel p={p} defaultPrice={defaultPrice} onPatch={onPatch} />
                            ) : (
                                <p className="text-xs text-[color:var(--muted)]">Crea la demo per poterla vendere.</p>
                            )}
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
}
