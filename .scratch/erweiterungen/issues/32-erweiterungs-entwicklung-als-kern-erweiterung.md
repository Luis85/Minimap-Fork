---
stage: backlog
---
# 32: Erweiterungs-Entwicklung als Kern-Erweiterung, standardmäßig aus

**What to build:** Der Autoren-Weg wird eine Kern-Erweiterung „Erweiterungs-Entwicklung“, die standardmäßig aus ist. Dazu gehören der Entwicklermodus mit Entwicklungsordner, der MCP-Werkzeugsatz „extensions“, die Session-Vorlage „Neue Erweiterung“ und der Befehl „Neue Erweiterung…“. Wer keine Erweiterungen baut, sieht davon nichts. Lader, Vertrauensfrage und Erweiterungs-Host bleiben Kern. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 19, 21, 22, 26

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q7, Q8, Q11, Q17, Q25, Q35, Q36), Tickets [26](26-faehigkeiten-statt-einzel-haken.md), [13](13-autoren-weg-fuer-agenten.md), [17](17-mcp-werkzeuge-fuer-erweiterungen.md), [21](21-neue-erweiterung-in-der-befehlspalette.md), `docs/erweiterungs-api.md`, Glossar **Entwicklermodus**.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, was heute zum Autoren-Weg gehört:
   - Haupt: `src/main/ipc/plugins/extension-development.ts`, `extension-tools.ts` (im Ordner des Hosts, nicht in einem Ordner je Erweiterung), `src/main/ipc/routes/extension-development.ts`, `src/main/adapters/extension-tools/`.
   - Geteilt: `src/shared/extension-tools/`, `src/shared/contract/extension-development.ts`.
   - Renderer: `src/renderer/src/stores/extension-development.ts`.
   - Verdrahtung: `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts:286` und `extensionTools` (Zeile 205-206).
   Der Lader kennt den Entwicklermodus direkt: `development.covers` hebt die Vertrauensfrage für den Entwicklungsordner auf (`src/main/ipc/plugins/user-extensions.ts:46, 75, 129, 173, 235`).
2. „Standardmäßig aus“ gibt es noch nicht. Der Schalter ist eine Verbotsliste (`disabledPlugins`, `src/shared/settings.ts:218`), jede Kern-Erweiterung ist also an, bis jemand sie abschaltet.
   Wie wird eine Kern-Erweiterung standardmäßig aus? **Entschieden (Nutzer, 2026-12-18):** (c) ein Zustand je Erweiterung (`pluginSwitches: { <id>: 'on' | 'off' }`), der die Vorgabe aus den Daten nur überschreibt, wenn er gesetzt ist. Es ist ein Schlüssel statt zwei, und eine spätere Änderung der Vorgabe erreicht alle, die nie geschaltet haben. `disabledPlugins` wird beim Lesen übernommen (`docs/breaking-changes.md`). Verworfen: (a) `enabledByDefault: false` mit zweiter Liste `enabledPlugins`; (b) eine Vorgabe für `disabledPlugins` beim ersten Lesen.
3. Was wird aus dem eigenen Schalter des Entwicklermodus (`extension-development.set-on`)? **Entschieden (Nutzer, 2026-12-18):** (a) Er fällt weg: Die Erweiterung an heißt Entwicklermodus an, der Entwicklungsordner wird ihre Einstellung. Zwei Schalter für dasselbe verwirren; der Ordner bleibt eng gefasst wie heute. Verworfen: (b) der Schalter als Einstellung der Erweiterung.
4. Die Ausnahme von der Vertrauensfrage („Ordner ohne Vertrauensfrage“) darf nur eine eingebaute Erweiterung anbieten (im Code `origin: 'core'`, `src/shared/plugins/define.ts:22`). Das ist eine benannte Ausnahme von Q8: Eine Nutzer-Erweiterung, die die Vertrauensfrage aufheben könnte, höbe Q7 auf. Bietet eine Nutzer-Erweiterung sie an, weist der Host das ab. Ist die Erweiterung aus, gilt die Vertrauensfrage für jeden Ordner sofort wieder.
   Wie kommt die Ausnahme vom Lader weg? **Entschieden (Nutzer, 2026-12-18):** (a) als Fähigkeit des Kerns `trust-exemption` (Regel „ein Anbieter“, nur für `origin: 'core'`) nach [26](26-faehigkeiten-statt-einzel-haken.md); darum steht 26 unter „Blocked by“. Genau ein Anbieter, und der Kern fragt ihn nach fester Schnittstelle; das ist der Fall, für den 26 Fähigkeiten einführt. Verworfen: (b) ein Beitrag `trustExempt(root, id)` in `MainContributions`, weil das wieder ein Einzel-Haken wäre.
