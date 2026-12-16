// ─── Prospecting — local businesses without a (real) website ────────────────
// Shared by the dashboard pages, server actions and client components.
// Safe to import from client components (no secrets, no server code).

export const PROSPECT_STATUSES = ["new", "contacted", "interested", "client", "discarded"] as const;
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number];

export const PROSPECT_STATUS_LABEL: Record<ProspectStatus, string> = {
    new: "Da contattare",
    contacted: "Contattato",
    interested: "Interessato",
    client: "Cliente",
    discarded: "Scartato",
};

export const PROSPECT_STATUS_COLOR: Record<ProspectStatus, string> = {
    new: "#0071e3",
    contacted: "#d97706",
    interested: "#8e44ad",
    client: "#1d8127",
    discarded: "#86868b",
};

export type SiteKind = "none" | "social" | "site";

export const SITE_KIND_LABEL: Record<SiteKind, string> = {
    none: "Nessun sito",
    social: "Solo social",
    site: "Ha un sito",
};

export interface Prospect {
    id: string;
    place_id: string;
    created_at: string;
    updated_at: string;
    name: string;
    category: string | null;
    address: string | null;
    zone: string | null;
    phone: string | null;
    website: string | null;
    site_kind: SiteKind;
    rating: number | null;
    reviews: number;
    maps_url: string | null;
    lat: number | null;
    lng: number | null;
    business_status: string | null;
    emails: string[] | null;
    score: number;
    source: string;
    query: string | null;
    status: ProspectStatus;
    notes: string | null;
    contacted_at: string | null;
    // Demo site (supabase/prospects-demo.sql)
    demo_slug?: string | null;
    demo?: import("@/lib/demo").DemoContent | null;
    demo_created_at?: string | null;
    demo_views?: number;
    demo_last_view_at?: string | null;
    // Sale (supabase/prospects-sale.sql)
    price_cents?: number | null;
    paid_at?: string | null;
    amount_paid?: number | null;
    customer_name?: string | null;
    customer_email?: string | null;
    customer_phone?: string | null;
    domain?: string | null;
    domain_mode?: "own" | "buy" | null;
    domain_status?: "to_buy" | "dns" | "active" | "error" | null;
    domain_note?: string | null;
}

export const DOMAIN_STATUS_LABEL: Record<NonNullable<Prospect["domain_status"]>, string> = {
    to_buy: "Da comprare",
    dns: "In attesa DNS",
    active: "Online",
    error: "Errore",
};

/** A business as it comes out of a search or an import, before scoring. */
export interface ProspectInput {
    place_id: string;
    name: string;
    category?: string | null;
    address?: string | null;
    zone?: string | null;
    phone?: string | null;
    website?: string | null;
    rating?: number | null;
    reviews?: number | null;
    maps_url?: string | null;
    lat?: number | null;
    lng?: number | null;
    business_status?: string | null;
    emails?: string[] | null;
    source: string;
    query?: string | null;
}

export const CATEGORY_PRESETS = [
    "idraulico",
    "elettricista",
    "fabbro",
    "imbianchino",
    "muratore",
    "falegname",
    "condizionatori",
    "meccanico",
    "carrozzeria",
    "gommista",
    "parrucchiere",
    "barbiere",
    "estetista",
    "centro unghie",
    "tatuatore",
    "ristorante",
    "pizzeria",
    "trattoria",
    "bar",
    "pasticceria",
    "panificio",
    "macelleria",
    "fioraio",
    "lavanderia",
    "sartoria",
    "ferramenta",
    "ottico",
    "fisioterapista",
    "palestra",
    "veterinario",
    "toelettatura",
    "traslochi",
    "impresa di pulizie",
    "giardiniere",
    "autoscuola",
    "B&B",
] as const;

export const ROME_ZONES = [
    "Centro Storico",
    "Prati",
    "Trastevere",
    "Testaccio",
    "Ostiense",
    "Garbatella",
    "San Giovanni",
    "Esquilino",
    "San Lorenzo",
    "Pigneto",
    "Centocelle",
    "Prenestino",
    "Tuscolano",
    "Appio Latino",
    "Cinecittà",
    "Don Bosco",
    "Monteverde",
    "Portuense",
    "Marconi",
    "Magliana",
    "EUR",
    "Laurentino",
    "Torrino",
    "Balduina",
    "Monte Mario",
    "Primavalle",
    "Aurelio",
    "Boccea",
    "Parioli",
    "Flaminio",
    "Salario",
    "Trieste",
    "Nomentano",
    "Talenti",
    "Montesacro",
    "Tiburtino",
    "Torre Angela",
    "Tor Bella Monaca",
    "Ostia",
    "Acilia",
    "Cassia",
] as const;

