"use client";

// Search Google Maps (Places API) by category × zone, or import a
// gosom/google-maps-scraper export. Results land in the table below.
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Upload } from "lucide-react";
import { CATEGORY_PRESETS, ROME_ZONES, type ProspectInput } from "@/lib/prospects";
import { importRows, runSearch, type SearchSummary } from "./actions";

const chip = (on: boolean) =>
    on ? { background: "var(--ink)", color: "var(--paper)", borderColor: "var(--ink)" } : undefined;

const splitList = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

export default function SearchPanel({ placesReady }: { placesReady: boolean }) {
    const router = useRouter();
    const [cats, setCats] = useState<string[]>(["idraulico"]);
    const [customCats, setCustomCats] = useState("");
    const [city, setCity] = useState("Roma");
    const [zones, setZones] = useState<string[]>([]);
    const [customZones, setCustomZones] = useState("");
    const [pages, setPages] = useState(3);
    const [pending, start] = useTransition();
    const [result, setResult] = useState<SearchSummary | null>(null);
    const [importMsg, setImportMsg] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const allCats = [...new Set([...cats, ...splitList(customCats)])];
    const allZones = [...new Set([...zones, ...splitList(customZones)])];
    const queries = allCats.length * Math.max(1, allZones.length);
    const maxCalls = queries * pages;

    const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
        set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

    function search() {
        setResult(null);
        start(async () => {
            const r = await runSearch({ categories: allCats, zones: allZones, city, maxPages: pages }).catch(
                (e: Error) => ({ ok: false, error: e.message, queries: 0, calls: 0, found: 0, fresh: 0, noSite: 0, social: 0, errors: [] }),
            );
            setResult(r);
            router.refresh();
        });
    }

    async function onFile(file: File) {
        setImportMsg("Lettura del file…");
        try {
            const rows = parseGosom(await file.text());
            if (!rows.length) {
                setImportMsg("Nessuna attività trovata nel file (serve il JSON o CSV di google-maps-scraper).");
                return;
            }
            let saved = 0;
            let fresh = 0;
            for (let i = 0; i < rows.length; i += 300) {
                setImportMsg(`Import… ${Math.min(i + 300, rows.length)}/${rows.length}`);
                const r = await importRows(rows.slice(i, i + 300));
                if (!r.ok) throw new Error(r.error);
                saved += r.saved;
                fresh += r.fresh;
            }
            setImportMsg(`Importate ${saved} attività (${fresh} nuove).`);
            router.refresh();
        } catch (e) {
            setImportMsg(`Import fallito: ${(e as Error).message}`);
        } finally {
            if (fileRef.current) fileRef.current.value = "";
        }
    }

    return (
        <section className="card p-5 md:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h1 className="font-display text-xl text-[color:var(--ink)]">Trova attività senza sito</h1>
                <p className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)]">Google Maps · Places API</p>
            </div>

            {!placesReady && (
                <p className="mt-4 rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "#d97706", background: "color-mix(in srgb, #d97706 8%, var(--paper))" }}>
                    Manca <code>GOOGLE_PLACES_API_KEY</code>: aggiungila su Vercel e in <code>.env.local</code> per usare la ricerca. Intanto puoi importare un
                    export di google-maps-scraper qui sotto.
                </p>
            )}

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div>
                    <p className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)] mb-2">Categorie</p>
                    <div className="flex flex-wrap gap-1.5">
                        {CATEGORY_PRESETS.map((c) => (
                            <button key={c} type="button" className="tag" style={chip(cats.includes(c))} onClick={() => toggle(cats, setCats, c)}>
                                {c}
                            </button>
                        ))}
                    </div>
                    <input
                        className="field mt-3"
                        placeholder="Altre categorie, separate da virgola (es. pasticceria, gelateria)"
                        value={customCats}
                        onChange={(e) => setCustomCats(e.target.value)}
                    />
                </div>

                <div>
                    <div className="flex items-end gap-3">
                        <label className="flex-1">
                            <span className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)]">Città</span>
                            <input className="field mt-2" value={city} onChange={(e) => setCity(e.target.value)} />
                        </label>
                        <label className="w-36">
                            <span className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)]">Pagine (×20)</span>
                            <select className="field mt-2" value={pages} onChange={(e) => setPages(Number(e.target.value))}>
                                <option value={1}>1 · 20 risultati</option>
                                <option value={2}>2 · 40 risultati</option>
                                <option value={3}>3 · 60 risultati</option>
                            </select>
                        </label>
                    </div>
                    <p className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)] mt-4 mb-2">
                        Quartieri {city.trim().toLowerCase() === "roma" ? "di Roma" : ""} · nessuno = tutta la città
                        {zones.length > 0 && (
                            <button type="button" className="ml-2 underline" onClick={() => setZones([])}>
                                azzera
                            </button>
                        )}
                    </p>
                    {city.trim().toLowerCase() === "roma" && (
                        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                            {ROME_ZONES.map((z) => (
                                <button key={z} type="button" className="tag" style={chip(zones.includes(z))} onClick={() => toggle(zones, setZones, z)}>
                                    {z}
                                </button>
                            ))}
                        </div>
                    )}
                    <input
                        className="field mt-3"
                        placeholder="Altre zone o comuni, separati da virgola (es. Fiumicino, Guidonia)"
                        value={customZones}
                        onChange={(e) => setCustomZones(e.target.value)}
                    />
                </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
                <button className="btn btn-primary" disabled={pending || !placesReady || !allCats.length || queries > 60} onClick={search}>
                    <Search size={16} className="mr-2" />
                    {pending ? "Ricerca in corso…" : "Cerca"}
                </button>
                <span className="text-sm text-[color:var(--muted)]">
                    {queries} ricerche · fino a {maxCalls} chiamate API · max ~{maxCalls * 20} attività
                    {queries > 60 && <span className="text-red-500"> · massimo 60 ricerche per volta</span>}
                </span>
                <span className="mx-1 hidden h-4 w-px bg-[color:var(--line)] sm:block" />
                <label className="btn btn-secondary cursor-pointer text-sm">
                    <Upload size={15} className="mr-2" />
                    Importa google-maps-scraper (JSON/CSV)
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".json,.jsonl,.csv,application/json,text/csv"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
                    />
                </label>
            </div>

            {pending && (
                <p className="mt-3 text-sm text-[color:var(--muted)]">Può richiedere fino a un paio di minuti per tante zone. Non chiudere la pagina.</p>
            )}
            {result && (
                <p className={`mt-3 text-sm ${result.ok ? "text-[color:var(--ink-2)]" : "text-red-500"}`}>
                    {result.error
                        ? result.error
                        : `${result.found} attività trovate (${result.fresh} nuove) · ${result.noSite} senza sito · ${result.social} solo social · ${result.calls} chiamate API.`}
                    {result.ok && result.errors.length > 0 && <span className="text-red-500"> Alcune ricerche sono fallite: {result.errors[0]}</span>}
                </p>
            )}
            {importMsg && <p className="mt-3 text-sm text-[color:var(--ink-2)]">{importMsg}</p>}
        </section>
    );
}

