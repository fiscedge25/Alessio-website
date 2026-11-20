// ─── Demo sites for prospects ───────────────────────────────────────────────
// Trade profiles (colour, icon, typical services), the template copy used when
// AI is off or fails, and slug helpers. Safe to import from client components.

export interface DemoService {
    title: string;
    text: string;
}

export interface DemoContent {
    tagline: string;
    intro: string;
    about: string;
    services: DemoService[];
    highlights: string[];
    cta: string;
    /** true when Claude wrote it, false for the template */
    ai: boolean;
}

export type TradeIcon =
    | "wrench"
    | "zap"
    | "key"
    | "paint"
    | "hardhat"
    | "hammer"
    | "snowflake"
    | "car"
    | "scissors"
    | "sparkles"
    | "utensils"
    | "coffee"
    | "cake"
    | "flower"
    | "shirt"
    | "heart"
    | "paw"
    | "dumbbell"
    | "truck"
    | "broom"
    | "trees"
    | "store"
    | "glasses"
    | "school"
    | "bed";

export interface Trade {
    key: string;
    match: RegExp;
    icon: TradeIcon;
    color: string;
    /** What the business does, for the copy: "idraulico", "parrucchiere"… */
    noun: string;
    servicesTitle: string;
    services: DemoService[];
    highlights: string[];
    cta: string;
}

const s = (title: string, text: string): DemoService => ({ title, text });

