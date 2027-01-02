# 351: Das aktive Eingabefeld hat drei Zeilen: Kontext, Text, Einstellungen

**What to build:** Wer ins Eingabefeld am Handy tippt, sieht drei Zeilen: oben den Kontext der Nachricht, in der Mitte das Textfeld, das mit dem Text wächst, unten Plus, Berechtigungen, „Backend“ und „Senden“. Inaktiv bleibt es eine Zeile.

**Type:** task

**Status:** needs-triage

Meldung: FB-134 · Verwandt: 231 (Kapsel in Ruhe), 52 (einzeilig bis zum Antippen), 283 (Symbole statt Wörter), 288 (Beschreibung je Ort), 340 (Mindmap und „PR erstellen“ neben „Senden“), 268 (Agent wählen), 269 (in laufende Session schreiben), 352, 353

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Der Composer sollte immer dreizeilig sein. 1. Row Context tools, 2. reihe die textarea die wachsen darf. 3. Zeile + Button, Permissions, Backend Settings (Hier sind provider, model, effort). In der ersten Reihe 1. Der Agent, Schalter um aktuelle View zu teilen, Worktree und PR Settings bei neuer Session.“

Kurz danach stellte der Nutzer klar: „Der aktive composer soll dreizeilig sein, der insktive ist eine zeile“. Das ersetzt das „immer“ oben.

**Nutzen:** Beim Schreiben steht alles am selben Platz, beim Lesen bleibt der Platz dem Verlauf. Man sieht vor dem Schreiben, wer antwortet, was er mitbekommt und womit er arbeitet.

## Befund

**Belegt** (nur gelesen):

- Heute ist das Feld in Ruhe eine Kapsel mit einer Zeile; Auswahlen erscheinen erst beim Schreiben (231, 52). Dabei bleibt es. Neu ist der feste Aufbau des aktiven Felds.
- Welche Auswahl an welchem Ort steht, legt eine Tabelle fest (`composer-places.ts`, 288), mit „über dem Text“ und „unter dem Text“. Der neue Aufbau passt dazu.
- Anbieter und Modell sind heute eine Auswahl, Aufwand eine zweite, Berechtigung eine dritte.
- Im offenen Chat steht nur die Berechtigung zur Wahl. Einen Auftrag, Modell oder Aufwand eines laufenden Chats zu ändern, kennt das Handy nicht.

## Aufbau

| Zeile | Neuer Chat | Offener Chat |
| --- | --- | --- |
| 1 Kontext | Agent, Ansicht teilen, Worktree, Pull Request | Agent (nur Anzeige), Ansicht teilen |
| 2 Text | wächst mit dem Text | ebenso |
| 3 Einstellungen | Plus, Berechtigung, Backend, Senden | Plus, Berechtigung, Backend, „PR erstellen“, Mindmap, Senden |

„Backend“ ist ein Knopf, der Anbieter, Modell und Aufwand zusammen nennt, etwa „Opus · hoch“. Er öffnet ein Blatt mit allen dreien.

## Abnahmekriterien

- [ ] Neuer Chat, offener Chat und Pull Request liegen als Bilder bei 390 und 320 Pixel vor, aktiv und inaktiv. Einen Clickdummy will der Nutzer nicht; er prüft in der App.
  - Prüfung: review · Bilder · Nutzer
- [ ] Aktiv hat das Feld an jedem Ort, an dem man eine Nachricht schreibt, drei Zeilen. Nur die Textzeile wächst mit dem Text und rollt ab ihrer Höchsthöhe.
  - Prüfung: critical · Test im Browser, der misst · Nutzer
- [ ] Inaktiv ist es eine Zeile wie heute, mit Plus, Text, Mindmap und „Senden“. Aktiv ist es, solange der Fokus im Feld oder auf einem seiner Knöpfe steht oder ein Blatt daraus offen ist, und solange Text oder Anhänge darin liegen.
  - Prüfung: critical · Komponententest je Fall · Nutzer
- [ ] Ist „Alles erlauben“ an, zeigt auch das inaktive Feld dafür ein kleines Zeichen, ohne Wort. Fragt der Chat vorher, steht dort nichts.
  - Prüfung: standard · Komponententest, Bilder
- [ ] Jede Auswahl steht in der Zeile aus der Tabelle oben und in dieser Reihenfolge. Passt eine Zeile nicht, lässt sie sich seitlich schieben; „Senden“ und seine Nachbarn aus 340 bleiben immer sichtbar.
  - Prüfung: standard · Test im Browser bei 320 und 390 Pixel
- [ ] „Backend“ öffnet ein Blatt mit Anbieter, Modell und Aufwand. Nicht verfügbare Kombinationen stehen gesperrt da, mit Grund.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Im offenen Chat zeigt „Backend“, womit er arbeitet. Was sich dort nicht ändern lässt, ist als Anzeige erkennbar, nicht als toter Knopf.
  - Prüfung: standard · Komponententest
- [ ] Bei offener Tastatur auf dem iPhone 14 bleiben über dem Feld mindestens fünf Zeilen des Verlaufs lesbar, solange der Text eine Zeile hat.
  - Prüfung: critical · Nutzer am iPhone, Messung im Browser
- [ ] Verlauf und Kopf springen beim Öffnen und Schließen der Tastatur nicht.
  - Prüfung: critical · Test im Browser · Nutzer
- [ ] Terminal, Antwort auf eine offene Frage und Inbox behalten ihre Knöpfe; fehlt einer Zeile dort jeder Inhalt, entfällt sie, statt leer zu stehen.
  - Prüfung: standard · Komponententest je Ort
- [ ] Die Aufteilung steht nur in der Tabelle der Orte (288). Entwürfe aus der vorigen Fassung sind noch da.
  - Prüfung: standard · review, Komponententest

## Comments

- 28.12.2026, Feedback: Annahmen: Gilt für das Handy. Mit angefangenem Text bleibt das Feld wie heute offen, auch ohne Tastatur. Mindmap und „PR erstellen“ nannte der Nutzer nicht; sie bleiben nach 340 neben „Senden“. Der Weg zu einer laufenden Session (269) steht in Zeile 1 beim Agenten, weil beide sagen, wer antwortet.
- 28.12.2026, Feedback: Die Agentenwahl selbst kommt mit 268. Bis dahin zeigt Zeile 1 „Minimap“ ohne Auswahl.
- 28.12.2026, Feedback: Modell oder Aufwand in einem laufenden Chat zu ändern, ist nicht enthalten und wäre ein eigenes Ticket.
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau; gemeinsame Planung mit 268, zuerst Clickdummy.
- 28.12.2026, Feedback: Der Nutzer: „kein clickdummy, mach die änderungen vor release“. Der Clickdummy entfällt damit. Das Zeichen für „Alles erlauben“ im inaktiven Feld ist meine Annahme, weil 356 das Wort aus dem Kopf nimmt.
- 28.12.2026, Projektleitung: Freigegeben, ohne Clickdummy, vor dem Release 0.1.0. Eigener Pull Request nach #372; Reihenfolge 356 mit 351, 353, 352.
- 28.12.2026, Projektleitung: Worktree und Pull Request in Zeile 1 kommen mit 352 erst nach 0.1.0; bis dahin stehen sie dort nicht.
- 02.01.2027, Product Manager: Entscheidung des Nutzers: nicht mehr in 0.1.1, sondern im gemeinsamen Eingabefeld für Rechner und Handy (composer/06, Entwurf in Fork-PR 62). **Bitte nicht einzeln bauen.** Die Kriterien hier gelten weiter, bis sie dort stehen; danach schließt der Nutzer dieses Ticket.
