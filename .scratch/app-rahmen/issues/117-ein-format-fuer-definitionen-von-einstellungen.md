---
stage: verify
---

# 117: Ein Format für Definitionen von Einstellungen

**What to build:** Eine Definition einer Einstellung als reine Daten in `src/shared`: Schlüssel, Art, Vorgabe, Grenzen, Geltung mit dem Merkmal „lokal“, Merkmal „trägt Rechte“ mit strengstem Wert, Titel und Suchwörter aus dem Textkatalog; Typ und Schema des Werts leiten sich daraus ab.

**Type:** task

**Blocked by:** workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 10, 82, 88, 97, 101, 132, 133, 135

**Anforderungen:** A14, A15

Hängt an workflow-board/68, weil die Schritte 5 bis 11 nach der Stopp-Regel erst nach dem Test der Hypothese beginnen (E97). app-rahmen/50 (ein Schema für Einstellungen) ist gebaut (Stufe `verify`); die Definition löst dessen Valibot-Schema als Quelle ab. E135 löst den Satz „eine persönliche Einstellung je Ordner ohne Rechte gibt es nicht“ ab; nach E132 gilt das Merkmal „trägt Rechte“ bei jeder Geltung.

## Abnahmekriterien

- [x] Die Arten sind Schalter, Text, mehrzeiliger Text, Zahl, Regler, Auswahl, Datei, Ordner, Farbe und `secret`, dazu Gruppen, Listen und Unterseiten.
  - Prüfung: standard · Unit-Test je Art: Schema aus Definition, gültiger und ungültiger Wert · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: „Schema aus der Definition, je Art“ (jede Art mit gültigen und ungültigen Werten) und „kennt genau die Arten aus dem Ticket“, bestanden · 5bd8d3ca
- [x] Eine Definition enthält keine Funktion; Sichtbarkeit und Sperre stehen als `when: { key, equals }`.
  - Prüfung: standard · Typtest: eine Funktion im Feld lässt der Typ nicht zu · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: „lässt keine Funktion, kein unbekanntes Feld …“ (`@ts-expect-error`, `npm run typecheck` bestanden) und „übersteht JSON ohne Verlust“, bestanden · 5bd8d3ca
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: „Merkmale, die nicht zur Art passen“ (Typtest in Feldern, Einträgen, Auswahlen und Bedingungen, dazu die Prüfung zur Laufzeit), bestanden; `npm run typecheck` bestanden · 8aa8735e4
- [x] Jede Definition nennt genau eine Geltung, `app` oder `folder`. `folder` kann das Merkmal „lokal“ tragen: Der Wert liegt dann im Profil je Ordner und wird nie geteilt. Mit dem Merkmal „trägt Rechte“ lässt der Typ `folder` nur zusammen mit „lokal“ zu.
  - Prüfung: critical · Typtest und Unit-Test · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: „Geltung und Rechte“, drei Fälle, davon der Typtest `folder` mit Rechten ohne `local`, bestanden; `npm run typecheck` bestanden · 5bd8d3ca
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: Rechte an einem Feld, einem Eintrag oder einer weiteren Form lässt der Typ nicht zu, bestanden · 8aa8735e4
- [x] Titel und Suchwörter sind Schlüssel des Katalogs `src/shared/i18n/`; eine Beschreibung dient nur `settings.describe` und der Suche.
  - Prüfung: review · Test: jeder Titel einer Definition hat einen Eintrag in beiden Sprachen · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: „Jede Definition des Kerns hat Schlüssel, Vorgabe, strengsten Wert und Texte in beiden Sprachen“, mit Gegenprobe, bestanden · 5bd8d3ca