export const TRADES: Trade[] = [
    {
        key: "plumber",
        match: /idraul|sanitari|spurg/i,
        icon: "wrench",
        color: "#0b63ce",
        noun: "idraulico",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Riparazione perdite", "Individuiamo e ripariamo perdite d'acqua, tubi e raccordi danneggiati."),
            s("Bagni e sanitari", "Installazione e sostituzione di sanitari, rubinetteria, box doccia e mobili bagno."),
            s("Scarichi e otturazioni", "Sblocchiamo lavandini, wc e scarichi intasati con attrezzatura professionale."),
            s("Caldaie e scaldabagni", "Installazione e sostituzione di scaldabagni e collegamenti dell'impianto."),
        ],
        highlights: ["Preventivi chiari", "Interventi a domicilio", "Lavoro pulito e ordinato"],
        cta: "Chiama per un intervento",
    },
    {
        key: "electrician",
        match: /elettric(?!.*auto)|impiant.*elettr/i,
        icon: "zap",
        color: "#d98a00",
        noun: "elettricista",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Impianti elettrici", "Realizzazione e rifacimento di impianti per case, negozi e uffici."),
            s("Guasti e cortocircuiti", "Ricerca guasti, salvavita che scattano, prese e interruttori non funzionanti."),
            s("Illuminazione", "Installazione di lampadari, faretti, LED e illuminazione esterna."),
            s("Citofoni e automazioni", "Citofoni, videocitofoni, cancelli automatici e piccoli impianti domotici."),
        ],
        highlights: ["Preventivi chiari", "Interventi a domicilio", "Lavori a regola d'arte"],
        cta: "Chiama per un intervento",
    },
    {
        key: "locksmith",
        match: /fabbr|serratur|chiav/i,
        icon: "key",
        color: "#334155",
        noun: "fabbro",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Apertura porte", "Apertura di porte e serrature bloccate senza danneggiarle, quando possibile."),
            s("Cambio serrature", "Sostituzione cilindri e serrature, anche di sicurezza europeo."),
            s("Porte blindate", "Installazione, riparazione e rivestimento di porte blindate."),
            s("Lavori in ferro", "Inferriate, cancelli, ringhiere e lavorazioni su misura."),
        ],
        highlights: ["Interventi a domicilio", "Preventivi chiari", "Lavori su misura"],
        cta: "Chiama ora",
    },
    {
        key: "painter",
        match: /imbianc|pittor|tinteggi|cartongess/i,
        icon: "paint",
        color: "#0f8b8d",
        noun: "imbianchino",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Tinteggiatura interni", "Pareti e soffitti di case e uffici, con protezione di mobili e pavimenti."),
            s("Facciate e esterni", "Tinteggiatura di facciate, balconi e parti comuni."),
            s("Decorazioni", "Effetti decorativi, stucchi e finiture speciali."),
            s("Cartongesso", "Controsoffitti, pareti divisorie e nicchie in cartongesso."),
        ],
        highlights: ["Preventivo gratuito", "Lavoro pulito", "Tempi rispettati"],
        cta: "Richiedi un preventivo",
    },
    {
        key: "builder",
        match: /murator|edil|ristruttur|impresa costr/i,
        icon: "hardhat",
        color: "#c2410c",
        noun: "impresa edile",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Ristrutturazioni", "Ristrutturazione completa o parziale di appartamenti e locali."),
            s("Bagni e cucine", "Rifacimento di bagni e cucine chiavi in mano."),
            s("Opere murarie", "Demolizioni, tramezzi, intonaci, massetti e pavimenti."),
            s("Manutenzioni", "Piccoli e grandi interventi di manutenzione per case e condomini."),
        ],
        highlights: ["Sopralluogo e preventivo", "Un unico referente", "Tempi chiari"],
        cta: "Richiedi un sopralluogo",
    },
    {
        key: "carpenter",
        match: /falegnam|mobil.*misura|serrament|infiss/i,
        icon: "hammer",
        color: "#8a5a2b",
        noun: "falegnameria",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Mobili su misura", "Cucine, armadi, librerie e arredi progettati sui tuoi spazi."),
            s("Porte e infissi", "Porte interne, finestre e serramenti in legno."),
            s("Restauro", "Restauro e riparazione di mobili e oggetti in legno."),
            s("Montaggi", "Montaggio e adattamento di arredi esistenti."),
        ],
        highlights: ["Lavori su misura", "Materiali scelti", "Preventivo chiaro"],
        cta: "Richiedi un preventivo",
    },
    {
        key: "hvac",
        match: /condizion|climatiz|caldai|termoidraul|riscaldam/i,
        icon: "snowflake",
        color: "#0891b2",
        noun: "tecnico climatizzazione",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Installazione climatizzatori", "Fornitura e installazione di condizionatori mono e multi split."),
            s("Manutenzione e pulizia", "Sanificazione filtri, ricarica gas e controlli periodici."),
            s("Caldaie", "Installazione, manutenzione e controllo fumi delle caldaie."),
            s("Riparazioni", "Diagnosi e riparazione di guasti su impianti di riscaldamento e raffrescamento."),
        ],
        highlights: ["Interventi a domicilio", "Preventivi chiari", "Assistenza dopo l'installazione"],
        cta: "Chiama per un preventivo",
    },
    {
        key: "auto",
        match: /meccan|officin|carrozz|gommist|elettrauto|autofficina|revision/i,
        icon: "car",
        color: "#b91c1c",
        noun: "officina",
        servicesTitle: "I nostri servizi",
        services: [
            s("Tagliando e manutenzione", "Tagliandi, cambio olio, filtri e controlli completi."),
            s("Diagnosi", "Diagnosi elettronica e ricerca guasti."),
            s("Freni e sospensioni", "Controllo e sostituzione di freni, ammortizzatori e frizione."),
            s("Gomme e carrozzeria", "Cambio gomme, convergenza e piccoli interventi di carrozzeria."),
        ],
        highlights: ["Preventivo prima del lavoro", "Ricambi di qualità", "Tempi chiari"],
        cta: "Prenota un controllo",
    },
    {
        key: "hair",
        match: /parrucch|barbier|hair|acconciat/i,
        icon: "scissors",
        color: "#9d174d",
        noun: "salone",
        servicesTitle: "I nostri servizi",
        services: [
            s("Taglio", "Tagli su misura per valorizzare il tuo viso e il tuo stile."),
            s("Colore", "Colore, schiariture, riflessi e trattamenti per capelli colorati."),
            s("Piega e styling", "Pieghe per tutti i giorni e acconciature per le occasioni speciali."),
            s("Trattamenti", "Trattamenti nutrienti e ristrutturanti per capelli sani."),
        ],
        highlights: ["Su appuntamento", "Prodotti professionali", "Consulenza personalizzata"],
        cta: "Prenota un appuntamento",
    },
    {
        key: "beauty",
        match: /estet|unghie|nail|beauty|tatu|spa|benesser|ciglia|massagg/i,
        icon: "sparkles",
        color: "#c0267a",
        noun: "centro estetico",
        servicesTitle: "Trattamenti",
        services: [
            s("Viso", "Pulizia del viso e trattamenti mirati per ogni tipo di pelle."),
            s("Mani e piedi", "Manicure, pedicure, semipermanente e ricostruzione unghie."),
            s("Corpo", "Massaggi e trattamenti corpo rilassanti e rimodellanti."),
            s("Epilazione", "Epilazione con cera e trattamenti per una pelle liscia."),
        ],
        highlights: ["Su appuntamento", "Prodotti professionali", "Ambiente curato"],
        cta: "Prenota un trattamento",
    },
    {
        key: "coffee",
        match: /\bbar\b|caff|gelat|bistrot/i,
        icon: "coffee",
        color: "#7c4a1e",
        noun: "bar",
        servicesTitle: "Da noi trovi",
        services: [
            s("Colazione", "Caffè, cappuccino e cornetti per iniziare bene la giornata."),
            s("Pranzo veloce", "Panini, tramezzini e piatti semplici per la pausa pranzo."),
            s("Aperitivo", "Drink e stuzzichini per il dopo lavoro."),
            s("Su ordinazione", "Vassoi e piccoli rinfreschi per uffici e feste."),
        ],
        highlights: ["Prodotti freschi", "Accoglienza di quartiere", "Aperti tutti i giorni"],
        cta: "Vieni a trovarci",
    },
    {
        key: "bakery",
        match: /pasticc|panific|forno|panett|dolc/i,
        icon: "cake",
        color: "#b45309",
        noun: "laboratorio",
        servicesTitle: "Da noi trovi",
        services: [
            s("Pane fresco", "Pane, pizze e focacce sfornati ogni giorno."),
            s("Pasticceria", "Dolci, paste e biscotti preparati nel nostro laboratorio."),
            s("Torte su ordinazione", "Torte per compleanni, cerimonie e occasioni speciali."),
            s("Specialità", "Prodotti della tradizione e ricette di stagione."),
        ],
        highlights: ["Produzione propria", "Ingredienti scelti", "Ordini su richiesta"],
        cta: "Ordina ora",
    },
    {
        key: "food",
        match: /ristor|pizzer|trattor|osteri|sushi|rosticc|gastronom|macell|salumer|enotec|pub|kebab|friggitor/i,
        icon: "utensils",
        color: "#b8452d",
        noun: "locale",
        servicesTitle: "Da noi trovi",
        services: [
            s("Cucina", "Piatti preparati con ingredienti freschi e ricette curate."),
            s("Asporto", "Ordina e passa a ritirare, pronto quando arrivi."),
            s("Eventi e gruppi", "Spazio per cene di gruppo, compleanni e ricorrenze."),
            s("Specialità della casa", "I piatti che i nostri clienti tornano a chiedere."),
        ],
        highlights: ["Ingredienti freschi", "Accoglienza familiare", "Asporto disponibile"],
        cta: "Prenota un tavolo",
    },
    {
        key: "florist",
        match: /fior|piante|vivai/i,
        icon: "flower",
        color: "#15803d",
        noun: "fioraio",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Bouquet", "Mazzi di fiori freschi composti per ogni occasione."),
            s("Matrimoni ed eventi", "Allestimenti floreali per cerimonie, feste ed eventi."),
            s("Piante", "Piante da interno ed esterno e consigli per curarle."),
            s("Consegne", "Consegna di fiori in zona su richiesta."),
        ],
        highlights: ["Fiori freschi", "Composizioni su misura", "Consegna in zona"],
        cta: "Ordina i tuoi fiori",
    },
    {
        key: "laundry",
        match: /lavander|tintori|sartor|stireri/i,
        icon: "shirt",
        color: "#4f46e5",
        noun: "laboratorio",
        servicesTitle: "I nostri servizi",
        services: [
            s("Lavaggio", "Lavaggio ad acqua e a secco per capi delicati e di tutti i giorni."),
            s("Stiratura", "Stiratura accurata di camicie, completi e biancheria."),
            s("Riparazioni", "Orli, cerniere, riparazioni e piccole modifiche sartoriali."),
            s("Tappeti e piumoni", "Lavaggio di capi voluminosi, tappeti, tende e piumoni."),
        ],
        highlights: ["Cura dei capi", "Tempi rapidi", "Prezzi chiari"],
        cta: "Passa a trovarci",
    },
    {
        key: "vet",
        match: /veterin|toelett|animal|pet/i,
        icon: "paw",
        color: "#0e7490",
        noun: "struttura",
        servicesTitle: "I nostri servizi",
        services: [
            s("Visite", "Visite e controlli per il benessere del tuo animale."),
            s("Prevenzione", "Vaccinazioni, antiparassitari e controlli periodici."),
            s("Toelettatura", "Bagno, taglio e cura del pelo."),
            s("Consigli", "Alimentazione, cura e comportamento: ti aiutiamo a fare le scelte giuste."),
        ],
        highlights: ["Su appuntamento", "Attenzione e pazienza", "Personale qualificato"],
        cta: "Prenota una visita",
    },
    {
        key: "health",
        match: /fisioter|osteop|dentist|odonto|medic|psicolog|nutrizion|podolog|logoped/i,
        icon: "heart",
        color: "#0f766e",
        noun: "studio",
        servicesTitle: "Di cosa ci occupiamo",
        services: [
            s("Prima visita", "Ascoltiamo la tua situazione e definiamo insieme un percorso."),
            s("Trattamenti", "Trattamenti personalizzati in base alle tue esigenze."),
            s("Prevenzione", "Controlli ed esercizi per stare bene nel tempo."),
            s("Follow-up", "Ti seguiamo passo passo fino al risultato."),
        ],
        highlights: ["Su appuntamento", "Percorsi personalizzati", "Ambiente accogliente"],
        cta: "Prenota una visita",
    },
    {
        key: "fitness",
        match: /palestr|fitness|yoga|pilates|danza|crossfit|arti marzial|boxe|piscin/i,
        icon: "dumbbell",
        color: "#dc2626",
        noun: "palestra",
        servicesTitle: "Cosa offriamo",
        services: [
            s("Sala attrezzi", "Attrezzature per allenarti in libertà o con una scheda personalizzata."),
            s("Corsi", "Corsi di gruppo per tutti i livelli."),
            s("Personal training", "Allenamenti uno a uno con obiettivi chiari."),
            s("Prova gratuita", "Vieni a conoscerci prima di iscriverti."),
        ],
        highlights: ["Istruttori qualificati", "Orari flessibili", "Prova gratuita"],
        cta: "Prenota una prova",
    },
    {
        key: "moving",
        match: /trasloc|sgomber|trasport/i,
        icon: "truck",
        color: "#1d4ed8",
        noun: "ditta di traslochi",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Traslochi", "Traslochi di case e uffici in città e fuori."),
            s("Imballaggio", "Imballaggio professionale e protezione di mobili e oggetti fragili."),
            s("Smontaggio e montaggio", "Smontiamo e rimontiamo i mobili nella nuova casa."),
            s("Sgomberi", "Sgombero di cantine, soffitte e appartamenti."),
        ],
        highlights: ["Sopralluogo gratuito", "Preventivo chiaro", "Personale esperto"],
        cta: "Richiedi un preventivo",
    },
    {
        key: "cleaning",
        match: /pulizi|sanificaz|disinfest/i,
        icon: "broom",
        color: "#0d9488",
        noun: "impresa di pulizie",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Case e appartamenti", "Pulizie ordinarie e di fondo per abitazioni private."),
            s("Uffici e negozi", "Pulizie programmate per uffici, negozi e studi."),
            s("Condomini", "Pulizia di scale, androni e parti comuni."),
            s("Fine cantiere", "Pulizie dopo lavori e ristrutturazioni."),
        ],
        highlights: ["Personale affidabile", "Prodotti professionali", "Preventivo chiaro"],
        cta: "Richiedi un preventivo",
    },
    {
        key: "garden",
        match: /giardin|potatur|verde/i,
        icon: "trees",
        color: "#3f7d20",
        noun: "giardiniere",
        servicesTitle: "Cosa facciamo",
        services: [
            s("Manutenzione giardini", "Taglio prato, siepi e cura periodica del verde."),
            s("Potature", "Potature di alberi e arbusti in sicurezza."),
            s("Progettazione", "Nuovi giardini, terrazzi e aiuole."),
            s("Irrigazione", "Impianti di irrigazione automatica."),
        ],
        highlights: ["Sopralluogo gratuito", "Manutenzione programmata", "Lavoro accurato"],
        cta: "Richiedi un sopralluogo",
    },
    {
        key: "optician",
        match: /ottic|occhial/i,
        icon: "glasses",
        color: "#1e3a8a",
        noun: "ottica",
        servicesTitle: "I nostri servizi",
        services: [
            s("Controllo della vista", "Misurazione della vista su appuntamento."),
            s("Occhiali da vista", "Montature e lenti scelte insieme a te."),
            s("Occhiali da sole", "Modelli per ogni stile, anche graduati."),
            s("Lenti a contatto", "Lenti a contatto e prodotti per la manutenzione."),
        ],
        highlights: ["Consulenza personalizzata", "Assistenza post-vendita", "Marchi selezionati"],
        cta: "Prenota un controllo",
    },
    {
        key: "school",
        match: /autoscuol|scuola|ripetizion|lingue|music/i,
        icon: "school",
        color: "#6d28d9",
        noun: "scuola",
        servicesTitle: "Cosa offriamo",
        services: [
            s("Corsi", "Percorsi chiari, passo dopo passo."),
            s("Lezioni individuali", "Lezioni su misura per i tuoi tempi e obiettivi."),
            s("Orari flessibili", "Fasce orarie pensate per chi studia e lavora."),
            s("Supporto", "Ti seguiamo fino al risultato."),
        ],
        highlights: ["Insegnanti preparati", "Orari flessibili", "Iscrizioni aperte"],
        cta: "Chiedi informazioni",
    },
    {
        key: "stay",
        match: /b&b|bed and breakfast|hotel|affittacamer|casa vacanz|ostell|guest/i,
        icon: "bed",
        color: "#0369a1",
        noun: "struttura",
        servicesTitle: "Il tuo soggiorno",
        services: [
            s("Camere", "Camere curate e pulite per un soggiorno comodo."),
            s("Colazione", "Inizia la giornata con calma prima di scoprire la città."),
            s("Posizione", "Comodi per muoversi e raggiungere i luoghi da visitare."),
            s("Accoglienza", "Ti diamo consigli su cosa vedere e dove mangiare."),
        ],
        highlights: ["Prenotazione diretta", "Accoglienza personale", "Camere curate"],
        cta: "Verifica disponibilità",
    },
];

