// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/** Eine Datei eines Skills; der Pfad relativ zum Ordner des Skills. */
export interface SkillFile {
    path: string;
    text: string;
}
/** Was in eine `SKILL.md` und ihre Referenzen gehört, unabhängig davon, woraus der Skill entsteht. */
export interface SkillParts {
    name: string;
    description: string;
    /** Eigene Schlüssel unter `metadata`; den Fingerabdruck setzt `assembleSkill`. */
    metadata: Readonly<Record<string, string>>;
    disableModelInvocation: boolean;
    body: string;
    references: readonly SkillFile[];
}
export declare const SKILL_FILE = "SKILL.md";
/**
 * Ein YAML-Wert in doppelten Anführungszeichen, immer eine Zeile. JSON ist dafür gültiges YAML; dazu
 * werden die Zeichen aus `NEEDS_ESCAPE` escaped, damit kein Befehlseinschub entsteht. Der gelesene Wert
 * bleibt derselbe.
 */
export declare function yamlDoubleQuoted(value: string): string;
/**
 * Ein YAML-Wert in einer Zeile. Mit `"` oder `\`, aber ohne Zeichen, die ein Escape brauchen, in
 * einfachen Anführungszeichen (`'` als `''`), damit ein Mensch `"E2E Review"` statt `\"E2E Review\"`
 * liest; sonst in doppelten (`yamlDoubleQuoted`).
 */
export declare function yamlString(value: string): string;
export declare const normalised: (text: string) => string;
/** Die Zeilen der Frontmatter am Anfang (ohne die Trennlinien) und der Rest; ohne Frontmatter nichts. */
export declare function splitFrontmatter(text: string): {
    head: string[];
    rest: string;
} | undefined;
/**
 * Der Fingerabdruck eines Skills (S4), so gerechnet, dass Minimap ihn aus den Dateien auf der Platte
 * nachrechnen kann:
 *
 * 1. Jede Datei mit LF statt CRLF, damit ein Checkout mit `autocrlf` nicht als geändert gilt.
 * 2. In `SKILL.md` fallen zwei Zeilen weg, und nur in der Frontmatter am Anfang: die Zeile mit
 *    `minimap-fingerprint` selbst und die Zeile `disable-model-invocation`. So haben die Kopie
 *    unter `.claude/skills/` (mit der Zeile) und die unter `.agents/skills/` (ohne) denselben
 *    Fingerabdruck. Ob die Zeile in eine Kopie gehört, prüft der Vergleich mit dem Ziel, nicht der
 *    Fingerabdruck.
 * 3. Die Dateien nach Pfad sortiert, je Pfad, Zeilenumbruch, Text, getrennt durch ein Nullzeichen;
 *    darüber `textDigest`. Eine geänderte, fehlende oder zusätzliche Datei ändert ihn.
 */
export declare function skillFingerprint(files: readonly SkillFile[]): string;
/** Die Zeile `disable-model-invocation` in der Frontmatter einer `SKILL.md`, wie sie dasteht; sonst `undefined`. */
export declare function disableLine(skillMd: string): string | undefined;
/** Der Fingerabdruck, den eine `SKILL.md` in ihrer Frontmatter trägt. */
export declare function storedFingerprint(skillMd: string): string | undefined;
/** Passt der getragene Fingerabdruck zum Inhalt? Nein heißt: von Hand geändert (abweichend). */
export declare function verifySkill(files: readonly SkillFile[]): boolean;
/** `SKILL.md` und die Referenzen (nach Pfad sortiert) mit Frontmatter und Fingerabdruck. */
export declare function assembleSkill(parts: SkillParts): SkillFile[];
