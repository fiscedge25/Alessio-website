// ─── Shared hub primitives ─────────────────────────────────────────────────
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { ProjectStatus } from "@/lib/hub";

// Tone maps to the badge variants in globals.css. Only LIVE and BUILDING
// carry colour — everything else stays monochrome on purpose.
const BADGE_TONE: Record<ProjectStatus, string> = {
    LIVE: "badge-live",
    BUILDING: "badge-building",
    EXPERIMENT: "",
    ARCHIVED: "",
};

export function StatusBadge({ status, activeDevelopment }: { status: ProjectStatus; activeDevelopment?: boolean }) {
    const t = useTranslations("hub.project.status");
    const pulsing = status === "BUILDING" || status === "LIVE";
    return (
        <span className={`badge ${BADGE_TONE[status]}`}>
            <span
                className={
                    pulsing
                        ? "status-dot"
                        : "inline-block h-1.5 w-1.5 rounded-full border border-current opacity-60"
                }
                aria-hidden="true"
            />
            {t(status)}{activeDevelopment && ` · ${t("active")}`}
        </span>
    );
}

/** Tech stack as chips instead of a "·"-joined string. */
export function TechTags({ items }: { items: string[] }) {
    return (
        <ul className="flex flex-wrap gap-1.5">
            {items.map((t) => (
                <li key={t} className="tag">
                    {t}
                </li>
            ))}
        </ul>
    );
}

export function SectionHeading({
    index,
    eyebrow,
    title,
    intro,
}: {
    index: string;
    eyebrow: string;
    title: string;
    intro?: string;
}) {
    return (
        <div className="mb-10 md:mb-14">
            <span className="accent-bar mb-5" aria-hidden="true" />
            <p className="font-mono-meta text-[11px] uppercase text-[color:var(--muted)] mb-4">
                <span className="index-num">{index}</span>
                <span className="mx-2 opacity-40">—</span>
                {eyebrow}
            </p>
            <h2
                className="font-display text-[color:var(--ink)]"
                style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)", lineHeight: 1.05 }}
            >
                {title}
            </h2>
            {intro && (
                <p className="mt-4 max-w-xl text-base md:text-lg leading-relaxed text-[color:var(--muted)]">
                    {intro}
                </p>
            )}
        </div>
    );
}

// Mono label above a home section heading: "01 — Services". Gives the page a
// quiet, technical rhythm without adding decoration.
export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
    return (
        <p className="mb-4 flex items-center gap-3 font-mono-meta text-[11px] uppercase text-[color:var(--muted)]">
            <span className="text-[color:var(--accent)]">{index}</span>
            <span aria-hidden="true" className="h-px w-8 bg-[color:var(--line)]" />
            {children}
        </p>
    );
}
