import { useTranslations } from "next-intl";
import { site } from "@/lib/site";
import BinaryPortrait from "./BinaryPortrait";
import CallButton from "./CallButton";

export default function Hero() {
    const t = useTranslations("hub.hero");

    return (
        <section id="top" aria-label={t("aria")} className="px-5 pb-12 pt-28 md:px-8 md:pb-20 md:pt-36">
            <div className="mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
                <div className="min-w-0">
                    <p className="mb-5 font-mono-meta text-xs uppercase text-[color:var(--muted)]">
                        {site.owner} — {t("role")}
                    </p>
                    <h1 className="font-display text-[length:clamp(2.65rem,6.1vw,5.25rem)] leading-[0.98] text-[color:var(--ink)]">
                        {t("headlineLead")}{" "}
                        <span className="block text-[color:var(--accent)]">{t("headlineEnd")}</span>
                    </h1>
                    <p className="mt-5 max-w-xl text-base leading-relaxed text-[color:var(--muted)] md:text-xl">
                        {t("sub1")}
                    </p>
                    <div className="mt-7">
                        <CallButton source="hero" />
                    </div>
                    <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 font-mono-meta text-[11px] uppercase text-[color:var(--muted)]">
                        {t("proof").split(" · ").map((item) => (
                            <li key={item} className="flex items-center gap-2">
                                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[color:var(--accent)]" />
                                {item}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="w-full min-w-0 max-w-sm lg:ml-auto lg:max-w-none">
                    <BinaryPortrait />
                </div>
            </div>
        </section>
    );
}
