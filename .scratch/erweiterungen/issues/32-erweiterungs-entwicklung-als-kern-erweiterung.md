---
stage: backlog
---
# 32: Erweiterungs-Entwicklung als Kern-Erweiterung, standardmäßig aus

**What to build:** Der Autoren-Weg wird eine Kern-Erweiterung „Erweiterungs-Entwicklung“, die standardmäßig aus ist. Dazu gehören der Entwicklermodus mit Entwicklungsordner, der MCP-Werkzeugsatz „extensions“, die Session-Vorlage „Neue Erweiterung“ und der Befehl „Neue Erweiterung…“. Wer keine Erweiterungen baut, sieht davon nichts. Lader, Vertrauensfrage und Erweiterungs-Host bleiben Kern. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 19, 21, 22

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q11, Q17, Q25, Q35, Q36), Tickets [13](13-autoren-weg-fuer-agenten.md), [17](17-mcp-werkzeuge-fuer-erweiterungen.md), [21](21-neue-erweiterung-in-der-befehlspalette.md), `docs/erweiterungs-api.md`, Glossar **Entwicklermodus**.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, was heute zum Autoren-Weg gehört:
   - Haupt: `src/main/ipc/plugins/extension-development.ts`, `extension-tools.ts` (im Ordner des Hosts, nicht in einem Ordner je Erweiterung), `src/main/ipc/routes/extension-development.ts`, `src/main/adapters/extension-tools/`.
   - Geteilt: `src/shared/extension-tools/`, `src/shared/contract/extension-development.ts`.
   - Renderer: `src/renderer/src/stores/extension-development.ts`.
   - Verdrahtung: `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts:286` und `extensionTools` (Zeile 205-206).
   Der Lader kennt den Entwicklermodus direkt: `development.covers` hebt die Vertrauensfrage für den Entwicklungsordner auf (`src/main/ipc/plugins/user-extensions.ts:46, 75, 129, 173, 235`).
2. „Standardmäßig aus“ gibt es noch nicht. Der Schalter ist eine Verbotsliste (`disabledPlugins`, `src/shared/settings.ts:218`), jede Kern-Erweiterung ist also an, bis jemand sie abschaltet.
   Frage: Wie wird eine Kern-Erweiterung standardmäßig aus?
   - (a) `enabledByDefault: false` in den Daten (`definePlugin`) und eine zweite Liste `enabledPlugins` für die, die der Nutzer einschaltet;
   - (b) `disabledPlugins` bekommt eine Vorgabe aus den Daten, die beim ersten Lesen gilt;
   - (c) ein Zustand je Erweiterung (`pluginSwitches: { <id>: 'on' | 'off' }`), der die Vorgabe aus den Daten nur überschreibt, wenn er gesetzt ist.
   Empfehlung: (c). Es ist ein Schlüssel statt zwei, und eine spätere Änderung der Vorgabe erreicht alle, die nie geschaltet haben. `disabledPlugins` wird beim Lesen übernommen (`docs/breaking-changes.md`).
3. Frage: Was wird aus dem eigenen Schalter des Entwicklermodus (`extension-development.set-on`)?
   - (a) Er fällt weg: Die Erweiterung an heißt Entwicklermodus an, der Entwicklungsordner wird ihre Einstellung;
   - (b) er bleibt als Einstellung der Erweiterung.
   Empfehlung: (a). Zwei Schalter für dasselbe verwirren; der Ordner bleibt eng gefasst wie heute.
4. Die Ausnahme von der Vertrauensfrage („Ordner ohne Vertrauensfrage“) darf nur eine eingebaute Erweiterung anbieten (im Code `origin: 'core'`, `src/shared/plugins/define.ts:22`). Das ist eine benannte Ausnahme von Q8: Eine Nutzer-Erweiterung, die die Vertrauensfrage aufheben könnte, höbe Q7 auf. Bietet eine Nutzer-Erweiterung sie an, weist der Host das ab. Ist die Erweiterung aus, gilt die Vertrauensfrage für jeden Ordner sofort wieder.
   Frage: Wie kommt die Ausnahme vom Lader weg?
   - (a) als Fähigkeit des Kerns (`trust-exemption`, Regel „ein Anbieter“) nach [26](26-faehigkeiten-statt-einzel-haken.md); dann kommt 26 in „Blocked by“;
   - (b) als Beitrag in `MainContributions` (`trustExempt(root, id): boolean`), wie die übrigen Beiträge, ohne 26.
   Empfehlung: (a). Genau ein Anbieter, und der Kern fragt ihn nach fester Schnittstelle; das ist der Fall, für den 26 Fähigkeiten einführt. Mit (b) wäre es wieder ein Einzel-Haken.
5. Die ID ist `extension-development`. Vertrag (`extension-development.*`), Ereignis `user-extensions.reloaded` und die Datei `userData/extension-development.json` behalten ihre Namen.

## Abnahmekriterien

- [ ] Eine Kern-Erweiterung kann in ihren Daten erklären, dass sie standardmäßig aus ist; der Schalter folgt Entscheidung 2, und gespeicherte `disabledPlugins` gelten weiter. Prüfweg: Unit-Test in `tests/unit/shared/settings.test.ts` und `tests/unit/shared/plugins/order.test.ts`.
- [ ] `extension-development` steht in den drei Listen und ist nach einer frischen Installation aus. Ohne sie gibt es keinen Abschnitt „Entwicklung“, keine Vorlage „Neue Erweiterung“, keinen Befehl „Neue Erweiterung…“ und keinen Werkzeugsatz „extensions“. Prüfweg: E2E-Journey mit frischem Profil; Grep nach `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts` ohne Treffer.
- [ ] Der Lader kennt den Entwicklermodus nicht mehr direkt (Entscheidung 4). Abschalten stellt die Vertrauensfrage für den Entwicklungsordner sofort wieder her, ohne Neustart. Prüfweg: Grep nach `ExtensionDevelopment` in `src/main/ipc/plugins/user-extensions.ts` ohne Treffer; Unit-Test mit Fake-Ordner.
- [ ] Bietet eine Nutzer-Erweiterung die Ausnahme von der Vertrauensfrage an, weist der Host sie ab (Grund aus `FAILURE_REASONS`), und die Vertrauensfrage gilt für ihren Ordner weiter. Prüfweg: Unit-Test mit einer Probe über `manifestToPlugin`.
- [ ] Nach dem Abschalten bekommen Sessions mit Grant für „extensions“ auf `reload` und `status` einen Grund aus geschlossener Menge; neue Grants gibt es nicht. Prüfweg: Unit-Test unter `tests/unit/main/adapters/extension-tools/`.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `extension-development` grün; Lader, Vertrauensfrage und Erweiterungs-Host übersetzen ohne sie. Prüfweg: Befehl `npm run probe:remove -- extension-development`; CI-Job.
- [ ] `GLOSSARY.md` (**Entwicklermodus**), `docs/erweiterungs-api.md` und `docs/breaking-changes.md` sagen, dass der Autoren-Weg eine Kern-Erweiterung ist, die man einschaltet. Prüfweg: Grep nach `extension-development` in den drei Dateien.

## Comments
