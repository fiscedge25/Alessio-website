import { getTranslations, setRequestLocale } from "next-intl/server";
import Navbar from "@/components/hub/Navbar";
import Footer from "@/components/hub/Footer";
import SelectedProjects from "@/components/hub/SelectedProjects";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/hub";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "hub.projects" });
    return {
        title: `${t("archive")} — BuiltWithSabba`,
        description: t("intro"),
        alternates: {
            canonical: `${site.url}/${locale}/projects`,
            languages: { en: `${site.url}/en/projects`, it: `${site.url}/it/projects` },
        },
    };
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: Locale }> }) {
    const { locale } = await params;
    setRequestLocale(locale);

    return (
        <>
            <Navbar />
            <main className="pt-16 md:pt-20">
                <SelectedProjects locale={locale} archive />
            </main>
            <Footer compact />
        </>
    );
}