5. Die ID ist `extension-development`. Vertrag (`extension-development.*`), Ereignis `user-extensions.reloaded` und die Datei `userData/extension-development.json` behalten ihre Namen.

## Abnahmekriterien

- [ ] Eine Kern-Erweiterung kann in ihren Daten erklären, dass sie standardmäßig aus ist. Der Schalter ist `pluginSwitches: { <id>: 'on' | 'off' }` und überschreibt die Vorgabe aus den Daten nur, wenn er gesetzt ist (Entscheidung 2). Gespeicherte `disabledPlugins` werden beim Lesen übernommen und gelten weiter. Prüfweg: Unit-Test in `tests/unit/shared/settings.test.ts` (auch: geänderte Vorgabe erreicht einen nie gesetzten Schalter, ein gesetzter bleibt) und `tests/unit/shared/plugins/order.test.ts`.
- [ ] `extension-development` steht in den drei Listen und ist nach einer frischen Installation aus. Ohne sie gibt es keinen Abschnitt „Entwicklung“, keine Vorlage „Neue Erweiterung“, keinen Befehl „Neue Erweiterung…“ und keinen Werkzeugsatz „extensions“. Prüfweg: E2E-Journey mit frischem Profil; Grep nach `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts` ohne Treffer.
- [ ] Der eigene Schalter des Entwicklermodus ist weg (Entscheidung 3): Erweiterung an heißt Entwicklermodus an, der Entwicklungsordner ist eine Einstellung der Erweiterung. Prüfweg: Grep nach `set-on` in `src/shared/contract/extension-development.ts` ohne Treffer; Unit-Test, dass der Entwicklungsordner aus der Einstellung der Erweiterung kommt.
- [ ] Der Lader kennt den Entwicklermodus nicht mehr direkt, sondern fragt die Fähigkeit `trust-exemption` (Entscheidung 4). Abschalten stellt die Vertrauensfrage für den Entwicklungsordner sofort wieder her, ohne Neustart. Prüfweg: Grep nach `ExtensionDevelopment` in `src/main/ipc/plugins/user-extensions.ts` ohne Treffer; `src/shared/capabilities/trust-exemption.ts` erklärt die Fähigkeit, und der Katalog-Test aus 26 kennt sie; Unit-Test mit Fake-Ordner.
- [ ] Bietet eine Nutzer-Erweiterung die Ausnahme von der Vertrauensfrage an (`trust-exemption` unter `capabilities`), weist der Host sie ab (Grund aus `FAILURE_REASONS`, beim Manifest `invalid-manifest` mit Pfad `capabilities`), und die Vertrauensfrage gilt für ihren Ordner weiter. Prüfweg: Unit-Test mit einer Probe über `manifestToPlugin`.
- [ ] Nach dem Abschalten bekommen Sessions mit Grant für „extensions“ auf `reload` und `status` einen Grund aus geschlossener Menge; neue Grants gibt es nicht. Prüfweg: Unit-Test unter `tests/unit/main/adapters/extension-tools/`.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `extension-development` grün; Lader, Vertrauensfrage und Erweiterungs-Host übersetzen ohne sie. Prüfweg: Befehl `npm run probe:remove -- extension-development`; CI-Job.
- [ ] `GLOSSARY.md` (**Entwicklermodus**), `docs/erweiterungs-api.md` und `docs/breaking-changes.md` sagen, dass der Autoren-Weg eine Kern-Erweiterung ist, die man einschaltet. Prüfweg: Grep nach `extension-development` in den drei Dateien.

## Comments
