import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { setRequestLocale, getTranslations } from "next-intl/server";
import Navbar from "@/components/hub/Navbar";
import Hero from "@/components/hub/Hero";
import Services from "@/components/hub/Services";
import FreeCall from "@/components/hub/FreeCall";
import SelectedProjects from "@/components/hub/SelectedProjects";
import Footer from "@/components/hub/Footer";
import { SectionLabel } from "@/components/hub/primitives";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/hub";

const steps = ["discover", "scope", "build", "launch"] as const;
const questions = ["costs", "maintenance", "changes", "ownership", "existing"] as const;

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations("hub.home");
    const l = await getTranslations("hub.home.labels");

    return (
        <>
            <Navbar />
            <main>
                <Hero />
                <SelectedProjects locale={locale} />
                <Services />
                <section id="process" aria-labelledby="process-title" className="scroll-mt-20 px-5 py-12 md:px-8 md:py-16">
                    <div className="mx-auto max-w-6xl border-t rule pt-12 md:pt-16">
                        <SectionLabel index="03">{l("process")}</SectionLabel>
                        <h2 id="process-title" className="home-heading">{t("process.title")}</h2>
                        <ol className="mt-7 grid gap-x-7 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                            {steps.map((step, index) => (
                                <li key={step} className="border-t rule pt-4">
                                    <span className="font-mono-meta text-xs text-[color:var(--accent)]" aria-hidden="true">0{index + 1}</span>
                                    <h3 className="mt-2 font-display text-xl text-[color:var(--ink)]">{t(`process.${step}.title`)}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">{t(`process.${step}.body`)}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>
                <section id="about" aria-labelledby="about-title" className="scroll-mt-20 px-5 py-12 md:px-8 md:py-16">
                    <div className="mx-auto grid max-w-6xl items-center gap-6 rounded-[var(--radius-card)] border rule bg-[color:var(--surface)] p-6 sm:grid-cols-[10rem_1fr] md:gap-9 md:p-9">
                        <Image
                            src="/images/profile.jpg"
                            alt={site.owner}
                            width={192}
                            height={192}
                            className="aspect-square w-28 rounded-2xl object-cover sm:w-40"
                        />
                        <div>
                            <p className="mb-2 font-mono-meta text-xs uppercase text-[color:var(--muted)]">{t("about.role")}</p>
                            <h2 id="about-title" className="home-heading">{site.owner}</h2>
                            <p className="mt-3 max-w-2xl leading-relaxed text-[color:var(--muted)]">{t("about.body")}</p>
                            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
                                <a href={site.linkedin.url} className="u-link inline-flex items-center gap-1">
                                    LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
                                </a>
                                <Link href={`/${locale}/lab`} className="u-link">{t("about.lab")}</Link>
                                <Link href={`/${locale}/notes`} className="u-link">{t("about.notes")}</Link>
                            </div>
                        </div>
                    </div>
                </section>
                <section id="contact" aria-labelledby="faq-title" className="scroll-mt-20 px-5 pb-16 pt-12 md:px-8 md:pb-24 md:pt-16">
                    <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
                        <div>
                            <SectionLabel index="04">{l("faq")}</SectionLabel>
                            <h2 id="faq-title" className="home-heading">{t("faq.title")}</h2>
                            <div className="mt-6 border-t rule">
                                {questions.map((question) => (
                                    <details key={question} className="faq-item group border-b rule">
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-[color:var(--ink)]">
                                            {t(`faq.${question}.title`)}
                                            <Plus
                                                size={16}
                                                aria-hidden="true"
                                                className="shrink-0 text-[color:var(--muted)] transition-transform duration-200 group-open:rotate-45"
                                            />
                                        </summary>
                                        <p className="pb-4 text-sm leading-relaxed text-[color:var(--muted)]">
                                            {t(`faq.${question}.body`)}
                                        </p>
                                    </details>
                                ))}
                            </div>
                        </div>
                        <FreeCall />
                    </div>
                </section>
            </main>
            <Footer compact />
        </>
    );
}