// ─── gosom/google-maps-scraper export parsing ───────────────────────────────
// JSON is one object per line (or an array); CSV has a header row.

type Raw = Record<string, unknown>;

function parseGosom(text: string): ProspectInput[] {
    const t = text.trim();
    let raws: Raw[] = [];
    if (t.startsWith("[")) {
        raws = JSON.parse(t);
    } else if (t.startsWith("{")) {
        raws = t
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
            .flatMap((l) => {
                try {
                    return [JSON.parse(l) as Raw];
                } catch {
                    return [];
                }
            });
    } else {
        raws = parseCsv(t);
    }
    return raws.flatMap((r) => {
        const s = (...keys: string[]) => {
            for (const k of keys) {
                const v = r[k];
                if (v != null && String(v).trim() !== "") return String(v).trim();
            }
            return null;
        };
        const name = s("title", "name");
        if (!name) return [];
        const address = s("address", "complete_address");
        const id = s("place_id") ?? (s("cid") ? `cid:${s("cid")}` : null) ?? `h:${hash(`${name}|${address ?? ""}`)}`;
        const num = (v: string | null) => (v != null && Number.isFinite(Number(v.replace(",", "."))) ? Number(v.replace(",", ".")) : null);
        const emails = r.emails;
        return [
            {
                place_id: id,
                name,
                category: s("category"),
                address,
                zone: null,
                phone: s("phone"),
                website: s("website", "web_site"),
                rating: num(s("review_rating", "rating")),
                reviews: num(s("review_count", "reviews")) ?? 0,
                maps_url: s("link"),
                lat: num(s("latitude")),
                lng: num(s("longitude", "longtitude")),
                business_status: s("status"),
                emails: Array.isArray(emails)
                    ? emails.map(String).filter(Boolean)
                    : typeof emails === "string" && emails
                      ? emails.split(/[,;\s]+/).filter(Boolean)
                      : null,
                source: "gosom",
                query: s("input_id"),
            },
        ];
    });
}

function parseCsv(text: string): Raw[] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else if (c === '"') quoted = false;
            else cell += c;
        } else if (c === '"') quoted = true;
        else if (c === ",") {
            row.push(cell);
            cell = "";
        } else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i++;
            row.push(cell);
            rows.push(row);
            row = [];
            cell = "";
        } else cell += c;
    }
    if (cell || row.length) {
        row.push(cell);
        rows.push(row);
    }
    const [head, ...body] = rows;
    if (!head) return [];
    const keys = head.map((h) => h.trim().toLowerCase());
    return body.filter((r) => r.some((v) => v.trim())).map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
}

function hash(s: string) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}
