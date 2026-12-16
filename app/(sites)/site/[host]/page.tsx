import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { normalizeDomain } from "@/lib/vercel-domains";
import SiteView, { SITE_COLUMNS, siteCopy, type SiteProspect } from "../../SiteView";

// A client's site on their own domain. The middleware rewrites
// https://idraulicorossi.it/ → /site/idraulicorossi.it (only for domains of paid clients).
export const dynamic = "force-dynamic";

const load = cache(async (host: string): Promise<SiteProspect | null> => {
    const domain = normalizeDomain(decodeURIComponent(host));
    const supabase = getSupabaseAdmin();
    if (!domain || !supabase) return null;
    const { data } = await supabase.from("prospects").select(SITE_COLUMNS).eq("domain", domain).not("paid_at", "is", null).maybeSingle();
    return (data as SiteProspect) ?? null;
});

type Params = Promise<{ host: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { host } = await params;
    const p = await load(host);
    if (!p) return { title: "Sito non trovato", robots: { index: false } };
    const c = siteCopy(p);
    const url = `https://${normalizeDomain(decodeURIComponent(host))}`;
    return {
        title: `${p.name}${p.category ? ` · ${p.category}` : ""}${p.zone ? ` a ${p.zone}` : ""}`,
        description: c.intro,
        alternates: { canonical: url },
        robots: { index: true, follow: true },
        openGraph: { title: p.name, description: c.intro, type: "website", locale: "it_IT", url },
    };
}

export default async function ClientSite({ params }: { params: Params }) {
    const { host } = await params;
    const p = await load(host);
    if (!p) notFound();
    return <SiteView p={p} slug={p.demo_slug ?? ""} mode="live" />;
}
