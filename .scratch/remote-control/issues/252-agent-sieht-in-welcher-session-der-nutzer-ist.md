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

- [ ] Hat der Nutzer am Handy einen Chat offen und die App ist sichtbar, nennt das Werkzeug genau diese Session mit Kennung, Titel, Status, Ort „Handy“ und Zeitpunkt.
  - Prüfung: standard · Integrationstest · Nutzer
- [ ] Sind Rechner und Handy offen, stehen beide in der Antwort, das zuletzt benutzte zuerst. Ein Agent erkennt, wenn die Angabe alt oder nicht eindeutig ist.
  - Prüfung: standard · Unit-Test
- [ ] Ist das Handy gesperrt, die App im Hintergrund, die Verbindung weg oder die Freigabe beendet, gilt dort keine Session mehr als offen. Zeigt das Handy eine Liste oder eine andere Seite, wird keine Session geraten.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Ein Agent erfährt nur Sessions seines eigenen Projekts. Ist der Nutzer woanders, sagt die Antwort nur das, ohne Namen.
  - Prüfung: critical · Unit-Test mit zwei Projekten
- [ ] Der Nutzer kann das Mitteilen für das Handy abschalten, wie „Seite mitsenden“ am Fenster. Inhalte des Chats oder des Eingabefelds stehen nie in der Antwort.
  - Prüfung: critical · Unit-Test, Komponententest
- [ ] `view_show` ohne Handy antwortet wie heute.
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahmen: `view_show` wird erweitert statt ein zweites Werkzeug für dieselbe Frage angelegt. Gefragt wird auf Bedarf; ein Verlauf, wann der Nutzer wo war, entsteht nicht.
- 27.12.2026, Projektleitung: angenommen, die Annahmen gelten. Bauen nach 248, vor 253. `view_show` erweitern, kein neues Werkzeug (die Grenze von 40 ist mit #369 ausgeschöpft).
