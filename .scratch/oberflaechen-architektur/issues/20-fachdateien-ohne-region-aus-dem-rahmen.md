# 20: Fachdateien ohne Region aus dem Rahmen in ihren Bereich

**What to build:** Fachdateien, die im Ordner des Rahmens liegen und nur von ihrem Bereich importiert werden, ziehen in den Ordner ihres Bereichs.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 9, 60

**Anforderungen:** A1, A21

Nicht hier: Fachdateien, die eine Region zeigt (Listen der Seitenleiste, `StartingSessionPane.vue`, `RightSidebar*`, `ProviderQuota*`); sie ziehen mit ihrer Stufe. `frame/worktree-here.ts` und `frame/studio-sidebar-follow.ts` importiert der Rahmen selbst; sie stehen in Ticket 66.

## Abnahmekriterien

- [ ] `frame/checkout-parts.ts` liegt bei Git (`git-bar`), `components/frame/RasterNotice.vue` bei den Sessions, `frame/studio-layout.ts` beim Design-Studio, `frame/sidebar-activity-rows.ts` bei den Workflows, `components/extensions/ExtensionDevelopmentSection.vue` bei der Kern-Erweiterung `extension-development`.
  - Prüfung: standard · Kein Importeur dieser Dateien liegt im Rahmen · manual
- [ ] Für jede Datei, die doch ein Importeur aus dem Rahmen hält, steht sie mit dem Importeur im Kommentar und bleibt, wo sie ist.
  - Prüfung: review · Kommentar nennt Datei und Importeur · manual
- [ ] Die Erlaubnisliste aus Ticket 17 ist um die Importe dieser Dateien kürzer.
  - Prüfung: standard · Diff der Erlaubnisliste zeigt nur Streichungen · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
