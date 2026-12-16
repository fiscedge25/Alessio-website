"use client";

// Per-prospect sale box: the price shown on /demo/<slug>/attiva, the payment,
// and the custom domain (connect the client's own, or buy one — price first).
import { useState } from "react";
import { CheckCircle2, Globe, RefreshCw, ShoppingCart, Trash2 } from "lucide-react";
import { DOMAIN_STATUS_LABEL, type Prospect } from "@/lib/prospects";
import { domainBuy, domainQuote, domainRefresh, domainRemove, domainSet, setPrice } from "./actions";

const STATUS_COLOR: Record<string, string> = { to_buy: "#d97706", dns: "#0071e3", active: "#1d8127", error: "#e5484d" };
const eur = (c: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const usd = (n: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "USD" }).format(n);

export default function SalePanel({ p, defaultPrice, onPatch }: { p: Prospect; defaultPrice: number; onPatch: (change: Partial<Prospect>) => void }) {
    const [price, setPriceInput] = useState(p.price_cents ? String(p.price_cents / 100) : "");
    const [domainInput, setDomainInput] = useState(p.domain ?? "");
    const [mode, setMode] = useState<"own" | "buy">(p.domain_mode ?? "own");
    const [quote, setQuote] = useState<{ available: boolean; purchase: number; renewal: number } | null>(null);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    async function run<T extends { ok: boolean; error?: string }>(fn: () => Promise<T>, after?: (r: T) => void) {
        setBusy(true);
        setMsg(null);
        try {
            const r = await fn();
            if (!r.ok) setMsg(r.error ?? "Operazione non riuscita");
            else after?.(r);
        } catch (e) {
            setMsg((e as Error).message);
        } finally {
            setBusy(false);
        }
    }

    const label = "font-mono-meta text-[10.5px] uppercase text-[color:var(--muted)]";
    const status = p.domain_status;

    return (
        <div className="rounded-xl border border-[color:var(--line)] bg-[color:var(--paper)] p-3 text-xs">
            <p className={label}>Vendita</p>

            {p.paid_at ? (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-[color:var(--ink)]">
                    <CheckCircle2 size={15} style={{ color: "#1d8127" }} />
                    Pagato {eur(p.amount_paid ?? 0)} il {new Date(p.paid_at).toLocaleDateString("it-IT")}
                </p>
            ) : (
                <div className="mt-2 flex items-center gap-2">
                    <span className="text-[color:var(--ink-2)]">Prezzo €</span>
                    <input
                        className="w-24 rounded-lg border border-[color:var(--line)] bg-transparent px-2 py-1"
                        placeholder={String(defaultPrice / 100)}
                        value={price}
                        onChange={(e) => setPriceInput(e.target.value)}
                        onBlur={() =>
                            run(
                                () => setPrice(p.id, price).then((r) => ({ ...r, error: r.ok ? undefined : "Prezzo non valido (minimo €1)" })),
                                (r) => onPatch({ price_cents: r.price_cents ?? null }),
                            )
                        }
                    />
                    <span className="text-[color:var(--muted)]">vuoto = {eur(defaultPrice)}</span>
                </div>
            )}
            {(p.customer_email || p.customer_phone) && (
                <p className="mt-1 text-[color:var(--muted)]">
                    {[p.customer_name, p.customer_email, p.customer_phone].filter(Boolean).join(" · ")}
                </p>
            )}

            <div className="mt-3 border-t border-[color:var(--line)] pt-3">
                <p className={label}>Dominio</p>
                {p.domain ? (
                    <div className="mt-2 space-y-2">
                        <p className="flex flex-wrap items-center gap-2 text-sm">
                            <a href={`https://${p.domain}`} target="_blank" rel="noopener noreferrer" className="link-blue">
                                {p.domain}
                            </a>
                            {status && (
                                <span className="rounded-full px-2 py-0.5 font-mono-meta text-[10px] uppercase" style={{ color: STATUS_COLOR[status], background: `color-mix(in srgb, ${STATUS_COLOR[status]} 12%, transparent)` }}>
                                    {DOMAIN_STATUS_LABEL[status]}
                                </span>
                            )}
                            <span className="text-[color:var(--muted)]">{p.domain_mode === "buy" ? "da registrare da noi" : "del cliente"}</span>
                        </p>
                        {p.domain_note && <p className="text-[color:var(--muted)]">{p.domain_note}</p>}

                        <div className="flex flex-wrap gap-1.5">
                            {status === "to_buy" && !quote && (
                                <button className="tag" disabled={busy} onClick={() => run(() => domainQuote(p.id), (r) => setQuote({ available: !!r.available, purchase: r.purchase ?? 0, renewal: r.renewal ?? 0 }))}>
                                    <ShoppingCart size={12} className="mr-1" /> Controlla prezzo
                                </button>
                            )}
                            {status === "to_buy" && quote && quote.available && (
                                <button
                                    className="tag"
                                    style={{ color: "#1d8127" }}
                                    disabled={busy}
                                    onClick={() =>
                                        run(
                                            () => domainBuy(p.id, quote.purchase),
                                            (r) => {
                                                setQuote(null);
                                                if (r.patch) onPatch(r.patch as Partial<Prospect>);
                                                setMsg("Dominio registrato e collegato.");
                                            },
                                        )
                                    }
                                >
                                    <ShoppingCart size={12} className="mr-1" /> Compra a {usd(quote.purchase)} (rinnovo {usd(quote.renewal)}/anno)
                                </button>
                            )}
                            {status === "to_buy" && quote && !quote.available && <span className="text-red-500">Non disponibile: cambia dominio qui sotto.</span>}
                            {status && status !== "to_buy" && (
                                <button
                                    className="tag"
                                    disabled={busy}
                                    onClick={() =>
                                        run(
                                            () => domainRefresh(p.id),
                                            (r) => {
                                                if (r.patch) onPatch(r.patch as Partial<Prospect>);
                                                setMsg(r.patch?.domain_status === "active" ? "Online ✓" : "DNS non ancora corretti.");
                                            },
                                        )
                                    }
                                >
                                    <RefreshCw size={12} className="mr-1" /> Verifica DNS
                                </button>
                            )}
                            <button
                                className="tag text-red-500"
                                disabled={busy}
                                onClick={() =>
                                    run(
                                        () => domainRemove(p.id).then((r) => ({ ...r, error: undefined })),
                                        () => {
                                            setQuote(null);
                                            onPatch({ domain: null, domain_mode: null, domain_status: null, domain_note: null });
                                        },
                                    )
                                }
                            >
                                <Trash2 size={12} className="mr-1" /> Rimuovi
                            </button>
                        </div>
                    </div>
                ) : (
                    <p className="mt-1 text-[color:var(--muted)]">Nessun dominio.</p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <input
                        className="w-44 rounded-lg border border-[color:var(--line)] bg-transparent px-2 py-1"
                        placeholder="dominio.it"
                        value={domainInput}
                        onChange={(e) => setDomainInput(e.target.value)}
                    />
                    <select className="rounded-lg border border-[color:var(--line)] bg-transparent px-2 py-1" value={mode} onChange={(e) => setMode(e.target.value as "own" | "buy")}>
                        <option value="own">del cliente</option>
                        <option value="buy">da comprare</option>
                    </select>
                    <button
                        className="tag"
                        disabled={busy || !domainInput.trim()}
                        onClick={() =>
                            run(
                                () => domainSet(p.id, domainInput, mode),
                                (r) => {
                                    setQuote(null);
                                    if (r.patch) onPatch(r.patch as Partial<Prospect>);
                                },
                            )
                        }
                    >
                        <Globe size={12} className="mr-1" /> {p.domain ? "Cambia" : "Imposta"}
                    </button>
                </div>
            </div>
            {msg && <p className="mt-2 text-[color:var(--ink-2)]">{busy ? "…" : msg}</p>}
        </div>
    );
}
