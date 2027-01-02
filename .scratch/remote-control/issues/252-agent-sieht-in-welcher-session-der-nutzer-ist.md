---
stage: verify
---

# 252: Ein Agent sieht, in welcher Session der Nutzer gerade ist, auch am Handy

**What to build:** Ein Agent fragt über die Werkzeuge von Minimap, welche Session der Nutzer gerade offen hat. Die Antwort stimmt am Rechner und am Handy und nennt, wo und seit wann.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-055 · Verwandt: 253 (Nachricht an diese Session), agenten-zugriff/08 (`view_show`), sessions/86 (Post zwischen Sessions)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Ich möchte, dass Agents über das tooling sehen können in welcher Session ich gerade bin und dieser session gezielt Nachrichten schreiben können. Das noch als Ergänzung zu unserer geplanten session-zu-session kommunikation“

**Nutzen:** „Schreib das in den Chat, in dem ich gerade bin“ genügt. Niemand muss Namen oder Kennungen von Sessions heraussuchen.

## Befund

**Belegt:**

- `view_show` nennt am Rechner schon Kennung, Titel und Status der offenen Session. Mit diesem Werkzeug probiert, es antwortet richtig.
- Es kennt nur Fenster am Rechner (`src/main/view/views.ts`). Ist der Nutzer am Handy, nennt es weiter, was zuletzt im Fenster stand, also womöglich die falsche Session.
- Der Schalter „Seite mitsenden“ am Fenster entscheidet, ob ein Agent die Ansicht lesen darf.

**Vermutet:** Die Handyseite holt die Ereignisse der offenen Session über deren Adresse, der Rechner könnte sie also schon kennen. Ob das genügt oder die Seite es eigens melden muss, ist beim Bau zu prüfen.

## Abnahmekriterien

- [x] Hat der Nutzer am Handy einen Chat offen und die App ist sichtbar, nennt das Werkzeug genau diese Session mit Kennung, Titel, Status, Ort „Handy“ und Zeitpunkt.
  - Prüfung: standard · Integrationstest · Nutzer
- [x] Sind Rechner und Handy offen, stehen beide in der Antwort, das zuletzt benutzte zuerst. Ein Agent erkennt, wenn die Angabe alt oder nicht eindeutig ist.
  - Prüfung: standard · Unit-Test
- [x] Ist das Handy gesperrt, die App im Hintergrund, die Verbindung weg oder die Freigabe beendet, gilt dort keine Session mehr als offen. Zeigt das Handy eine Liste oder eine andere Seite, wird keine Session geraten.
  - Prüfung: critical · Unit-Test je Fall
- [x] Ein Agent erfährt nur Sessions seines eigenen Projekts. Ist der Nutzer woanders, sagt die Antwort nur das, ohne Namen.
  - Prüfung: critical · Unit-Test mit zwei Projekten
- [x] Der Nutzer kann das Mitteilen für das Handy abschalten, wie „Seite mitsenden“ am Fenster. Inhalte des Chats oder des Eingabefelds stehen nie in der Antwort.
  - Prüfung: critical · Unit-Test, Komponententest
- [x] `view_show` ohne Handy antwortet wie heute.
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahmen: `view_show` wird erweitert statt ein zweites Werkzeug für dieselbe Frage angelegt. Gefragt wird auf Bedarf; ein Verlauf, wann der Nutzer wo war, entsteht nicht.
- 27.12.2026, Projektleitung: angenommen, die Annahmen gelten. Bauen nach 248, vor 253. `view_show` erweitern, kein neues Werkzeug (die Grenze von 40 ist mit #369 ausgeschöpft).
- 28.12.2026, Umsetzung: Gebaut. Bild: `bilder/252-mitteilen.png` (390 px deutsch, 320 px englisch).
  - **Weg:** Das Handy meldet die offene Session, wenn sie wechselt, und alle 20 Sekunden, solange die Seite zu sehen ist (`remote.report-view`). Der Rechner behält je Gerät nur die letzte Meldung, nur im Speicher. Nach 50 Sekunden Stille, beim Sperren, beim Abschalten, beim Entzug des Geräts und beim Ende der Freigabe gilt dort nichts mehr als offen.
  - **Antwort von `view_show`:** dazu `phones` (Session mit Kennung, Titel, Status, Ort, seit wann, zuletzt gemeldet), `latest` (Fenster oder Handy zuletzt benutzt) und `ambiguous`, wenn das Fenster den Fokus hat und das Handy zugleich zu sehen ist. Ohne Handy ist sie wie bisher, ebenso, wenn der Agent ein bestimmtes Fenster nennt.
  - **Anderes Projekt:** Die Antwort sagt nur `other-project`, ohne Namen und Kennung. Liste, Bericht, Ticket oder Backlog: `other-page`.
  - **Schalter:** Einstellungen, „Offene Session mitteilen“, je Gerät, von Anfang an ein.
  - **Grenzen:** Ist am Rechner kein Fenster des Projekts offen, antwortet `view_show` weiter mit `no-window`, auch wenn das Handy eine Session zeigt. Ist dort „Seite mitsenden“ aus, bleibt die ganze Ansicht verweigert.
  - **Am iPhone ansehen:** ob die Meldung beim Sperren noch hinausgeht. Kommt sie nicht an, endet die Angabe nach 50 Sekunden.
- 28.12.2026, Umsetzung: CI grün auf `a4c0f32717`, läuft in der App. Belegt durch `phone-views.test.ts`, `sight.test.ts` und `Sight.test.ts`. Am iPhone offen: ob die Meldung beim Sperren noch hinausgeht.
