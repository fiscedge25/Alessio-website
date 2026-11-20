import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { templateContent, tradeFor, type DemoContent } from "@/lib/demo";

// Claude writes the demo copy from the facts we have. Anything it can't
// know (years in business, prices, 24h service, certifications) is off limits:
// the owner will read this page, and a made-up claim kills the pitch.

const DemoCopy = z.object({
    tagline: z.string().describe("Titolo hero, max 70 caratteri"),
    intro: z.string().describe("Sottotitolo, 1-2 frasi, max 200 caratteri"),
    about: z.string().describe("Paragrafo 'Chi siamo', 50-90 parole"),
    services: z
        .array(z.object({ title: z.string().describe("max 30 caratteri"), text: z.string().describe("1 frase, max 120 caratteri") }))
        .describe("4 servizi"),
    highlights: z.array(z.string().describe("max 30 caratteri")).describe("3 punti di forza brevi"),
    cta: z.string().describe("Testo del bottone principale, max 28 caratteri"),
});

const SYSTEM = `Scrivi i testi in italiano per il sito di una piccola attività locale. È un'anteprima che il titolare vedrà per la prima volta: deve sembrare scritta per lui, non generica.

Regole:
- Usa solo i fatti che ricevi (nome, categoria, zona, rating, numero di recensioni). Non inventare anni di esperienza, prezzi, orari, reperibilità 24h, certificazioni, nomi di persone, premi o marchi.
- I servizi suggeriti sono tipici del settore: riformulali in modo naturale, puoi adattarli ma resta su servizi ovvi per quel mestiere.
- Tono caldo, concreto, frasi brevi. Prima persona plurale ("facciamo", "ti aspettiamo"). Niente superlativi vuoti ("il migliore", "eccellenza", "leader").
- Cita la zona quando aiuta. Cita le recensioni solo se sono almeno 10 con rating di almeno 4.`;

let client: Anthropic | null = null;

export const demoAiConfigured = () => !!process.env.ANTHROPIC_API_KEY;

export async function generateDemoContent(p: {
    name: string;
    category: string | null;
    zone: string | null;
    address: string | null;
    rating: number | null;
    reviews: number;
}): Promise<{ content: DemoContent; error?: string }> {
    const fallback = templateContent(p);
    if (!demoAiConfigured()) return { content: fallback };
    client ??= new Anthropic();

    const trade = tradeFor(p.category, p.name);
    const facts = [
        `Nome: ${p.name}`,
        `Categoria: ${p.category || trade.noun}`,
        p.zone && `Zona: ${p.zone}`,
        p.address && `Indirizzo: ${p.address}`,
        p.rating != null && `Rating Google: ${p.rating} su 5`,
        `Recensioni Google: ${p.reviews}`,
        `Servizi tipici del settore: ${trade.services.map((s) => s.title).join(", ")}`,
        `Bottone tipico: ${trade.cta}`,
    ]
        .filter(Boolean)
        .join("\n");

    try {
        const res = await client.beta.messages.parse({
            model: "claude-opus-5-5",
            max_tokens: 8000,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            system: SYSTEM,
            output_config: { effort: "low", format: betaZodOutputFormat(DemoCopy) },
            messages: [{ role: "user", content: facts }],
        });
        const out = res.parsed_output;
        if (res.stop_reason === "refusal" || !out) return { content: fallback, error: "risposta AI non valida" };
        const clip = (v: string, n: number) => v.trim().slice(0, n);
        const services = out.services.slice(0, 6).map((s) => ({ title: clip(s.title, 40), text: clip(s.text, 160) }));
        return {
            content: {
                tagline: clip(out.tagline, 90) || fallback.tagline,
                intro: clip(out.intro, 260) || fallback.intro,
                about: clip(out.about, 900) || fallback.about,
                services: services.length >= 3 ? services : fallback.services,
                highlights: out.highlights.slice(0, 3).map((h) => clip(h, 40)).filter(Boolean).length === 3 ? out.highlights.slice(0, 3).map((h) => clip(h, 40)) : fallback.highlights,
                cta: clip(out.cta, 32) || fallback.cta,
                ai: true,
            },
        };
    } catch (e) {
        const msg = e instanceof Anthropic.APIError ? `API ${e.status}: ${e.message}` : (e as Error).message;
        console.error("[demo-ai] generation failed:", msg);
        return { content: fallback, error: msg.slice(0, 200) };
    }
}
