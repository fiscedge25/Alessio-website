import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, CircleCheckBig } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getStripe } from "@/lib/stripe";
import { site } from "@/lib/site";
import { eur } from "@/lib/quotes";
import { slugify, tradeFor } from "@/lib/demo";
import { fulfillSiteSession, sitePrice } from "@/lib/site-sale";
import DomainForm from "./DomainForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Attiva il tuo sito", robots: { index: false, follow: false } };

type Params = Promise<{ slug: string }>;
type Search = Promise<{ session_id?: string; error?: string; mode?: string; d?: string }>;

const ERRORS: Record<string, string> = {
    consent: "Per continuare accetta i termini.",
    domain: "Il dominio non sembra valido. Scrivilo così: nomeattivita.it",
    taken: "Questo dominio non è disponibile. Provane un altro.",
    pay: "Non siamo riusciti ad aprire il pagamento. Riprova tra poco.",
    config: "Il pagamento non è ancora attivo. Scrivici e lo sistemiamo subito.",
};

const INCLUDED = [
    "Il sito che hai visto, online sul tuo dominio",
    "Testi e foto sistemati insieme a te",
    "Hosting veloce e certificato HTTPS inclusi",
    "Pulsanti chiama, WhatsApp e mappa per i tuoi clienti",
];

export default async function ActivatePage({ params, searchParams }: { params: Params; searchParams: Search }) {
    const { slug } = await params;
    const { session_id, error, mode, d } = await searchParams;
    const supabase = getSupabaseAdmin();
    if (!supabase || !/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
    const { data: p } = await supabase
        .from("prospects")
        .select("id, name, category, price_cents, paid_at, domain, domain_mode")
        .eq("demo_slug", slug)
        .maybeSingle();
    if (!p) notFound();

    // Back from Stripe: fulfil right away (the webhook covers closed tabs).
    if (session_id && !p.paid_at) {
        const session = await getStripe()
            ?.checkout.sessions.retrieve(session_id)
            .catch(() => null);
        const meta = session?.metadata;
        if (session && meta && meta.prospect_id === p.id) {
            const r = await fulfillSiteSession(session);
            if (r.ok) {
                p.paid_at = new Date().toISOString();
                p.domain = meta.domain || null;
                p.domain_mode = meta.domain_mode || null;
            }
        }
    }

    const color = tradeFor(p.category, p.name).color;
    const price = sitePrice(p);

    return (
        <main className="min-h-screen bg-[#f6f6f8] px-4 py-10 md:py-16">
            <div className="mx-auto max-w-xl">
                <a href={`/demo/${slug}`} className="inline-flex items-center gap-1.5 text-sm text-black/55 hover:text-black">
                    <ArrowLeft size={15} /> Torna al sito
                </a>

                {p.paid_at ? (
                    <section className="mt-6 rounded-[28px] bg-white p-8 shadow-[0_4px_24px_rgba(0,0,0,0.05)]">
                        <CircleCheckBig size={44} style={{ color }} />
                        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Grazie! Il sito di {p.name} è tuo.</h1>
                        <p className="mt-4 leading-relaxed text-black/65">
                            Ti abbiamo mandato un&apos;email con la ricevuta e i prossimi passi.{" "}
                            {p.domain && p.domain_mode === "own" && (
                                <>Dentro trovi i due record DNS da impostare per collegare <strong className="text-black">{p.domain}</strong>.</>
                            )}
                            {p.domain && p.domain_mode === "buy" && (
                                <>Registriamo noi <strong className="text-black">{p.domain}</strong> e ti avvisiamo appena il sito è online lì.</>
                            )}
                            {!p.domain && <>Rispondi all&apos;email con il dominio che vuoi usare e pensiamo noi al resto.</>}
                        </p>
                        <p className="mt-4 text-sm text-black/50">
                            Domande? Scrivi a{" "}
                            <a href={`mailto:${site.email}`} className="underline">
                                {site.email}
                            </a>
                        </p>
                    </section>
                ) : (
                    <section className="mt-6 rounded-[28px] bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.05)] md:p-8">
                        <p className="text-sm font-medium uppercase tracking-[0.18em]" style={{ color }}>
                            Attiva il tuo sito
                        </p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{p.name}</h1>
                        <p className="mt-4 flex items-baseline gap-2">
                            <span className="text-4xl font-semibold tracking-tight">{eur(price)}</span>
                            <span className="text-black/55">una tantum</span>
                        </p>
                        <ul className="mt-6 space-y-2.5">
                            {INCLUDED.map((i) => (
                                <li key={i} className="flex items-start gap-2.5 text-[15px] text-black/75">
                                    <Check size={17} className="mt-0.5 shrink-0" style={{ color }} />
                                    {i}
                                </li>
                            ))}
                        </ul>

                        {error && ERRORS[error] && (
                            <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                                {ERRORS[error]}
                                {d && error === "taken" && <> ({d})</>}
                            </p>
                        )}

                        <DomainForm
                            slug={slug}
                            color={color}
                            suggestion={`${slugify(p.name).replace(/-/g, "")}.it`}
                            initialMode={mode === "own" || mode === "buy" ? mode : "buy"}
                            termsUrl={`${site.url}/it/terms`}
                            priceLabel={eur(price)}
                        />
                    </section>
                )}
                <p className="mt-6 text-center text-xs text-black/40">Pagamento sicuro con Stripe · Sito realizzato da {site.owner}</p>
            </div>
        </main>
    );
}
