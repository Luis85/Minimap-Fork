---
references:
  - .scratch/app-rahmen/specs/seitenleiste.md
  - .scratch/app-rahmen/prototype/seitenleiste/README.md
---

# 74: Seite Einstellungen

**What to build:** Der Knopf „Einstellungen“ unten im Ribbon öffnet im Hauptbereich die Seite „Einstellungen“ mit den Einstellungen, die der Nutzer heute an verschiedenen Stellen ändert: Sprache, Automatisch speichern, Lesedarstellung und Historie der Dokumente, Anbieter. Innerer Zustand wie Breiten, gemerkte Bereiche oder eingeklappte Zeilen erscheint nicht.

**Type:** task

**Blocked by:** 64

**Status:** needs-triage

## Ausgangslage

Plan: [`specs/seitenleiste.md`](../specs/seitenleiste.md), Entscheidungen 2 und 15; Clickdummy D: Knopf `data-action="settings"` unten im Ribbon ([`clickdummy.html`](../prototype/seitenleiste/clickdummy.html)), dort ohne Ziel. Stand 2026-12-14:

- Die Seite selbst legt 64 an: Name `settings` in `simplePages` (`src/renderer/src/frame/pages.ts`), leere Komponente in `components/frame/MainPages.vue`, Knopf im Ribbon mit `aria-current="page"`. Dieses Ticket füllt sie. Rezept: `docs/howto/ansicht-im-hauptbereich.md`.
- Die Einstellungen der App stehen in einer Liste: `SETTINGS` in `src/shared/settings.ts` (app-rahmen/50), gespeichert in `userData/settings.json`, geändert über `useSettingsStore` (`settings.set(key, value)`) oder im Hauptprozess über `settings.set`.
- Die Anbieter stehen **nicht** in `SETTINGS`: `ProviderPreferences` (`src/shared/provider-settings.ts`: `primary`, `remember`, `direct`, `disabled`, `folder`, `policy`, `file`) liest und schreibt der Hauptprozess über `api.providers.preferences` und `api.providers.savePreferences`, mit Prüfung auf Änderungen aus einem anderen Fenster (`stale`) und Rückfrage beim Abschalten (`confirm-disable`). Der Dialog dafür ist `components/dialogs/SessionPreferences.vue` (Titel „Anbieter“, `i18n/*/provider-settings.ts`) mit `ProviderDefaults.vue`, `ProviderConnections.vue`, `ProviderExecutable.vue`, `ProviderDiagnostics.vue`. Er öffnet heute über das Zahnrad in der Titelzeile (`TitleBar.vue`, `AppIcon name="settings"`), über `OverviewTop.vue`, `ProviderQuickStart.vue`, `SessionTargetChoice.vue` und die Aktion `settings` der Schnellstart-Plätze (`EnvironmentDialogs.vue`).
- Sprache und Automatisch speichern ändert heute nur das native Menü (`src/main/menu/menu.ts`, `adapters/electron/menu-template.ts`): Sprache über `language.setLanguageSetting`, worauf das Menü neu gebaut und `languageChanged` an alle Fenster gesendet wird; Automatisch speichern über `settings.set('autoSave', …)`. `settings.onSet` gleicht im Menü heute nur `sidebarCollapsed` ab, nicht `autoSave`.
- Projektbezogene Einstellungen gibt es außerdem: Reiter „Einstellungen“ der Inbox (`i18n/*/inbox-view.ts`, `inbox-delivery.ts` „Inbox-Einstellungen“), Reiter „Einstellungen“ des Autopiloten (`autopilot.ts`), „Workflow konfigurieren“ (`.minimap/workflow.json`, `i18n/*/workflow/settings.ts`). Sie gelten je Projekt, nicht für den Nutzer.

### Die Schlüssel in `SETTINGS`

| Schlüssel | Heute geändert in | Auf der Seite |
|---|---|---|
| `language` | Menü Ansicht › Sprache (`menu-template.ts`) | ja, Gruppe Allgemein |
| `autoSave` | Menü Datei › Automatisch speichern | ja, Gruppe Allgemein (oder Dokumente) |
| `markdownReader` (Thema, Schrift, Größe, Breite, Zeilenabstand, Metadaten) | Dialog „Lesedarstellung“ (`ReaderButton.vue`, Knopf „Aa“) | ja, Gruppe Dokumente |
| `markdownMode` (Startmodus) | ebenda | ja, Gruppe Dokumente |
| `markdownDoubleClick` | ebenda | ja, Gruppe Dokumente |
| `markdownShortCode` | ebenda | ja, Gruppe Dokumente |
| `markdownLinkPreview` | ebenda | ja, Gruppe Dokumente |
| `markdownSelection` | ebenda | ja, Gruppe Dokumente |
| `markdownHistory` (an, Tage, je Datei, MiB) | „Aufbewahrung auf diesem Gerät“ in „Lokale Historie“ (`DocumentHistory.vue`) | ja, Gruppe Dokumente |
| `providerActions` (Schnellstart-Plätze) | Dialog „Anbieter“, „Tastenkürzel“ (`ProviderDefaults.vue`) | ja, Gruppe Anbieter |
| `preferredSessionKind` | folgt beim Speichern der Anbieter `primary.kind` (`stores/provider-settings.ts`) | nein, abgeleitet |
| `markdownImageAccess` | je Bild „Erlauben“ oder „Blockieren“ (`ExternalImage.vue`), je Ordner | offen (Fragen) |
| `sessionsLayout` | Umschalter Kacheln oder Tabelle auf der Seite Sessions | offen (Fragen) |
| `workflowLayout`, `workflowLibraryLayout`, `workflowOpenOnly` | Umschalter auf Board und Bibliothek | offen (Fragen) |
| `markdownShare`, `markdownPositions`, `markdownFolds` | Teiler, Leseposition, gefaltete Abschnitte | nein, Zustand |
| `sidebarWidth`, `rightSidebarWidth`, `sidebarCollapsed`, `sidebarTabs` | Ziehen, Einklappen, gewählter Bereich | nein, Zustand |
| `ribbonExpanded` (64), `sessionTreeGrouping` (72) | Ribbon, Menü Filtern | nein, Zustand |
| `nativeCompanions`, `backlogCollapsed`, `sessionTreeCollapsed` | Ansichten je Ordner | nein, Zustand |
| `recentSessionTemplates`, `workflowTicketSession`, `workflowBugSession` | letzte Wahl in Dialogen | nein, Zustand |
| `setupHintDismissed`, `setupOffered`, `setupAutoOffer` | Hinweis „Projekt einrichten“; `setupAutoOffer` laut Schema „Kein Menü“ | nein |

