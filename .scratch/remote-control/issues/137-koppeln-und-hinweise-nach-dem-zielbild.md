# 137: Koppeln und Hinweise nach dem Zielbild, alte Stile entfernt

**What to build:** Die letzten Ansichten ziehen um, und die Handyseite hat nur noch ein Design.

**Type:** task

**Blocked by:** 133, 134, 135, 136

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), Z1 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Hinweis“ · [Styleguide](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/styleguide.md)

**Nutzen:** Neue Ansichten haben genau ein Vorbild, und niemand pflegt zwei Sätze Knöpfe.

## Hinweise zum Bau

- „Warten auf den Rechner“ und „Zugriff beendet“ (Z2, Z3) gehören zu #384.
- Ein helles Design gehört nicht dazu.

## Abnahmekriterien

- [ ] Koppeln, „getrennt“ und „neue Fassung“ sehen aus wie in `#Z1` und `#UC11`; Hinweise liegen über allem und lassen sich schließen.
  - Prüfung: review · Bilder · manual
- [ ] Unter `src/renderer/src/phone/` gibt es keine eigenen Knöpfe, Felder und Blätter mehr neben Nuxt UI, außer den im Design-System genannten Ausnahmen und eigenen Bausteinen, die nach Entscheidung der Projektleitung bleiben und dort mit Grund eingetragen sind.
  - Prüfung: standard · Suche im Quelltext
- [ ] Der Nutzer hat die ganze Seite am eigenen iPhone durchgespielt und angenommen.
  - Prüfung: review · am Gerät · Nutzer
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 27.12.2026, Umsetzung: Örtlich gebaut, noch nicht gepusht, CI steht aus.
  - **Gebaut:** Koppeln nach `#Z1` mit sechs Codefeldern (`UPinInput`); die sechste Ziffer koppelt, einfügen geht auch mit Lücke („123 456“). Ein falscher Code leert die Felder und setzt den Fokus auf das erste. „Getrennt“ und „neue Fassung“ nach `#UC11` als `UAlert` über allem, beide schließbar: „getrennt“ kommt mit dem nächsten Abriss wieder, „neue Fassung“ mit der nächsten Fassung. Die übrigen Knöpfe der Seite sind `UButton`. Gelöscht: `.button`, `.icon-button` (bis auf die Größe für den Kopierknopf der App in Codeblöcken), `.segmented`, `.split-button`, `.empty`, `.quiet`, `.bad` und die Übergangsregel in `ScreenTop`.
  - **Noch eigen, bitte entscheiden, ob das so bleibt (Kriterium 2 ist damit nicht ganz erfüllt):** das Blatt (`BottomSheet`, nativer `<dialog>` wegen Fokus, Zurück und Tastatur aus 221 und 230); native Textfelder, Auswahllisten und Kästchen (Auswahl des Handys, 16 px), auch in „Umbenennen“, „Wecken“ und der Übergabe; das Eingabefeld mit seinen runden Knöpfen und dem Anhangmenü; die Freigabekarte (235, vom Nutzer gewählt); Reiterleiste, Umschalter „Gespräch/Entwurf“ und Filterknöpfe; ganze Zeilen und Karten als Knopf.
  - **Geänderte Erwartungen:** `PhoneApp.test.ts`: Code in sechs Felder statt in eines, ohne Knopf „Verbinden“; der Stand steht unter „Verbindung verloren“ statt dahinter. `PhoneApp`, `Pulls`, `ContinueChat`, `ChatHistory`, `ChatRun`, `Idea`: nur andere Fundstellen (`data-slot`, Name des Knopfs) für dasselbe Verhalten. E2E `ausgangslage.mjs`: tippt den Code Ziffer für Ziffer. `sessions.node.test.ts` ist ein Nachtrag zu 246, dort fehlte das Feld `mentions` in der Testnachricht.
  - **Geprüft:** Handytests 562 (dom) und 118 (ohne DOM) grün; ESLint ohne Typwissen, `quality:static`, Regeln `gestaltung` und `feste-texte`, Bausatz grün. Im Browser bei 390 und 320 px auf Deutsch und Englisch: Koppeln, falscher Code, Chats, Chat, Blatt, getrennt; „neue Fassung“ nur auf Deutsch. Nichts abgeschnitten, Ziele ab 44 px. Kontrast gemessen ab 7,46 zu 1; die Koppelansicht nur angesehen, nicht gemessen.
  - **Typen:** Die geänderten Komponenten sind mit `vue-tsc` in Teilen fehlerfrei, die Testdateien mit `tsc` und Platzhalter für `.vue`.
  - **Offen:** E2E, iPhone.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft: noch kein Kriterium ganz belegt. Offen: 5: Kontrast der Koppelansicht. 4: E2E. 2: Eigene Bausteine bleiben nach Entscheidung der Projektleitung; das Kriterium schließt sie noch aus. 1, 3, 6: Bilder, Nutzer, Durchsicht.
- 27.12.2026, Projektleitung: Kriterium zu eigenen Bausteinen an die Entscheidung angepasst.
