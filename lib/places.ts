import "server-only";
import type { ProspectInput } from "@/lib/prospects";

// Google Places API (New) — Text Search. One call returns up to 20 places;
// nextPageToken gives up to 3 pages (60 results) per query. Asking for
// website/phone/rating bills the "Text Search Enterprise" SKU, so the field
// mask is kept to exactly what we store.
const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.internationalPhoneNumber",
    "places.nationalPhoneNumber",
    "places.websiteUri",
    "places.rating",
    "places.userRatingCount",
    "places.businessStatus",
    "places.primaryTypeDisplayName",
    "places.googleMapsUri",
    "places.location",
    "nextPageToken",
].join(",");

interface PlaceResult {
    id: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    internationalPhoneNumber?: string;
    nationalPhoneNumber?: string;
    websiteUri?: string;
    rating?: number;
    userRatingCount?: number;
    businessStatus?: string;
    primaryTypeDisplayName?: { text?: string };
    googleMapsUri?: string;
    location?: { latitude?: number; longitude?: number };
}

export const placesConfigured = () => !!process.env.GOOGLE_PLACES_API_KEY;

export async function searchPlaces(
    textQuery: string,
    opts: { maxPages: number; category: string; zone: string },
): Promise<{ places: ProspectInput[]; calls: number; error?: string }> {
    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) return { places: [], calls: 0, error: "GOOGLE_PLACES_API_KEY mancante" };

    const places: ProspectInput[] = [];
    let pageToken: string | undefined;
    let calls = 0;
    for (let page = 0; page < opts.maxPages; page++) {
        const res = await fetch(ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELD_MASK },
            body: JSON.stringify({ textQuery, languageCode: "it", regionCode: "IT", pageSize: 20, ...(pageToken ? { pageToken } : {}) }),
            cache: "no-store",
        });
        calls++;
        if (!res.ok) {
            const body = await res.text().catch(() => "");
            let msg = body.slice(0, 300);
            try {
                msg = JSON.parse(body)?.error?.message ?? msg;
            } catch {
                /* not JSON */
            }
            return { places, calls, error: `Places API ${res.status}: ${msg}` };
        }
        const json = (await res.json()) as { places?: PlaceResult[]; nextPageToken?: string };
        for (const p of json.places ?? []) {
            if (!p.id || !p.displayName?.text) continue;
            places.push({
                place_id: p.id,
                name: p.displayName.text,
                category: p.primaryTypeDisplayName?.text ?? opts.category,
                address: p.formattedAddress ?? null,
                zone: opts.zone,
                phone: p.internationalPhoneNumber ?? p.nationalPhoneNumber ?? null,
                website: p.websiteUri ?? null,
                rating: p.rating ?? null,
                reviews: p.userRatingCount ?? 0,
                maps_url: p.googleMapsUri ?? null,
                lat: p.location?.latitude ?? null,
                lng: p.location?.longitude ?? null,
                business_status: p.businessStatus ?? null,
                source: "places",
                query: textQuery,
            });
        }
        pageToken = json.nextPageToken;
        if (!pageToken) break;
    }
    return { places, calls };
}
