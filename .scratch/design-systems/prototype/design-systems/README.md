# Clickdummy Designsysteme

Runde 1 zu [Ticket 02](../../issues/02-clickdummy-designsysteme.md), nach D1–D26 der [Spec](../../spec.md).

Starten: `npm run clickdummy -- design-systems/design-systems` (Neuladen), statisch `npm run clickdummy:build -- design-systems/design-systems`, dann [dist/clickdummy.html](dist/clickdummy.html).

## Durchklicken

1. [Designsystem mit Prototypen](dist/clickdummy.html#start): „Kundenportal“ ist Standard. Rechts „Prototypen (4)“ mit „Auf alle übernehmen (3)“: „Rechnungen“ (Session frei) wird zugestellt und steht nach etwa 2 s wieder auf „Aktuell“, „Profil“ (läuft) auf „Wartet“, „Anmeldung“ auf „Keine Session“.
2. [Prototyp mit „Designsystem geändert“](dist/clickdummy.html#geaendert): Leiste über der Seite mit „Übernehmen“ und „Ignorieren“; „Kundenportal ⌄“ öffnet „Designsystem wählen“.
3. [Tokens warten](dist/clickdummy.html#tokens): „Übersicht“, deren Session dich braucht (D23).
4. [Prototyp ohne Designsystem](dist/clickdummy.html#ohne) und [Designsystem wählen](dist/clickdummy.html#waehlen) (D11).
5. Plus an „Designsysteme“: [Aus Beschreibung](dist/clickdummy.html#beschreibung) und [Aus dem Projekt ableiten](dist/clickdummy.html#ableiten) öffnen „Neue Session“ mit vorbelegtem Startauftrag (er folgt Name und Beschreibung, bis man ihn selbst ändert); [Importieren](dist/clickdummy.html#importieren), [Duplizieren](dist/clickdummy.html#duplizieren).
6. „Nicht eingerichtet“: [DESIGN.md einrichten](dist/clickdummy.html#einrichten) mit „Verknüpfen“ vorgewählt (D13).
7. [Ideenschritt](dist/clickdummy.html#idee) mit Auswahl „Designsystem“; [zu groß](dist/clickdummy.html#idee&zugross) (D12, D19).
8. [Löschen mit Umhängen](dist/clickdummy.html#loeschen) (D15); am Standard ist „Löschen …“ im Menü gesperrt.

Randfälle im Panel: [Tokens ungültig und Worktree](dist/clickdummy.html#start&ungueltig&worktree), [Wurzel-DESIGN.md verknüpft](dist/clickdummy.html#start&verknuepft), [sehr langer Name](dist/clickdummy.html#start&lang), [keine Designsysteme](dist/clickdummy.html#start&leer), [Last: 15 Designsysteme, 40 Prototypen](dist/clickdummy.html#start&last). Breiten: ab 1500 px Seite, Spalte und Session nebeneinander; darunter teilen sich Chat, Rückmeldungen und Prototypen die rechte Leiste; unter 1240 px klappt die linke Seitenleiste ein (Knopf links in der Tableiste).

## Was echt ist und was nicht

- Echt aus der App: Stile, `StudioPrototypeRow`, `ContextMenu`, `ModalDialog` mit `studio-dialog.css`, `AppIcon`, Statusfarben und -wörter, vorhandene Texte des Katalogs.
- Entwurf (zieht beim Bau nach `src/renderer/src/components/studio/`): `DesignSystemSection.vue`, `DesignSystemBar.vue`, `DesignSystemColumn.vue`, `DesignSystemDialogs.vue`, `IdeaStep.vue` (Auswahl für den echten Ideenschritt). Neue Texte in `texte.ts` (de, en), beim Bau in den Katalog.
- Nachgebildet: der Rahmen (`Studio.vue`), die Gastseite (`GuestPage.vue`, im Studio eine WebContentsView), die Session in der rechten Seitenleiste (`SessionPane.vue`, Terminal simuliert), Daten und Zustellung (`model.ts`). Schreibzugriffe stehen im Protokoll des Panels.
- Abweichung: Die Rückmeldungen sind eine schlichte Liste, nicht die echte `StudioNotesColumn`; der Rahmen hat keinen Ribbon.
