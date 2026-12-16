import "server-only";
import type Stripe from "stripe";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getNewsletterFrom, getResend } from "@/lib/resend";
import { notifyOwner } from "@/lib/quote-store";
import { site } from "@/lib/site";
import { eur } from "@/lib/quotes";
import { attachDomain, dnsStatus, vercelConfigured } from "@/lib/vercel-domains";

// A prospect buys their demo site: one-off Stripe payment, then the domain
// (their own → we add it to Vercel and send DNS instructions; to buy → Alessio
// registers it from the dashboard with one click, price shown first).

export const DEFAULT_PRICE_CENTS = 49_000;

export function sitePrice(p: { price_cents?: number | null }): number {
    const env = Number(process.env.SITE_PRICE_CENTS);
    return p.price_cents ?? (Number.isInteger(env) && env >= 100 ? env : DEFAULT_PRICE_CENTS);
}

interface SaleRow {
    id: string;
    name: string;
    demo_slug: string | null;
    domain: string | null;
    domain_mode: "own" | "buy" | null;
    domain_status: string | null;
    customer_email: string | null;
    customer_name: string | null;
}

/**
 * Idempotent: the success page and the webhook both call it; only the first
 * call flips the prospect to "client" and sends the emails.
 */
export async function fulfillSiteSession(session: Stripe.Checkout.Session): Promise<{ ok: boolean; slug?: string }> {
    const id = session.metadata?.prospect_id;
    if (session.metadata?.kind !== "site" || !id || session.payment_status !== "paid") return { ok: false };
    const supabase = getSupabaseAdmin();
    if (!supabase) return { ok: false };

    const domain = session.metadata.domain || null;
    const mode = (session.metadata.domain_mode as "own" | "buy" | undefined) || null;
    const now = new Date().toISOString();
    const { data: row, error } = await supabase
        .from("prospects")
        .update({
            status: "client",
            paid_at: now,
            amount_paid: session.amount_total,
            stripe_session_id: session.id,
            customer_name: session.customer_details?.name ?? null,
            customer_email: session.customer_details?.email ?? null,
            customer_phone: session.customer_details?.phone ?? null,
            domain,
            domain_mode: mode,
            domain_status: domain ? (mode === "buy" ? "to_buy" : "dns") : null,
            updated_at: now,
        })
        .eq("id", id)
        .is("paid_at", null)
        .select("id, name, demo_slug, domain, domain_mode, domain_status, customer_email, customer_name")
        .maybeSingle<SaleRow>();
    if (error) {
        console.error("[site-sale] fulfil failed:", error.message);
        return { ok: false };
    }
    if (!row) {
        // Already fulfilled by the other caller.
        const { data } = await supabase.from("prospects").select("demo_slug, stripe_session_id").eq("id", id).maybeSingle();
        return { ok: data?.stripe_session_id === session.id, slug: data?.demo_slug ?? undefined };
    }

    let dns: { ip: string; cname: string } | null = null;
    if (row.domain && row.domain_mode === "own") dns = await connectDomain(row.id, row.domain);

    await sendWelcome(row, dns);
    await notifyOwner(
        `Sito venduto: ${eur(session.amount_total ?? 0)} — ${row.name}`,
        [
            `${row.customer_name || row.customer_email || "Il cliente"} ha pagato il sito di ${row.name}.`,
            row.domain ? `Dominio: ${row.domain} (${row.domain_mode === "buy" ? "DA COMPRARE dalla dashboard" : "suo, in attesa dei DNS"})` : "Nessun dominio indicato.",
            row.customer_email && `Email: ${row.customer_email}`,
            session.customer_details?.phone && `Telefono: ${session.customer_details.phone}`,
            "",
            `${site.url}/en/login/prospects`,
        ]
            .filter((l): l is string => typeof l === "string")
            .join("\n"),
    );
    return { ok: true, slug: row.demo_slug ?? undefined };
}

/** Adds the domain to the Vercel project and stores the resulting status. Returns the DNS records to set. */
export async function connectDomain(id: string, domain: string): Promise<{ ip: string; cname: string } | null> {
    const supabase = getSupabaseAdmin();
    if (!vercelConfigured()) {
        await supabase?.from("prospects").update({ domain_status: "error", domain_note: "Vercel API non configurata: aggiungi il dominio a mano." }).eq("id", id);
        return { ip: "76.76.21.21", cname: "cname.vercel-dns.com" };
    }
    const added = await attachDomain(domain);
    if (!added.ok) {
        await supabase?.from("prospects").update({ domain_status: "error", domain_note: added.error.slice(0, 300) }).eq("id", id);
        return null;
    }
    const dns = await dnsStatus(domain);
    const live = dns.ok && !dns.data.misconfigured && added.data.verified;
    await supabase
        ?.from("prospects")
        .update({ domain_status: live ? "active" : "dns", domain_note: live ? null : "In attesa che il cliente imposti i DNS." })
        .eq("id", id);
    return dns.ok ? { ip: dns.data.ip, cname: dns.data.cname } : { ip: "76.76.21.21", cname: "cname.vercel-dns.com" };
}

async function sendWelcome(row: SaleRow, dns: { ip: string; cname: string } | null) {
    const resend = getResend();
    if (!resend || !row.customer_email) return;
    const preview = row.demo_slug ? `${site.url}/demo/${row.demo_slug}` : site.url;
    const lines = [
        `Buongiorno${row.customer_name ? ` ${row.customer_name.split(" ")[0]}` : ""},`,
        "",
        `grazie! Il pagamento per il sito di ${row.name} è andato a buon fine.`,
        "",
        `Il sito è già visibile qui: ${preview}`,
        "",
    ];
    if (row.domain && row.domain_mode === "own" && dns) {
        lines.push(
            `Per collegarlo al suo dominio ${row.domain}, nel pannello dove l'ha registrato (Aruba, Register, GoDaddy…) imposti questi record DNS:`,
            "",
            `  Tipo A      Nome @      Valore ${dns.ip}`,
            `  Tipo CNAME  Nome www    Valore ${dns.cname}`,
            "",
            "Se ci sono altri record A su @ o www, li rimuova. Dopo il salvataggio possono servire da pochi minuti a qualche ora. Se preferisce, mi risponda con l'accesso al pannello e lo faccio io.",
            "",
        );
    } else if (row.domain && row.domain_mode === "buy") {
        lines.push(`Registro io il dominio ${row.domain} e la avviso appena il sito è online lì (di solito entro 24 ore).`, "");
    } else {
        lines.push("Mi risponda a questa email con il nome del dominio che vuole usare e penso io al resto.", "");
    }
    lines.push("Per qualsiasi modifica ai testi o alle foto mi scriva pure rispondendo a questa email.", "", `${site.owner}`, site.url);
    try {
        await resend.emails.send({
            from: getNewsletterFrom(),
            to: row.customer_email,
            replyTo: site.email,
            subject: `Il sito di ${row.name} è attivo`,
            text: lines.join("\n"),
        });
    } catch (err) {
        console.error("[site-sale] welcome email failed:", (err as Error).message);
    }
}