- [x] Eine Definition mit dem Merkmal „trägt Rechte“ nennt ihren strengsten Wert als eigenes Feld neben der Vorgabe; ohne das Feld lässt der Typ das Merkmal nicht zu.
  - Prüfung: critical · Typtest; Unit-Test mit einer Definition, deren Vorgabe nicht der strengste Wert ist · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/definition.test.ts`: Typtest „mit Rechten fehlt der strengste Wert“; `tests/unit/shared/setting-definitions/read.test.ts`: `core.exampleServer` (Vorgabe an, strengster Wert aus) fällt auf den strengsten, bestanden · 5bd8d3ca

## Comments

- 2026-12-26, Umsetzung: Das Format steht in `src/shared/setting-definitions/` (`definition.ts`, `schema.ts`, `texts.ts`, `key.ts`). `core.ts` ist noch leer: Kein vorhandener Schlüssel zieht hier um. Die Prüfung der Texte läuft darum über die Beispiele in `tests/support/example-settings.ts` und greift für jede Definition, die in `core.ts` dazukommt.
- Auslegung: Gruppe (`group`) und Unterseite (`page`) sind je ein Wert aus mehreren Feldern (etwa `markdownHistory`), kein bloßer Rahmen um andere Definitionen. In welchem Abschnitt der Seite eine Definition steht, sagt sie noch nicht; das Feld dafür ergänzt app-rahmen/121.
- Über den Wortlaut hinaus, damit app-rahmen/120 seine 22 Schlüssel mit denselben Werten aufnehmen kann: `nullable`, `optional` an Feldern, `other` an einer Auswahl (`ribbonOrder`, `providerActions`), `keys` (Objekt mit Namen, `ollamaContexts`) und `ascending` (`contextThresholds`) an Listen. Gegen die 22 echten Schemas ist das nur durchgesehen, nicht getestet.
- Grenze: Ein Geheimnis ist nur eine ganze Einstellung, kein Feld einer Gruppe oder Liste, und einen Wert mit zwei Formen (der Transport von `ollamaMcpServers`) kennt das Format nicht. Beides brauchen app-rahmen/123 und 133 für `ollamaMcpServers[].env` (E134).
- Nicht geprüft: Oberfläche und Suche (app-rahmen/121), CI.
- 2026-12-26, Befund der unabhängigen Prüfung behoben: Eine Liste mit `keys` verlor Einträge namens `constructor`, `prototype` und `__proto__` still, weil `v.record` sie überspringt. Das Schema nimmt jetzt `wholeRecord` und lehnt sie ab, auch verschachtelt: `set` antwortet `invalid`, beim Lesen gilt mit Rechten der strengste Wert, ohne Rechte fällt nur der Eintrag weg. Tests in `definition.test.ts` und `read.test.ts`, ohne die Behebung rot.
- Nachbarstelle, nicht geändert: In `src/shared/settings.ts` fällt in `pluginSwitches` ein Schalter für eine Erweiterung mit der `id` `constructor` oder `prototype` ebenso still weg. `agentApiAccess` trifft es nicht, dort beginnt jeder Halter mit `agent:` oder `client:`.
- 2026-12-26, Befunde der Gegenprüfung (6cc5eb9e87) behoben:
  - P2-1: Die Typen heißen `DefinitionKey` und `DefinedValue`; `SettingKey` und `SettingValue` bleiben die Namen aus `src/shared/settings.ts`. `npm run quality:static` nennt dafür keinen Befund mehr, ohne Ausnahme. Der eine übrige Hinweis (`agent-steering.ts`, `follow`) ist geerbt. Die Marke des Schemas in der Nutzlast des Ereignisses heißt weiter `SettingKey`.
  - P2-5: Der Typ prüft jedes Merkmal in jeder Tiefe gegen die Art an dieser Stelle. Rechte oder ein strengster Wert an einem Feld, `max` an einem Schalter und `maximum` in einer Liste übersetzen nicht mehr. Für Daten am Typ vorbei prüft dasselbe `strayFields` (`tests/support/setting-fields.ts`) im Test jeder Definition und in `rights.test.ts`. Fremde Definitionen aus einem Manifest prüft noch niemand; das muss das Schema des Manifests tun.
- 2026-12-26, Befund der zweiten Gegenprüfung (a95af9faa) behoben: `defineSettings` hielt ein Feld einer Gruppe oder Unterseite namens `title`, `keywords` oder `description` für einen Text der Definition und nahm es nicht an. Der Typ entscheidet jetzt nach der Form an dieser Stelle. Typtest in `definition.test.ts`: „hält ein Feld, das wie ein Merkmal heißt, für ein Feld“, auch verschachtelt und mit Feldern namens `kind` und `default`; ohne die Behebung übersetzt er nicht. Schema und `strayFields` hatten den Fehler nicht.
