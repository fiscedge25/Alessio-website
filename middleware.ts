import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

// Client sites live on this same deployment: a request for a paid client's
// domain (https://idraulicorossi.it/…) is rewritten to /site/<domain>.
// Only hosts found in the prospects table are rewritten; any other host —
// including this site's own domains — goes through the normal routing, so a
// misconfigured list can't take the main site down.

const ownHosts = new Set(
    [process.env.NEXT_PUBLIC_SITE_URL, ...(process.env.MAIN_HOSTS ?? "").split(",")]
        .map((v) => (v ?? "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "").toLowerCase())
        .filter(Boolean),
);

const TTL = 60_000;
const cache = new Map<string, { site: boolean; at: number }>();

async function isClientDomain(domain: string): Promise<boolean> {
    const hit = cache.get(domain);
    if (hit && Date.now() - hit.at < TTL) return hit.site;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return false;
    let site = false;
    try {
        const res = await fetch(`${url}/rest/v1/prospects?select=id&domain=eq.${encodeURIComponent(domain)}&paid_at=not.is.null&limit=1`, {
            headers: { apikey: key, Authorization: `Bearer ${key}` },
            cache: "no-store",
        });
        site = res.ok && ((await res.json()) as unknown[]).length > 0;
    } catch {
        site = false;
    }
    if (cache.size > 500) cache.clear();
    cache.set(domain, { site, at: Date.now() });
    return site;
}

export default async function middleware(request: NextRequest) {
    const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase().replace(/^www\./, "");
    const local = !host || host === "localhost" || host.endsWith(".localhost") || /^\d+\.\d+\.\d+\.\d+$/.test(host);
    if (!local && !ownHosts.has(host) && !host.endsWith(".vercel.app") && (await isClientDomain(host))) {
        const url = request.nextUrl.clone();
        url.pathname = `/site/${host}`;
        return NextResponse.rewrite(url);
    }
    return intl(request);
}

export const config = {
    // Match all pathnames except for /api, /_next, static files, favicon,
    // the /g/<id> gift links and the /demo, /site pages (no locale prefix).
    matcher: ["/((?!api|_next|_vercel|g/|demo/|site/|.*\\..*).*)"],
};
