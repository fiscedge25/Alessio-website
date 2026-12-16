import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentSessionId } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { placesConfigured } from "@/lib/places";
import { sitePrice } from "@/lib/site-sale";
import type { Prospect } from "@/lib/prospects";
import { AdminShell } from "../ui";
import SearchPanel from "./SearchPanel";
import ProspectTable from "./ProspectTable";

export const dynamic = "force-dynamic";
// A search run makes many Places API calls; give the server action room.
export const maxDuration = 300;
export const metadata: Metadata = { title: "Prospect — BuiltWithSabba", robots: { index: false, follow: false } };

const PAGE = 1000;
const MAX_ROWS = 10_000;

export default async function ProspectsPage() {
    if (!(await currentSessionId())) redirect("/en/login");
    const supabase = getSupabaseAdmin();
    if (!supabase) return <AdminShell>Supabase non è configurato.</AdminShell>;

    // PostgREST caps a response at 1000 rows: page through.
    const prospects: Prospect[] = [];
    let dbError: string | null = null;
    for (let from = 0; from < MAX_ROWS; from += PAGE) {
        const { data, error } = await supabase
            .from("prospects")
            .select("*")
            .order("score", { ascending: false })
            .order("reviews", { ascending: false })
            .range(from, from + PAGE - 1);
        if (error) {
            dbError = error.message;
            break;
        }
        prospects.push(...((data ?? []) as Prospect[]));
        if (!data || data.length < PAGE) break;
    }

    return (
        <AdminShell>
            {dbError ? (
                <div className="card p-6">
                    <p className="text-red-500">Impossibile caricare i prospect: {dbError}</p>
                    <p className="mt-2 text-sm text-[color:var(--muted)]">
                        Esegui <code>supabase/prospects.sql</code> nell&apos;SQL editor di Supabase.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    <SearchPanel placesReady={placesConfigured()} />
                    <ProspectTable initial={prospects} defaultPrice={sitePrice({})} />
                </div>
            )}
        </AdminShell>
    );
}
