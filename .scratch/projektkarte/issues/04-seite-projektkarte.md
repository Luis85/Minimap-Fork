# 04: Seite Projektkarte

**What to build:** Ein Ribbon-Bereich „Projektkarte“ mit ganzer Seite: Zoom *Weit* und *Nah*, Bahnen je Idee, Status als Wort an jedem Knoten, Herkunft und Folgen der Auswahl mit Linien nur dafür, Details mit „Öffnen“, „n brauchen dich“ mit N, Übersicht mit Sichtfenster unten links, ausblendbar.

**Type:** task

**Plan:** Entscheidungen 1–6, 10, 15–18, 20–23, 25, 26 der [Spec](../spec.md); Clickdummy `prototype/projektkarte/` (Runde 2) und `research/projektkarte/critique-runde-1.md`.

**Blocked by:** 03

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Seite steht als Ribbon-Bereich und unter „Gehe zu“; sie liest nur und schreibt nichts.
  - Prüfung: critical · E2E öffnet die Seite über den Ribbon; das Protokoll der Schreibaufrufe bleibt leer · manual
- [ ] *Weit*: Spalten Idee, Feature, Stand mit Zahlen je Feature; das Feature trägt „n braucht dich“ oder „n offen“. *Nah*: Idee als Kopf der Bahn, Spalten Feature bis Pull Request, höchstens drei offene Sessions je Ticket, „+n“ und „n beendet“. `+` und `-` zoomen.
  - Prüfung: critical · Zustände wie im Clickdummy bei 1280 und 1030 px · studio
- [ ] Eine Auswahl zeigt Herkunft und Folgen hell, Linien nur für sie, den Rest leiser; nichts rückt. Details nennen Art, Status als Wort, Anbieter, Agent, Herkunft und Folgen; „Öffnen“ und Doppelklick öffnen Session, Ticket, Board oder Worktree in ihrer Ansicht.
  - Prüfung: critical · Auswahl einer abgezweigten Session · studio
- [ ] Unerkundet (Idee ohne Feature) gestrichelt und leiser, Pull Requests mit „Stand hh:mm“ und leiser, wenn älter als die letzte Abfrage; verworfene Ideen als „n verworfen“.
  - Prüfung: standard · Daten mit alter CI und verworfener Idee · studio
- [ ] Ein Tabstopp, Pfeile folgen Herkunft und Folgen, jeder Knoten wird in Worten angesagt; mit `prefers-reduced-motion` keine Bewegung; keine Farbe ohne Wort; kein Text unter 12 px.
  - Prüfung: critical · Komponententest: Tabstopp, Pfeile, `aria-label` je Knoten, keine Bewegung unter `prefers-reduced-motion`; `npm run live` mit Tastatur · manual
- [ ] Die Übersicht unten links springt ohne Schwenk zu einer Bahn, zeigt „braucht dich“ als Wort und lässt sich ausblenden, gemerkt je Ordner.
  - Prüfung: standard · Ausblenden übersteht Neustart · manual
- [ ] Mit 24 Features und 150 Sessions bleibt die Seite flüssig; Layout ohne Bibliothek für Graphen außer, was die App schon hat.
  - Prüfung: review · Messung mit Lastdaten in den Comments · manual

## Comments

- Manuelle Prüfung durch den Nutzer nach dem Bau: Abnahme der Seite in der App und ein Durchgang mit VoiceOver oder NVDA.

- 2026-12-20: Aus dem Grilling (Entscheidungen 1–6, 10, 15–18, 20–23). Entwurf: [Clickdummy](../prototype/projektkarte/README.md); die Komponenten ziehen beim Bau nach `src/renderer/src/components/project-map/`.
- 2026-12-20: Übergabe an den Autopilot.
