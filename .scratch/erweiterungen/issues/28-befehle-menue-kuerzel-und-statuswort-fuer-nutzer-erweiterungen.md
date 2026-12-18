---
stage: backlog
---
# 28: Menü, Kürzel und Statuswort für Nutzer-Erweiterungen

**What to build:** Befehle einer Nutzer-Erweiterung stehen nicht nur in der Suche. Sie stehen auch im App-Menü, tragen Tastenkürzel und erscheinen in der Übersicht der Kürzel, erklärt im Manifest. Dazu bekommt jede Nutzer-Erweiterung einen Eintrag in der Statusleiste: ein Wort aus ihrem Katalog. Erster Teil der Behälter für Nutzer-Erweiterungen, abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 3); der zweite Teil ist [29](29-ribbon-seitenleiste-und-einstellungsabschnitt-fuer-nutzer-erweiterungen.md).

**Type:** task

**Blocked by:** 25

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q8, Q13, Q17, Q19, Q24, Q27), [Architektur](../specs/architektur.md) §5 (Behälter „Befehl“ und „Statuseintrag“), `src/shared/extension-api/manifest.ts:102-127`, `src/shared/plugins/define.ts:25-43` (`PluginMenuCommand`), `src/shared/plugins/registry.ts` (`menuCommandsOf`, `overviewPlacesOf`, `inMenuOrder`), `src/renderer/src/components/frame/EnvironmentStatusBar.vue`.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Ein Befehl im Manifest hat nur `title` (`manifest.ts:104`). Der Store zeigt Befehle und Seiten nur in der Suche (`actions`, `src/renderer/src/stores/user-extensions.ts:234-252`). Die Statusleiste kennt von Nutzer-Erweiterungen nur das Wort des abgesicherten Starts (`EnvironmentStatusBar.vue:82`). Ticket 18 hat die Behälter für Ribbon und Seitenleiste nur für Kern-Erweiterungen gebaut (Daten `ribbonAreas`, Renderer `sidebarLists`, `ribbonCount`).
2. Teilung von „Behälter für Nutzer-Erweiterungen“ in zwei Tickets: 28 hat Daten im Manifest und eine kleine Funktion der API, ohne Vue-Komponenten des Bündels. 29 setzt Komponenten des Bündels in Behälter, die erst beim ersten Gebrauch laden. So lässt sich 28 ohne die Fragen zum Laden von Komponenten abnehmen.
3. Abweichung vom Schnitt des Reviews: 28 wartet nur auf 25, nicht auf 26. Menü, Kürzel und Statuswort sind Beiträge, die sich addieren; keine Fähigkeit ist betroffen.
4. Ein Befehl im Manifest bekommt die Felder von `PluginMenuCommand`, die Daten sind: `keys` (`KeySpec`), `menu` (`AppSubmenu`: `file`, `view`, `go`, `diagnostics`, `help`), `section`, `before`, `overview: { area, before? }`. `enabled` und `window` sind Code und bleiben weg. Die ID bleibt `<id>.<befehl>`, stabil für die CLI (Q24). Ausführen lädt das Bündel beim ersten Mal (Q17, `lazyExtension`).
5. Was gilt, wenn ein Kürzel einer Nutzer-Erweiterung mit einem des Kerns oder einer anderen Erweiterung kollidiert? **Entschieden (Nutzer, 2026-12-18):** (a) Der Kern gewinnt, dann die frühere Erweiterung in der Folge Nutzerdaten → Ordner (Q16). Das Kürzel der späteren gilt nicht, und ihr Eintrag in der Liste der Erweiterungen nennt das als Wort. Verworfen: (b) ein ungültiges Manifest, weil es eine Erweiterung kaputt machte, sobald der Kern ein Kürzel dazu nimmt; (c) Umbelegen durch den Nutzer.
6. Statuswort: Das Manifest erklärt `contributes.status: { words: ['<schlüssel>', …] }`, Schlüssel aus dem eigenen Katalog. Die API v1 bekommt `status.set(word | undefined)` für Haupt- und Renderer-Teil. Ein Eintrag je Erweiterung, ohne Farbe, ohne Klickziel außer der Liste der Erweiterungen (Q13). Vor dem ersten Gebrauch steht kein Wort (Q17).
7. Darf das Statuswort einer Erweiterung den Code beim Start der App laden, damit das Wort von Anfang an stimmt? **Entschieden (Nutzer, 2026-12-18):** (a) nein, Q17 gilt. Wer ein Wort ab Start braucht, ist ein Fall für einen späteren Auslöser über Ereignisse (Ticket 19, lazy Aktivierung). Verworfen: (b) `activation: 'startup'` im Manifest.

## Abnahmekriterien

- [ ] Das Manifest nimmt `keys`, `menu`, `section`, `before` und `overview` je Befehl an; ein unbekanntes `before` oder `menu` liefert `invalid-manifest` mit Pfad. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts`; `validate_manifest` meldet dieselben Pfade.
- [ ] Ein Befehl mit `menu` steht im App-Menü an seinem Platz, mit Titel aus dem eigenen Katalog in der Sprache der App (Englisch als Rückfall, Q19). Abgeschaltet oder nicht vertraut fehlt er, ohne Neustart. Prüfweg: Unit-Test über `menuCommandsOf`/`inMenuOrder` mit einer Probe über `manifestToPlugin`; E2E-Journey für Menü und Abschalten.
- [ ] Ein Befehl mit `keys` löst über das Kürzel aus und lädt das Bündel beim ersten Mal. Er steht in der Übersicht der Kürzel unter `overview.area`. Kollisionen folgen Entscheidung 5; das Wort für das nicht geltende Kürzel steht im Katalog de und en. Prüfweg: Unit-Test im Projekt `renderer-node` für Kollision und Übersicht; Lint `feste-texte`; Komponenten-Test für das Auslösen.
- [ ] `status.set` setzt das Wort der Erweiterung in der Statusleiste, mit Text aus dem eigenen Katalog. Ein Wort, das das Manifest nicht unter `contributes.status.words` nennt, ist `unknown-word`. Abschalten nimmt den Eintrag weg. Vor dem ersten Gebrauch steht kein Wort, und kein Statuswort lädt das Bündel beim Start (Entscheidung 7). Prüfweg: Unit-Test der API in `tests/unit/shared/extension-api/`; Komponenten-Test von `EnvironmentStatusBar.vue`.
- [ ] Die Statusleiste zeigt höchstens ein Wort je Erweiterung, ohne eigene Farbe; Screenreader lesen es mit `lang` der Sprache, in der es steht. Prüfweg: Komponenten-Test, der Klasse und `lang` prüft.
- [ ] `docs/erweiterungs-api.md`, die Vorlage unter `packages/extension-api/template/`, die Typen des Pakets und `docs/breaking-changes.md` nennen die neuen Felder und `status.set`. Prüfweg: Grep nach `status.set` und `keys` in diesen Dateien; `tests/lint/typenpaket.test.ts` grün.

## Comments
