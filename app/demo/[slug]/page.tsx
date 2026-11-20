import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import {
    Bed,
    Brush,
    Cake,
    Car,
    Check,
    Coffee,
    Dumbbell,
    Flower2,
    Glasses,
    GraduationCap,
    Hammer,
    HardHat,
    HeartPulse,
    KeyRound,
    MapPin,
    MessageCircle,
    PaintRoller,
    PawPrint,
    Phone,
    Scissors,
    Shirt,
    Snowflake,
    Sparkles,
    Star,
    Store,
    Trees,
    Truck,
    UtensilsCrossed,
    Wrench,
    Zap,
    type LucideIcon,
} from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase";
import { ADMIN_COOKIE } from "@/lib/admin-auth";
import { site } from "@/lib/site";
import { capitalize, templateContent, tradeFor, type DemoContent, type TradeIcon } from "@/lib/demo";
import { isMobile, waNumber, type Prospect } from "@/lib/prospects";

export const dynamic = "force-dynamic";

const ICONS: Record<TradeIcon, LucideIcon> = {
    wrench: Wrench,
    zap: Zap,
    key: KeyRound,
    paint: PaintRoller,
    hardhat: HardHat,
    hammer: Hammer,
    snowflake: Snowflake,
    car: Car,
    scissors: Scissors,
    sparkles: Sparkles,
    utensils: UtensilsCrossed,
    coffee: Coffee,
    cake: Cake,
    flower: Flower2,
    shirt: Shirt,
    heart: HeartPulse,
    paw: PawPrint,
    dumbbell: Dumbbell,
    truck: Truck,
    broom: Brush,
    trees: Trees,
    store: Store,
    glasses: Glasses,
    school: GraduationCap,
    bed: Bed,
};

type DemoProspect = Pick<
    Prospect,
    "name" | "category" | "zone" | "address" | "phone" | "rating" | "reviews" | "maps_url" | "lat" | "lng" | "demo" | "demo_slug"
>;

