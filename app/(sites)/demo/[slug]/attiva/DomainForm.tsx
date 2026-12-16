"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Lock } from "lucide-react";
import { checkDomain, startCheckout, type DomainCheck } from "./actions";

type Mode = "buy" | "own" | "later";

const OPTIONS: { value: Mode; title: string; text: string }[] = [
    { value: "buy", title: "Voglio un dominio nuovo", text: "Lo registriamo noi per te." },
    { value: "own", title: "Ho già un dominio", text: "Ti mandiamo le istruzioni per collegarlo." },
    { value: "later", title: "Decido dopo", text: "Lo scegliamo insieme dopo il pagamento." },
];

const HINT: Record<DomainCheck["state"], { text: string; color: string } | null> = {
    available: { text: "✓ Disponibile", color: "#1d8127" },
    taken: { text: "✗ Già registrato: provane un altro", color: "#c0392b" },
    invalid: { text: "Scrivilo così: nomeattivita.it", color: "#86868b" },
    unknown: null,
};

export default function DomainForm(props: { slug: string; color: string; suggestion: string; initialMode: Mode; termsUrl: string; priceLabel: string }) {
    const [mode, setMode] = useState<Mode>(props.initialMode);
    const [buyDomain, setBuyDomain] = useState(props.suggestion);
    const [check, setCheck] = useState<DomainCheck | null>(null);

    // Debounced availability check for the domain to buy.
    useEffect(() => {
        if (mode !== "buy" || !buyDomain.trim()) return;
        let live = true;
        const t = setTimeout(() => {
            checkDomain(props.slug, buyDomain)
                .then((r) => live && setCheck(r))
                .catch(() => live && setCheck(null));
        }, 500);
        return () => {
            live = false;
            clearTimeout(t);
        };
    }, [mode, buyDomain, props.slug]);

    const hint = mode === "buy" && check ? HINT[check.state] : null;

    return (
        <form action={startCheckout} className="mt-8">
            <input type="hidden" name="slug" value={props.slug} />
            <p className="text-sm font-medium">Il dominio (l&apos;indirizzo del sito)</p>
            <div className="mt-3 space-y-2">
                {OPTIONS.map((o) => (
                    <label
                        key={o.value}
                        className="flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition"
                        style={{ borderColor: mode === o.value ? props.color : "rgba(0,0,0,0.1)", background: mode === o.value ? `color-mix(in srgb, ${props.color} 5%, white)` : "white" }}
                    >
                        <input type="radio" name="domain_mode" value={o.value} checked={mode === o.value} onChange={() => setMode(o.value)} className="mt-1" style={{ accentColor: props.color }} />
                        <span>
                            <span className="block text-[15px] font-medium">{o.title}</span>
                            <span className="block text-sm text-black/55">{o.text}</span>
                        </span>
                    </label>
                ))}
            </div>

            {mode === "buy" && (
                <div className="mt-4">
                    <input
                        name="buy_domain"
                        value={buyDomain}
                        onChange={(e) => {
                            setBuyDomain(e.target.value);
                            setCheck(null);
                        }}
                        placeholder="nomeattivita.it"
                        autoComplete="off"
                        className="w-full rounded-xl border border-black/15 px-4 py-3 text-[15px] outline-none focus:border-black/40"
                    />
                    {hint && (
                        <p className="mt-1.5 text-sm" style={{ color: hint.color }}>
                            {hint.text}
                        </p>
                    )}
                </div>
            )}
            {mode === "own" && (
                <input
                    name="own_domain"
                    placeholder="iltuodominio.it"
                    autoComplete="off"
                    className="mt-4 w-full rounded-xl border border-black/15 px-4 py-3 text-[15px] outline-none focus:border-black/40"
                />
            )}

            <label className="mt-6 flex items-start gap-2.5 text-sm text-black/65">
                <input type="checkbox" name="consent" required className="mt-0.5" style={{ accentColor: props.color }} />
                <span>
                    Accetto i{" "}
                    <a href={props.termsUrl} target="_blank" rel="noopener noreferrer" className="underline">
                        termini del servizio
                    </a>
                    .
                </span>
            </label>

            <Submit color={props.color} label={`Paga ${props.priceLabel} e attiva`} disabled={mode === "buy" && check?.state === "taken"} />
        </form>
    );
}

function Submit({ color, label, disabled }: { color: string; label: string; disabled: boolean }) {
    const { pending } = useFormStatus();
    return (
        <button
            disabled={pending || disabled}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-4 text-[16px] font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            style={{ background: color }}
        >
            <Lock size={16} /> {pending ? "Apro il pagamento…" : label}
        </button>
    );
}
