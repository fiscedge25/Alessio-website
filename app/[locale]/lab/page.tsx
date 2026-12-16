import { getTranslations, setRequestLocale } from "next-intl/server";
import Navbar from "@/components/hub/Navbar";
import Footer from "@/components/hub/Footer";
import Lab from "@/components/hub/Lab";
import IdeaBox from "@/components/hub/IdeaBox";
import GitHubSection from "@/components/hub/GitHubSection";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/hub";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "hub.lab" });
    return {
        title: `${t("title")} — BuiltWithSabba`,
        description: t("intro"),
        alternates: {
            canonical: `${site.url}/${locale}/lab`,
            languages: { en: `${site.url}/en/lab`, it: `${site.url}/it/lab` },
        },
    };
}

export default async function LabPage({ params }: { params: Promise<{ locale: Locale }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations("hub");

    return (
        <>
            <Navbar />
            <main className="pt-16">
                <Lab
                    locale={locale}
                    title={t("lab.title")}
                    intro={t("lab.intro")}
                    line2={t("lab.line2")}
                    view={t("common.view")}
                />
                <IdeaBox locale={locale} />
                <GitHubSection
                    title={t("github.title")}
                    intro={t("github.intro")}
                    explore={t("github.explore")}
                    updated={t("github.updated")}
                />
            </main>
            <Footer />
        </>
    );
}
