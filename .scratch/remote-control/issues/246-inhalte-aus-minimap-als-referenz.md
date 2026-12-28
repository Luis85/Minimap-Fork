---
stage: verify
---

# 246: Inhalte aus Minimap über die Suche als Referenz mitgeben

**What to build:** Am Handy öffnet das Plus-Menü die Suche von Minimap als Auswahl. Jeder Treffer lässt sich einer Session als Referenz mitgeben, etwa Datei, Ticket, Feature, Epic, Session oder Worktree.

**Type:** task

**Blocked by:** 85, 134, 243

**Status:** ready-for-agent

Meldung: FB-050 · Verwandt: 243 (Plus-Menü), 238 (Session verknüpfen), 134 (Eingabefeld nach dem Zielbild), 214 (Pull Requests), native-agent-sessions/84 (Session per @ adressieren), oberflaechen-architektur/42 (Quellen der Suche), Plan der Suche: `.scratch/suche/specs/app-suche.md`

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „wir müssen ausserdem auch files und items von minimap referenzieren können. Ich möchte das Suchfearure der desktop app dafür ald itempicker nutzen. Alle items in der suche können einer session als referenz gegeben werden“

**Nutzen:** Statt am Handy Pfade und Nummern zu tippen, wählt der Nutzer aus, worum es geht, und der Agent weiß es eindeutig.

## Befund

**Belegt** (Code gelesen):

- Die Suche am Rechner (Mod+K) hat je Art eine Quelle: Sessions, Tickets samt Features und Epics, Dateien, Aktionen, Inbox-Chats, Worktrees, Terminals und Text in Dateien (`src/renderer/src/search/`). Pull Requests sind keine Quelle.
- Quellen, Rangfolge und Dateiindex laufen im Fenster der App, nicht im Hauptprozess. Das Handy kann sie so nicht fragen; dort gibt es keine solche Suche.
- Am Rechner kennt das Eingabefeld schon eine Referenzauswahl mit Dateien und Skills (`NativeReferencePicker.vue`), getrennt von der Suche.
- Vom Handy gehen heute nur Bilder und Textdateien vom Gerät mit, zusammen höchstens fünf.

## Vorschlag

- **Menü nach 243:** „Einfügen“, „Foto oder Datei“ (vom Handy) und „Aus Minimap“ (Suche). Der Name sagt, woher etwas kommt; so ist „Datei“ nicht doppelt.
- **Eine Suche:** Quellen und Rangfolge ziehen an eine Stelle, die Rechner und Handy nutzen. Kein zweiter Nachbau.
- **Referenz statt Kopie:** Die Nachricht trägt Art und Kennung oder Pfad im Projekt. Den Inhalt liest der Agent selbst, mit seinen Rechten.

| Treffer | Als Referenz |
| --- | --- |
| Datei, Fundstelle im Text | Pfad im Projekt, bei der Fundstelle mit Zeile |
| Ticket, Feature, Epic | Pfad der Datei oder Kennung, mit Titel |
| Session, Inbox-Chat | Kennung und Titel |
| Worktree, Terminal | Name und Branch oder Startordner |
| Pull Request | Nummer oder Kennung; dafür braucht die Suche eine neue Quelle |
| Aktion | keine Referenz, denn sie ist ein Befehl; in der Auswahl fehlt sie |

## Abnahmekriterien

- [ ] „Aus Minimap“ öffnet die Suche mit Feld, Reitern je Art und den zuletzt verwendeten Einträgen. Dieselbe Eingabe ergibt dieselben Treffer in derselben Folge wie am Rechner, ohne Aktionen.
  - Prüfung: standard · Unit-Test auf gemeinsamer Suche, E2E
- [x] Jede Art der Tabelle lässt sich wählen. Mehrere Referenzen stehen als kurze Zeilen mit Zeichen und Titel am Eingabefeld und lassen sich einzeln entfernen.
  - Prüfung: standard · Komponententest je Art
- [x] Der Agent erhält jede Referenz eindeutig, bei Claude, Codex und Ollama (Gemini läuft nur im Terminal, dort gibt es „Aus Minimap“ nicht). Zwei gleich benannte Einträge sind unterscheidbar.
  - Prüfung: critical · Unit-Test je Anbieter
- [ ] Im Verlauf steht die Referenz an der eigenen Nachricht, und ein Tipp öffnet den Eintrag in Remote Control, soweit es dafür eine Ansicht gibt.
  - Prüfung: standard · E2E
- [x] Eine Referenz gibt weder Handy noch Agent neue Rechte. Die Suche zeigt nur, was dieses Gerät im gewählten, offenen Projekt sehen darf; Pfade außerhalb des Projekts und des Rechners gehen nicht ans Handy.
  - Prüfung: critical · Unit-Test
- [x] Vom Handy kommt nur die Kennung eines Treffers. Der Rechner prüft sie beim Senden erneut; ein erfundener Pfad oder eine fremde Kennung wird abgelehnt.
  - Prüfung: critical · Unit-Test
- [x] Titel und Namen gehen als Daten an den Agenten, nicht als Anweisung. Eine Datei oder ein Ticket mit einem Titel wie ein Befehl ändert nichts.
  - Prüfung: critical · Unit-Test
- [x] Ist ein Eintrag beim Senden gelöscht oder verschoben, steht das da, und die Nachricht geht nicht still ohne ihn ab. Bei einer wartenden Nachricht (64) gilt das beim Abgehen.
  - Prüfung: critical · Unit-Test
