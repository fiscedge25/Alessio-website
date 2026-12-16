import type { Metadata } from "next";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase";
import { ADMIN_COOKIE } from "@/lib/admin-auth";
import { sitePrice } from "@/lib/site-sale";
import SiteView, { SITE_COLUMNS, siteCopy, type SiteProspect } from "../../SiteView";

export const dynamic = "force-dynamic";

type DemoRow = SiteProspect & { paid_at: string | null; price_cents: number | null; domain: string | null; domain_status: string | null };

const load = cache(async (slug: string): Promise<DemoRow | null> => {
    const supabase = getSupabaseAdmin();
    if (!supabase || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
    const { data } = await supabase
        .from("prospects")
        .select(`${SITE_COLUMNS}, paid_at, price_cents, domain, domain_status`)
        .eq("demo_slug", slug)
        .maybeSingle();
    return (data as DemoRow) ?? null;
});

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const p = await load((await params).slug);
    if (!p) return { title: "Anteprima non trovata" };
    const c = siteCopy(p);
    return {
        title: `${p.name}${p.zone ? ` · ${p.zone}` : ""}`,
        description: c.intro,
        robots: { index: false, follow: false },
        openGraph: { title: p.name, description: c.intro, type: "website", locale: "it_IT" },
    };
}

const BOT = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|skype|linkedin|embedly|vercel/i;

/** Counts real visits only: no link-preview bots, no visits from the logged-in dashboard. */
async function countView(slug: string) {
    const [h, c] = await Promise.all([headers(), cookies()]);
    if (c.get(ADMIN_COOKIE) || BOT.test(h.get("user-agent") ?? "")) return;
    await getSupabaseAdmin()
        ?.rpc("increment_demo_view", { p_slug: slug })
        .then(({ error }) => error && console.error("[demo] view count failed:", error.message));
}

export default async function DemoPage({ params }: { params: Params }) {
    const { slug } = await params;
    const p = await load(slug);
    if (!p) notFound();

    // Sold and live on its own domain: the preview link now points there.
    if (p.paid_at && p.domain && p.domain_status === "active") redirect(`https://${p.domain}`);

    const sold = !!p.paid_at;
    if (!sold) await countView(slug);
    return <SiteView p={p} slug={slug} mode={sold ? "live" : "demo"} priceCents={sitePrice(p)} />;
}