export const GENERIC_TRADE: Trade = {
    key: "generic",
    match: /.*/,
    icon: "store",
    color: "#4338ca",
    noun: "attività",
    servicesTitle: "Cosa facciamo",
    services: [
        s("Servizi su misura", "Ascoltiamo cosa ti serve e troviamo la soluzione giusta."),
        s("Consulenza", "Ti consigliamo con chiarezza, senza sorprese."),
        s("Qualità", "Cura dei dettagli in ogni lavoro."),
        s("Assistenza", "Siamo raggiungibili anche dopo, quando ti serve."),
    ],
    highlights: ["Preventivi chiari", "Attenzione al cliente", "Professionalità"],
    cta: "Contattaci",
};

export function tradeFor(category: string | null | undefined, name?: string | null): Trade {
    const hay = `${category ?? ""} ${name ?? ""}`;
    return TRADES.find((t) => t.match.test(category ?? "")) ?? TRADES.find((t) => t.match.test(hay)) ?? GENERIC_TRADE;
}

/** Copy built from the trade profile only — used without AI or when AI fails. */
export function templateContent(p: { name: string; category: string | null; zone: string | null; rating: number | null; reviews: number }): DemoContent {
    const t = tradeFor(p.category, p.name);
    const where = p.zone ? ` a ${p.zone}` : "";
    const liked = p.reviews >= 10 && (p.rating ?? 0) >= 4;
    return {
        tagline: `${capitalize(p.category || t.noun)}${where}, a due passi da te`,
        intro: liked
            ? `${p.name}: ${p.reviews} clienti ci hanno lasciato una recensione su Google. Scopri perché tornano da noi.`
            : `${p.name} è il tuo punto di riferimento in zona. Contattaci: rispondiamo volentieri.`,
        about: `${p.name} lavora${where} con un obiettivo semplice: fare bene il proprio lavoro e trattare ogni cliente con attenzione. Ci trovi in zona, puoi chiamarci direttamente e ricevere una risposta chiara su tempi e costi.`,
        services: t.services,
        highlights: t.highlights,
        cta: t.cta,
        ai: false,
    };
}

export const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function slugify(s: string): string {
    return s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/&/g, " e ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60)
        .replace(/-+$/g, "");
}

export const demoPath = (slug: string) => `/demo/${slug}`;