const load = cache(async (slug: string): Promise<DemoProspect | null> => {
    const supabase = getSupabaseAdmin();
    if (!supabase || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
    const { data } = await supabase
        .from("prospects")
        .select("name, category, zone, address, phone, rating, reviews, maps_url, lat, lng, demo, demo_slug")
        .eq("demo_slug", slug)
        .maybeSingle();
    return (data as DemoProspect) ?? null;
});

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const p = await load((await params).slug);
    if (!p) return { title: "Anteprima non trovata" };
    const c = (p.demo as DemoContent | null) ?? templateContent(p);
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
    await countView(slug);

    const c = (p.demo as DemoContent | null) ?? templateContent(p);
    const trade = tradeFor(p.category, p.name);
    const Icon = ICONS[trade.icon];
    const color = trade.color;
    const tel = p.phone ? `tel:${p.phone.replace(/[^\d+]/g, "")}` : null;
    const wa = p.phone && isMobile(p.phone) ? `https://wa.me/${waNumber(p.phone)}` : null;
    const mapsQuery = p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : `${p.name} ${p.address ?? ""}`;
    const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(mapsQuery)}&z=16&output=embed`;
    const directions = p.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
    const showRating = p.rating != null && p.reviews > 0;
    const category = capitalize(p.category || trade.noun);

    // Banner contact for the business owner (Alessio).
    const ownerWa = process.env.DEMO_CONTACT_WHATSAPP?.replace(/\D/g, "");
    const ownerLink = ownerWa
        ? `https://wa.me/${ownerWa}?text=${encodeURIComponent(`Ciao Alessio, ho visto l'anteprima del sito di ${p.name}. Vorrei saperne di più.`)}`
        : `${site.url}/it/start?ref=demo-${slug}`;

    return (
        <div style={{ ["--c" as string]: color }} className="min-h-screen bg-white pb-20 md:pb-0">
            {/* Preview banner */}
            <div className="bg-[#111] text-white">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-2.5 text-center text-[13px] sm:flex-row sm:text-left">
                    <p className="text-white/80">
                        <span className="mr-2 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-white">Anteprima</span>
                        Sito di prova realizzato gratuitamente per {p.name}.
                    </p>
                    <a href={ownerLink} target="_blank" rel="noopener noreferrer" className="shrink-0 font-medium text-white underline underline-offset-4 hover:no-underline">
                        Ti piace? Mettiamolo online →
                    </a>
                </div>
            </div>

            {/* Nav */}
            <header className="sticky top-0 z-20 border-b border-black/5 bg-white/85 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
                    <a href="#top" className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: color }}>
                            <Icon size={18} />
                        </span>
                        <span className="truncate text-[15px] font-semibold tracking-tight">{p.name}</span>
                    </a>
                    <nav className="hidden items-center gap-7 text-sm text-black/60 md:flex">
                        <a href="#servizi" className="hover:text-black">Servizi</a>
                        <a href="#chi-siamo" className="hover:text-black">Chi siamo</a>
                        <a href="#contatti" className="hover:text-black">Contatti</a>
                    </nav>
                    {tel && (
                        <a href={tel} className="hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-white sm:inline-flex" style={{ background: color }}>
                            <Phone size={15} /> Chiama
                        </a>
                    )}
                </div>
            </header>

            {/* Hero */}
            <section id="top" className="relative overflow-hidden">
                <div className="absolute inset-0 -z-10" style={{ background: `radial-gradient(80% 60% at 85% 0%, color-mix(in srgb, ${color} 16%, white) 0%, white 70%)` }} />
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.25fr_1fr] md:py-24">
                    <div>
                        <p className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1 text-[13px] text-black/70">
                            <MapPin size={13} style={{ color }} /> {category}
                            {p.zone && <> · {p.zone}</>}
                        </p>
                        <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">{c.tagline}</h1>
                        <p className="mt-5 max-w-xl text-lg leading-relaxed text-black/65">{c.intro}</p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            {tel && (
                                <a href={tel} className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-medium text-white shadow-lg transition hover:opacity-90" style={{ background: color, boxShadow: `0 10px 30px -10px ${color}` }}>
                                    <Phone size={17} /> {c.cta}
                                </a>
                            )}
                            {wa && (
                                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-6 py-3.5 text-[15px] font-medium hover:border-black/25">
                                    <MessageCircle size={17} className="text-[#1fa855]" /> WhatsApp
                                </a>
                            )}
                            <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-6 py-3.5 text-[15px] font-medium hover:border-black/25">
                                <MapPin size={17} /> Come arrivare
                            </a>
                        </div>
                        {showRating && (
                            <a href={p.maps_url ?? directions} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-3 text-sm text-black/60 hover:text-black">
                                <Stars rating={p.rating!} />
                                <span>
                                    <strong className="text-black">{p.rating!.toFixed(1)}</strong> · {p.reviews} recensioni su Google
                                </span>
                            </a>
                        )}
                    </div>

                    <div className="relative hidden md:block">
                        <div className="aspect-[4/5] rounded-[32px] p-8 text-white shadow-2xl" style={{ background: `linear-gradient(150deg, ${color}, color-mix(in srgb, ${color} 55%, black))` }}>
                            <div className="flex h-full flex-col justify-between">
                                <Icon size={56} strokeWidth={1.5} className="opacity-90" />
                                <div>
                                    <p className="text-sm uppercase tracking-[0.2em] text-white/70">{category}</p>
                                    <p className="mt-2 text-3xl font-semibold leading-tight">{p.name}</p>
                                    <ul className="mt-6 space-y-2.5">
                                        {c.highlights.map((h) => (
                                            <li key={h} className="flex items-center gap-2.5 text-[15px] text-white/90">
                                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                                                    <Check size={12} />
                                                </span>
                                                {h}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Services */}
            <section id="servizi" className="bg-[#f6f6f8] py-20">
                <div className="mx-auto max-w-6xl px-4">
                    <p className="text-sm font-medium uppercase tracking-[0.18em]" style={{ color }}>
                        {trade.servicesTitle}
                    </p>
                    <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">Quello che possiamo fare per te</h2>
                    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {c.services.map((s) => (
                            <div key={s.title} className="rounded-3xl border border-black/5 bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
                                <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 12%, white)`, color }}>
                                    <Icon size={20} />
                                </span>
                                <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                                <p className="mt-2 text-[15px] leading-relaxed text-black/60">{s.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* About + reviews */}
            <section id="chi-siamo" className="py-20">
                <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-[1.4fr_1fr]">
                    <div>
                        <p className="text-sm font-medium uppercase tracking-[0.18em]" style={{ color }}>
                            Chi siamo
                        </p>
                        <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{p.name}</h2>
                        <p className="mt-5 text-lg leading-relaxed text-black/65">{c.about}</p>
                        <ul className="mt-8 grid gap-3 sm:grid-cols-3">
                            {c.highlights.map((h) => (
                                <li key={h} className="flex items-center gap-2.5 rounded-2xl border border-black/5 bg-[#f6f6f8] px-4 py-3 text-[15px] font-medium">
                                    <Check size={16} style={{ color }} />
                                    {h}
                                </li>
                            ))}
                        </ul>
                    </div>
                    {showRating ? (
                        <div className="flex flex-col justify-center rounded-[28px] border border-black/5 bg-[#f6f6f8] p-8 text-center">
                            <p className="text-6xl font-semibold tracking-tight">{p.rating!.toFixed(1)}</p>
                            <div className="mt-3 flex justify-center">
                                <Stars rating={p.rating!} size={22} />
                            </div>
                            <p className="mt-3 text-black/60">
                                Media di <strong className="text-black">{p.reviews} recensioni</strong> su Google
                            </p>
                            {p.maps_url && (
                                <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="mx-auto mt-6 inline-flex rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-medium hover:border-black/25">
                                    Leggi le recensioni
                                </a>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col justify-center rounded-[28px] p-8 text-white" style={{ background: color }}>
                            <Icon size={40} strokeWidth={1.5} />
                            <p className="mt-6 text-2xl font-semibold leading-snug">{c.cta}</p>
                            {tel && (
                                <a href={tel} className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium" style={{ color }}>
                                    <Phone size={15} /> {p.phone}
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </section>

            {/* Contacts */}
            <section id="contatti" className="bg-[#f6f6f8] py-20">
                <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-[1fr_1.3fr]">
                    <div>
                        <p className="text-sm font-medium uppercase tracking-[0.18em]" style={{ color }}>
                            Contatti
                        </p>
                        <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">Dove trovarci</h2>
                        <ul className="mt-8 space-y-5 text-[15px]">
                            {p.address && (
                                <li className="flex gap-3">
                                    <MapPin size={20} className="mt-0.5 shrink-0" style={{ color }} />
                                    <span>
                                        <span className="block font-medium">Indirizzo</span>
                                        <a href={directions} target="_blank" rel="noopener noreferrer" className="text-black/60 hover:text-black">
                                            {p.address}
                                        </a>
                                    </span>
                                </li>
                            )}
                            {p.phone && tel && (
                                <li className="flex gap-3">
                                    <Phone size={20} className="mt-0.5 shrink-0" style={{ color }} />
                                    <span>
                                        <span className="block font-medium">Telefono</span>
                                        <a href={tel} className="text-black/60 hover:text-black">
                                            {p.phone}
                                        </a>
                                    </span>
                                </li>
                            )}
                            {wa && (
                                <li className="flex gap-3">
                                    <MessageCircle size={20} className="mt-0.5 shrink-0 text-[#1fa855]" />
                                    <span>
                                        <span className="block font-medium">WhatsApp</span>
                                        <a href={wa} target="_blank" rel="noopener noreferrer" className="text-black/60 hover:text-black">
                                            Scrivici un messaggio
                                        </a>
                                    </span>
                                </li>
                            )}
                        </ul>
                    </div>
                    <div className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_4px_24px_rgba(0,0,0,0.05)]">
                        <iframe title={`Mappa ${p.name}`} src={mapEmbed} className="h-[340px] w-full md:h-full md:min-h-[380px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                    </div>
                </div>
            </section>

            <footer className="border-t border-black/5 py-8">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-[13px] text-black/50 sm:flex-row">
                    <p>
                        © {new Date().getFullYear()} {p.name}
                    </p>
                    <p>
                        Sito realizzato da{" "}
                        <a href={`${site.url}/it?ref=demo-${slug}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-black">
                            {site.owner}
                        </a>
                    </p>
                </div>
            </footer>

            {/* Mobile action bar */}
            {(tel || wa) && (
                <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-black/10 bg-white/95 p-3 backdrop-blur md:hidden">
                    {tel && (
                        <a href={tel} className="flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-[15px] font-medium text-white" style={{ background: color }}>
                            <Phone size={17} /> Chiama
                        </a>
                    )}
                    {wa && (
                        <a href={wa} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1fa855] py-3 text-[15px] font-medium text-white">
                            <MessageCircle size={17} /> WhatsApp
                        </a>
                    )}
                </div>
            )}
        </div>
    );
}

function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
    return (
        <span className="inline-flex gap-0.5" aria-label={`${rating} su 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} size={size} className={i <= Math.round(rating) ? "fill-[#f5a623] text-[#f5a623]" : "fill-black/10 text-black/10"} />
            ))}
        </span>
    );
}
