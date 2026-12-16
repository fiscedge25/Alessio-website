"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { site } from "@/lib/site";
import { track } from "@/lib/analytics";
import ThemeToggle from "../ThemeToggle";
import LanguageToggle from "../LanguageToggle";

const primary = [
    { key: "projects", href: "#projects" },
    { key: "services", href: "#services" },
    { key: "about", href: "#about" },
] as const;

const explore = [
    { key: "lab", href: "/lab" },
    { key: "notes", href: "/notes" },
    { key: "prompts", href: "/prompts" },
    { key: "gifts", href: "/gift" },
] as const;

const navLink = "inline-flex min-h-11 items-center gap-1 whitespace-nowrap font-mono-meta text-xs uppercase text-[color:var(--muted)] transition-colors hover:text-[color:var(--ink)] focus-visible:text-[color:var(--ink)]";

export default function Navbar() {
    const t = useTranslations("hub.nav");
    const locale = useLocale();
    const [open, setOpen] = useState(false);
    const dropdown = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        function closeOnOutsideClick(event: PointerEvent) {
            if (event.target instanceof Node && !dropdown.current?.contains(event.target)) {
                dropdown.current?.removeAttribute("open");
            }
        }
        document.addEventListener("pointerdown", closeOnOutsideClick);
        return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
    }, []);

    const closeMenus = () => {
        setOpen(false);
        dropdown.current?.removeAttribute("open");
    };

    const exploreLinks = explore.map(({ key, href }) => (
        <Link key={key} href={`/${locale}${href}`} onClick={closeMenus} className={navLink}>{t(key)}</Link>
    ));
    const github = (
        <a
            href={site.github.url}
            target="_blank"
            rel="noopener noreferrer"
            className={navLink}
            onClick={() => {
                closeMenus();
                track("github_click", { from: "nav" });
            }}
        >
            GitHub <ArrowUpRight size={13} aria-hidden="true" />
        </a>
    );
    const callHref = site.bookingUrl || `/${locale}#call`;
    const callText = t(site.bookingUrl ? "call" : "discovery");
    const callClass = `${navLink} rounded-full border rule px-4 font-medium text-[color:var(--ink)]`;
    function callLink() {
        return site.bookingUrl ? (
            <a href={callHref} target="_blank" rel="noopener noreferrer" className={callClass} onClick={() => {
                closeMenus();
                track("lead_book", { need: "nav" });
            }}>
                {callText}
            </a>
        ) : (
            <Link href={callHref} onClick={closeMenus} className={callClass}>{callText}</Link>
        );
    }

    return (
        <header
            className="fixed inset-x-0 top-0 z-50 border-b rule bg-[color:var(--nav-bg)] backdrop-blur-xl"
            onKeyDown={(event) => {
                if (event.key === "Escape") {
                    if (open) document.getElementById("mobile-menu-toggle")?.focus();
                    if (dropdown.current?.open) dropdown.current.querySelector("summary")?.focus();
                    closeMenus();
                }
            }}
        >
            <nav aria-label={t("aria")} className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-5 px-5 md:px-8">
                <Link
                    href={`/${locale}`}
                    onClick={closeMenus}
                    className="shrink-0 font-display text-[15px] uppercase tracking-[0.18em] text-[color:var(--ink)]"
                    aria-label="BuiltWithSabba — home"
                >
                    Sabba
                </Link>
                <div className="hidden items-center gap-4 md:flex lg:gap-6">
                    {primary.map(({ key, href }) => (
                        <Link key={key} href={`/${locale}${href}`} onClick={closeMenus} className={navLink}>{t(key)}</Link>
                    ))}
                    <details ref={dropdown} className="group relative">
                        <summary className={`${navLink} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                            {t("explore")} <ChevronDown size={13} className="group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <div className="absolute right-0 top-full flex min-w-36 flex-col rounded-xl border rule bg-[color:var(--paper-elevated)] px-4 py-1 shadow-[var(--card-shadow-hover)]">
                            {exploreLinks}
                            {github}
                        </div>
                    </details>
                    {callLink()}
                </div>
                <div className="flex items-center gap-1">
                    <LanguageToggle />
                    <ThemeToggle />
                    <button
                        id="mobile-menu-toggle"
                        type="button"
                        onClick={() => setOpen((value) => !value)}
                        aria-expanded={open}
                        aria-controls="mobile-menu"
                        aria-label={open ? t("close") : t("menu")}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center md:hidden"
                    >
                        {open ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </nav>
            <div id="mobile-menu" hidden={!open} className="max-h-[calc(100dvh-4rem)] overflow-auto border-t rule bg-[color:var(--paper)] px-5 py-3 md:hidden">
                <div className="grid grid-cols-2 gap-x-4">
                    {primary.map(({ key, href }) => (
                        <Link key={key} href={`/${locale}${href}`} onClick={closeMenus} className={navLink}>{t(key)}</Link>
                    ))}
                    <div className="justify-self-start">{callLink()}</div>
                    {exploreLinks}
                    {github}
                </div>
            </div>
        </header>
    );
}
