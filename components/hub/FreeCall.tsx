import { useTranslations } from "next-intl";
import CallButton from "./CallButton";

// Same dark terminal frame as the hero portrait, so the closing call-to-action
// feels like part of the product rather than a generic card.
export default function FreeCall() {
    const t = useTranslations("hub.freeCall");

    return (
        <section
            id="call"
            aria-labelledby="call-title"
            className="scroll-mt-20 overflow-hidden rounded-[var(--radius-card)] border"
            style={{ background: "#0d1117", borderColor: "#21262d" }}
        >
            <div className="flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: "#21262d" }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: "#ff5f57" }} aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: "#febc2e" }} aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: "#28c840" }} aria-hidden="true" />
                <span className="ml-2 truncate font-mono-meta text-[11px]" style={{ color: "#8b949e" }}>
                    sabba@builtwithsabba: ~/call
                </span>
            </div>
            <div className="p-6 md:p-8">
                <p className="font-mono-meta text-xs uppercase" style={{ color: "#58a6ff" }}>
                    <span aria-hidden="true" style={{ color: "#3fb950" }}>$ </span>
                    {t("eyebrow")}
                </p>
                <h2 id="call-title" className="mt-4 font-display text-3xl leading-tight" style={{ color: "#f0f6fc" }}>
                    {t("title")}
                </h2>
                <p className="mt-3 leading-relaxed" style={{ color: "#9da7b3" }}>{t("intro")}</p>
                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <CallButton source="home_call" />
                    <span className="font-mono-meta text-[11px] uppercase" style={{ color: "#8b949e" }}>{t("meta")}</span>
                </div>
            </div>
        </section>
    );
}
