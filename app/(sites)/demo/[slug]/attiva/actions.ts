"use server";

import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getStripe } from "@/lib/stripe";
import { site } from "@/lib/site";
import { sitePrice } from "@/lib/site-sale";
import { domainAvailable, normalizeDomain, vercelConfigured } from "@/lib/vercel-domains";

const SLUG_RE = /^[a-z0-9-]{1,80}$/;

export type DomainCheck = { state: "available" | "taken" | "invalid" | "unknown" };

/** Live availability hint for the "buy a new domain" field. */
export async function checkDomain(slug: string, input: string): Promise<DomainCheck> {
    if (!SLUG_RE.test(slug)) return { state: "unknown" };
    const domain = normalizeDomain(input);
    if (!domain) return { state: "invalid" };
    if (!vercelConfigured()) return { state: "unknown" };
    const r = await domainAvailable(domain);
    if (!r.ok) return { state: "unknown" };
    return { state: r.data.available ? "available" : "taken" };
}

export async function startCheckout(formData: FormData) {
    const slug = String(formData.get("slug") || "");
    if (!SLUG_RE.test(slug)) redirect("/");
    const page = `/demo/${slug}/attiva`;
    const supabase = getSupabaseAdmin();
    const stripe = getStripe();
    if (!supabase || !stripe) redirect(`${page}?error=config`);

    const { data: p } = await supabase
        .from("prospects")
        .select("id, name, price_cents, paid_at")
        .eq("demo_slug", slug)
        .maybeSingle();
    if (!p) redirect("/");
    if (p.paid_at) redirect(page);
    if (formData.get("consent") !== "on") redirect(`${page}?error=consent`);

    const mode = String(formData.get("domain_mode") || "later");
    let domain: string | null = null;
    if (mode === "own" || mode === "buy") {
        domain = normalizeDomain(String(formData.get(mode === "own" ? "own_domain" : "buy_domain") || ""));
        if (!domain) redirect(`${page}?error=domain&mode=${mode}`);
        if (mode === "buy" && vercelConfigured()) {
            const r = await domainAvailable(domain);
            if (r.ok && !r.data.available) redirect(`${page}?error=taken&mode=buy&d=${encodeURIComponent(domain)}`);
        }
        const { data: clash } = await supabase.from("prospects").select("id").eq("domain", domain).neq("id", p.id).maybeSingle();
        if (clash) redirect(`${page}?error=taken&mode=${mode}&d=${encodeURIComponent(domain)}`);
    }

    const amount = sitePrice(p);
    const name = `Sito web — ${p.name}`;
    let url: string | null = null;
    try {
        const metadata = { kind: "site", prospect_id: p.id, domain: domain ?? "", domain_mode: domain ? mode : "" };
        const session = await stripe.checkout.sessions.create({
            mode: "payment",
            locale: "it",
            phone_number_collection: { enabled: true },
            line_items: [
                {
                    quantity: 1,
                    price_data: {
                        currency: "eur",
                        unit_amount: amount,
                        product_data: {
                            name,
                            description: domain
                                ? `Sito online su ${domain}${mode === "buy" ? " (dominio registrato da noi)" : ""}`
                                : "Sito online, dominio da scegliere insieme",
                        },
                    },
                },
            ],
            metadata,
            payment_intent_data: { description: name, metadata },
            success_url: `${site.url}${page}?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${site.url}${page}`,
        });
        url = session.url;
    } catch (err) {
        console.error("[site-sale] checkout failed:", (err as Error).message);
    }
    redirect(url ?? `${page}?error=pay`);
}
