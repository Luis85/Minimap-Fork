// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/** Was die Session an Name, ID, Fassung und Frage einer Interaktion erhält; mehr gibt der Chat nie frei. */
export interface ReleasedFields {
    name: string;
    id: string;
    version: number;
    question?: string;
    /** Die Fundstelle (Ticket 18): eine Markierung oder ein Abschnitt der Fassung. */
    place?: string;
}
export declare const interactionChat: {
    kind: {
        guided: string;
        decision: string;
        quiz: string;
        report: string;
    };
    open: string;
    ask: string;
    own: string;
    request: string;
    /** Die gewählte Option einer Frage, als Wort neben ihr. */
    chosen: string;
    /** Eine neuere Version ersetzt die an dieser Stelle gezeigte. */
    newer: (version: number) => string;
    /** Die Interaktion steht gerade in der Großansicht. */
    inLarge: string;
    backToSession: string;
    /** Warum eine Aktion im Chat nicht geht, als Wort. */
    refusal: {
        missing: string;
        'other-session': string;
        observing: string;
        disconnected: string;
        final: string;
        stale: string;
        running: string;
        ended: string;
    };
    /** Die Rückfrage, wie sie die Session erhält. */
    askText: (fields: ReleasedFields, text: string) => string;
    /** Die Bitte um eine interaktive Darstellung (Q12), wie sie die Session erhält. */
    requestText: (fields: ReleasedFields) => string;
    requestLatest: string;
    /** Der Bezug der Bitte ohne aktuelle Interaktion. */
    latestAnswer: string;
};
export type InteractionChatMessages = typeof interactionChat;
