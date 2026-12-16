import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { homeProjects, selectedProjects, type Locale } from "@/lib/hub";
import { SectionLabel, StatusBadge } from "./primitives";

export default function SelectedProjects({ locale, archive = false }: { locale: Locale; archive?: boolean }) {
    const t = useTranslations("hub.projects");
    const l = useTranslations("hub.home.labels");
    const Heading = archive ? "h1" : "h2";
    const projects = archive ? selectedProjects : homeProjects;

    return (
        <section id="projects" aria-labelledby="projects-title" className="scroll-mt-20 px-5 py-12 md:px-8 md:py-16">
            <div className="mx-auto max-w-6xl">
                {!archive && <SectionLabel index="01">{l("projects")}</SectionLabel>}
                <Heading id="projects-title" className="home-heading">{t(archive ? "archive" : "title")}</Heading>
                <div className="mt-7 grid gap-4 md:grid-cols-3">
                    {projects.map((project) => (
                        <article key={project.slug} className="card flex min-w-0 flex-col overflow-hidden">
                            {project.screenshot && (
                                <Image
                                    src={project.screenshot.src}
                                    alt={project.screenshot.alt[locale]}
                                    width={1440}
                                    height={900}
                                    sizes="(min-width: 1152px) 372px, (min-width: 768px) 33vw, 100vw"
                                    className="aspect-[8/5] w-full border-b rule object-cover"
                                />
                            )}
                            <div className="flex flex-1 flex-col items-start p-5">
                                <p className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)]">{project.category[locale]}</p>
                                <h3 className="mt-2 font-display text-2xl text-[color:var(--ink)]">{project.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">{project.description[locale]}</p>
                                <div className="mb-5 mt-4">
                                    <StatusBadge status={project.status} activeDevelopment={project.activeDevelopment} />
                                </div>
                                <Link
                                    href={`/${locale}/projects/${project.slug}`}
                                    aria-label={t("caseStudyLabel", { project: project.title })}
                                    className="u-link mt-auto inline-flex items-center gap-2 text-sm font-medium"
                                >
                                    {t("caseStudy")}
                                    <ArrowRight size={15} aria-hidden="true" />
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
                {!archive && (
                    <Link href={`/${locale}/projects`} className="u-link mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium">
                        {t("archive")}
                        <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                )}
            </div>
        </section>
    );
}