/** Hosts that mean "no real website": social profiles, directories, link pages, free builders. */
const WEAK_HOSTS = [
    "facebook.com",
    "fb.com",
    "fb.me",
    "instagram.com",
    "tiktok.com",
    "linktr.ee",
    "linkin.bio",
    "wa.me",
    "whatsapp.com",
    "t.me",
    "paginegialle.it",
    "paginebianche.it",
    "tripadvisor.",
    "thefork.",
    "deliveroo.",
    "justeat.",
    "glovoapp.com",
    "booking.com",
    "treatwell.",
    "uala.",
    "business.site",
    "g.page",
    "sites.google.com",
    "wixsite.com",
    "jimdosite.com",
    "webnode.",
    "altervista.org",
];

export function classifyWebsite(url: string | null | undefined): SiteKind {
    const raw = (url ?? "").trim();
    if (!raw) return "none";
    let host = raw.toLowerCase();
    try {
        host = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.toLowerCase();
    } catch {
        /* keep the raw string */
    }
    return WEAK_HOSTS.some((h) => host.includes(h)) ? "social" : "site";
}

/** Italian mobiles (+39 3xx…) are the only ones reachable on WhatsApp. */
export function isMobile(phone: string | null | undefined): boolean {
    const d = (phone ?? "").replace(/\D/g, "");
    const local = d.startsWith("39") && d.length >= 11 ? d.slice(2) : d;
    return /^3\d{8,9}$/.test(local);
}

/** Digits for a wa.me link (country code, no +). */
export function waNumber(phone: string): string {
    const d = phone.replace(/\D/g, "");
    return d.startsWith("39") && d.length >= 11 ? d : `39${d}`;
}

export const isClosed = (status: string | null | undefined) => /closed|chius/i.test(status ?? "");

/**
 * 0–100: how good a prospect is. No site matters most, then proof the business
 * is alive and liked (reviews, rating), then a way to reach it.
 */
export function scoreProspect(p: { site_kind: SiteKind; reviews: number; rating: number | null; phone: string | null; business_status: string | null }): number {
    if (isClosed(p.business_status)) return 0;
    let s = p.site_kind === "none" ? 40 : p.site_kind === "social" ? 30 : 0;
    const r = p.reviews;
    s += r >= 100 ? 30 : r >= 50 ? 25 : r >= 20 ? 18 : r >= 10 ? 12 : r >= 3 ? 6 : 0;
    const g = p.rating ?? 0;
    s += g >= 4.5 ? 15 : g >= 4 ? 10 : g >= 3.5 ? 5 : 0;
    if (p.phone) s += isMobile(p.phone) ? 15 : 10;
    return Math.min(100, s);
}

/** Turns a search/import row into the columns we store (status and notes are never sent). */
export function toRow(p: ProspectInput) {
    const site_kind = classifyWebsite(p.website);
    const reviews = Math.max(0, Math.round(Number(p.reviews) || 0));
    const rating = p.rating != null && Number.isFinite(Number(p.rating)) ? Math.round(Number(p.rating) * 10) / 10 : null;
    const phone = p.phone?.trim() || null;
    const business_status = p.business_status?.trim() || null;
    return {
        place_id: p.place_id,
        name: p.name.trim().slice(0, 300),
        category: p.category?.trim() || null,
        address: p.address?.trim() || null,
        zone: p.zone?.trim() || null,
        phone,
        website: p.website?.trim() || null,
        site_kind,
        rating,
        reviews,
        maps_url: p.maps_url || null,
        lat: p.lat ?? null,
        lng: p.lng ?? null,
        business_status,
        emails: p.emails?.length ? p.emails : null,
        score: scoreProspect({ site_kind, reviews, rating, phone, business_status }),
        source: p.source,
        query: p.query ?? null,
        updated_at: new Date().toISOString(),
    };
}

export const DEFAULT_WA_TEMPLATE =
    "Buongiorno, sono Alessio, sviluppatore web di Roma. Ho visto che {nome} ha ottime recensioni su Google ma non ha ancora un sito, così gliene ho preparato un'anteprima gratuita: {link}\n\nSe le piace possiamo metterlo online in pochi giorni. Mi dica lei!";
