import { useTranslations } from "next-intl";
import { Bot, Globe, Rocket, Wrench } from "lucide-react";
import { SectionLabel } from "./primitives";

const offers = [
    { key: "tool", Icon: Wrench },
    { key: "mvp", Icon: Rocket },
    { key: "web", Icon: Globe },
    { key: "ai", Icon: Bot },
] as const;

export default function Services() {
    const t = useTranslations("hub.services");
    const l = useTranslations("hub.home.labels");

    return (
        <section id="services" aria-labelledby="services-title" className="scroll-mt-20 px-5 py-12 md:px-8 md:py-16">
            <div className="mx-auto max-w-6xl">
                <SectionLabel index="02">{l("services")}</SectionLabel>
                <h2 id="services-title" className="home-heading">{t("title")}</h2>
                <p className="mt-3 max-w-2xl leading-relaxed text-[color:var(--muted)]">{t("intro")}</p>
                {/* One panel split by hairlines reads like a spec sheet, not a row of floating cards. */}
                <div className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] border rule bg-[color:var(--line)] sm:grid-cols-2 lg:grid-cols-4">
                    {offers.map(({ key, Icon }, i) => (
                        <article key={key} className="flex flex-col bg-[color:var(--paper-elevated)] p-6">
                            <div className="flex items-center justify-between">
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg border rule text-[color:var(--accent)]">
                                    <Icon size={17} aria-hidden="true" />
                                </span>
                                <span className="font-mono-meta text-[11px] text-[color:var(--muted)]" aria-hidden="true">
                                    0{i + 1}
                                </span>
                            </div>
                            <h3 className="mt-6 font-display text-lg text-[color:var(--ink)]">{t(`${key}.title`)}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">{t(`${key}.body`)}</p>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
