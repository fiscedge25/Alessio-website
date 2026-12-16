import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { site } from "@/lib/site";
import TrackedLink from "./TrackedLink";

export default function CallButton({ source }: { source: "hero" | "home_call" }) {
    const t = useTranslations("hub.freeCall");
    const label = t(site.bookingUrl ? "cta" : "request");
    const content = <>{label}<ArrowRight size={16} aria-hidden="true" /></>;

    return site.bookingUrl ? (
        <TrackedLink
            href={site.bookingUrl}
            event="lead_book"
            detail={{ need: source }}
            className="btn btn-primary"
        >
            {content}
        </TrackedLink>
    ) : (
        <a
            href={`mailto:${site.email}?subject=${encodeURIComponent(t("eyebrow"))}`}
            className="btn btn-primary"
        >
            {content}
        </a>
    );
}