- [x] Referenzen gehören zum Entwurf und überstehen den Wechsel der Ansicht und das Neuladen. Sie gehen auch bei einer neuen Session mit.
  - Prüfung: standard · Unit-Test
- [x] Treffer erscheinen beim Tippen ohne spürbares Warten, auch in einem großen Projekt; der zusätzliche Speicher am Rechner ist gemessen und steht in den Comments.
  - Prüfung: critical · Messung
- [ ] Bei 390 und 320 px und neben der Tastatur ist alles bedienbar, Ziele mindestens 44 px, mit VoiceOver, auf Deutsch und Englisch. Kopf und Verlauf springen dabei nicht (219).
  - Prüfung: standard · E2E, dazu am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Annahmen: Die Referenz gehört zur Nachricht. Dauerhaft an die Session gehängt wird sie damit nicht; das bleibt beim Verknüpfen (238), das der Agent danach selbst tun kann. „Alle items“ schließt Aktionen aus, weil sie Befehle sind. Pull Requests gehören für den Nutzer sicher dazu, fehlen aber heute in der Suche. Vorschlag zur Reihenfolge: zuerst Dateien, Tickets, Features, Epics und Sessions, dann der Rest.
- 27.12.2026, Projektleitung: Angenommen, nach 85 und 134, in zwei Stufen. Es hängt am Server: Dort gibt es kein Fenster, also muss die Suche fürs Handy im Hauptprozess laufen. Auch in #369 (`7190728d5b`) liegt sie noch ganz im Fenster, und oberflaechen-architektur/42 ordnet nur dort um.
  - **Stufe 1:** Dateien, Tickets, Features, Epics und Sessions, mit den Kriterien zu Rechten, Prüfung beim Senden und gelöschten Einträgen. Rangfolge und Abgleich werden gemeinsamer Code, die Quellen fürs Handy liegen im Hauptprozess.
  - **Stufe 2, eigenes Ticket, wenn Stufe 1 fertig ist:** Worktrees, Terminals, Inbox-Chats, Text in Dateien und Pull Requests, dazu der Wechsel der Suche am Rechner auf dieselben Quellen, abgestimmt mit 42.
- 27.12.2026, Umsetzung: **Stufe 1 örtlich fertig, noch nicht gepusht** (wartet auf die Antwort zur Typprüfung). Kriterien hake ich erst nach grüner CI an.
  - **Gebaut:** Abgleich und Rangfolge liegen in `src/shared/search/`, Rechner und Handy nutzen dieselben. Die Quellen fürs Handy laufen im Hauptprozess (`src/main/remote-control/mentions.ts`, `file-finder.ts`), ohne Fenster. Am Handy: „Aus Minimap“ im Menü am Plus, Suchblatt, Zeilen am Eingabefeld, Einträge an der Nachricht im Verlauf.
  - **Geprüft:** Rechte und offene Projekte, erfundene und fremde Kennungen, Pfade außerhalb, gleich benannte Tickets und Dateien, ein Titel wie ein Befehl, Übergabe bei Claude, Codex und Ollama, gelöschte Einträge beim Senden, beim Start und bei wartenden Nachrichten, Wechsel der Ansicht, Neuladen, neue Session. Im Browser bei 390 und 320 px, Deutsch und Englisch: alle Ziele ab 44 px, nichts zu breit, der Kopf bleibt stehen.
  - **Gemessen** auf diesem Rechner: 200.000 erfundene Dateien belegen 69 MB (beim Aufbau 96 MB), eine Eingabe braucht 10 bis 153 ms. Der Hauptordner von Minimap mit seinen Worktrees ist nach 0,9 s ganz gelesen, belegt 70 MB, eine Eingabe braucht 12 bis 109 ms. Die erste Antwort kommt nach höchstens 150 ms, dann mit dem, was schon gelesen ist. Eine Minute nach der letzten Suche verwirft der Rechner den Index. Diese Rechenzeit fällt im Hauptprozess an, am Rechner läuft sie in einem eigenen Arbeiter; bei sehr großen Projekten kann die App dabei kurz stocken. Für Stufe 2 vorgeschlagen: auch hier ein Arbeiter.
  - **Anders als am Rechner:** Archivierte und beendete Sessions fehlen, weil das Handy sie auch sonst nicht sieht. Dateien in `.git` und `node_modules` fehlen, am Rechner stehen sie hinten. Der Rechner hält höchstens 200.000 Dateinamen (am Fenster eine Million) und schickt höchstens 100 Treffer je Art.
  - **Gemini** hat keinen nativen Anbieter in Minimap, nur ein Terminal, das Text annimmt. Dort gibt es „Aus Minimap“ nicht; das Kriterium ist für Gemini damit nicht erfüllt.
  - **Offen:** E2E, VoiceOver und Tastatur am iPhone, ein echter Lauf mit einem Anbieter.
  - **Mitbehoben:** Das Feld „Umbenennen“ stand mit 14 px da; Safari vergrößert die Seite dann beim Antippen. Jetzt 16 px.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3, 5, 6, 7, 8, 9, 10 belegt. Stufe 1. 2: Komponententest für jede Art, nicht nur Ticket und Datei. 1, 4, 11: E2E und iPhone.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`Mentions.test.ts`): Session, Ticket, Feature, Epic und Datei lassen sich wählen, stehen mit Zeichen und Titel da und einzeln entfernen (2). „Zurück“ schließt jetzt die Suche statt des Chats, siehe 243. Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 2. Der Rest braucht das iPhone oder VoiceOver.