## Was gebaut wird

1. **Seite „Einstellungen“** in der Komponente, die 64 angelegt hat: Überschrift `h1` „Einstellungen“, darunter Gruppen mit `h2`.
2. **Allgemein:** Sprache (Wie das System, Deutsch, English; Wörter aus `i18n/*/language.ts` und `languageNames`), Automatisch speichern. Beide gehen über denselben Weg wie das Menü, damit Häkchen im Menü und alle Fenster folgen (Sprache über `setLanguageSetting`, Automatisch speichern mit Abgleich des Menüpunkts wie `sidebarCollapsed`).
3. **Dokumente:** die Werte des Dialogs „Lesedarstellung“ (`ReaderButton.vue`) und die Aufbewahrung der Lokalen Historie (`DocumentHistory.vue`), mit denselben Wörtern, Grenzen und „Zurücksetzen“ wie dort.
4. **Anbieter:** siehe Offene Fragen; gegründet ist nur, dass die Werte aus `ProviderPreferences` und `providerActions` stammen und über `api.providers.savePreferences` mit `stale` und `confirm-disable` gespeichert werden.
5. Keine Zeile aus den Zeilen „nein“ der Tabelle; keine erklärenden Hinweissätze.

## Offene Fragen

- Anbieter: Zeigt die Seite die Felder des Dialogs „Anbieter“ selbst (dann mit Speichern, `stale` und Rückfrage wie im Dialog), oder nur einen Knopf, der den Dialog öffnet? Der Dialog trennt „Für alle Ordner“ und „Für diesen Ordner“; die Seite gilt sonst für alle Ordner.
- Zahnrad in der Titelzeile: Es öffnet heute „Anbieter“ mit demselben Symbol wie der neue Knopf im Ribbon. Bleibt es, führt es zur Seite, oder entfällt es?
- Doppelte Stellen: Bleiben der Dialog „Lesedarstellung“, die Aufbewahrung in „Lokale Historie“ und die Menüpunkte Sprache und Automatisch speichern neben der Seite bestehen, oder führen sie zur Seite?
- Darstellungsumschalter (`sessionsLayout`, `workflowLayout`, `workflowLibraryLayout`, `workflowOpenOnly`): Einstellung auf der Seite oder nur Zustand der jeweiligen Seite?
- Freigaben externer Bilder (`markdownImageAccess`, je Ordner und Host): als Liste zum Widerrufen auf der Seite oder nicht?
- Projektbezogene Einstellungen (Inbox, Autopilot, Workflow konfigurieren): Verweis von der Seite, eigene Gruppe „Dieses Projekt“ oder gar nicht?
- Seitenleiste: Was zeigt sie, solange die Seite Einstellungen steht? 64 lässt den gewählten Bereich stehen; eine Gliederung der Gruppen wäre eine Alternative.
- Gehe zu: Bekommt die Seite einen Befehl unter „Gehe zu“ (ohne Kürzel, wie Entscheidung 16) und einen Eintrag in der Suche?

## Abnahmekriterien

- [ ] Die Seite zeigt die Gruppen und Einstellungen aus „Was gebaut wird“ und keinen Schlüssel aus den Zeilen „nein“ der Tabelle (Unit-Test der Komponente)
- [ ] Sprache auf der Seite ändert die Sprache wie das Menü, das Häkchen im Menü folgt; Automatisch speichern ebenso (Unit-Test, Test des Menüs im Hauptprozess)
- [ ] Eine Änderung in der Gruppe Dokumente wirkt wie dieselbe Änderung im Dialog „Lesedarstellung“ oder in „Lokale Historie“ und bleibt über einen Neustart (Unit-Test)
- [ ] Anbieter wie in den Antworten auf die Offenen Fragen; Speichern behält `stale` und `confirm-disable` (Unit-Test)
- [ ] Überschrift bekommt beim Öffnen den Fokus (wie jede Seite in `MainPages.vue`); Tastatur durch alle Felder ohne Falle
- [ ] Alle Texte aus dem Katalog de und en, vorhandene Wörter wiederverwendet
- [ ] E2E-Fall: Einstellungen im Ribbon öffnen, Sprache wechseln, Oberfläche und Menü folgen
- [ ] `npm run check` und `npm run quality:change` grün

## Comments
