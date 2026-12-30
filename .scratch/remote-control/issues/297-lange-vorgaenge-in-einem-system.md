# 297: Lange Vorgänge laufen über ein gemeinsames, überwachbares System

**What to build:** Was länger dauert, läuft am Rechner als „Vorgang“ mit benannten Schritten, Ausgang und Abbruch. Rechner und Handy zeigen jeden Vorgang mit derselben Schrittliste, und ein neuer Vorgang braucht nur eine Beschreibung seiner Schritte.

**Type:** task

**Status:** needs-triage

Meldung: FB-106 · Verwandt: 54 (Ausgang eines Auftrags), 216 (Projekt öffnen), 272 (Eventlog), 296 (Start mit Arbeitsordner), systemmonitor, worktree-management

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer, nach FB-104 und FB-105: „gestartet haben alle, es ist nur zäh. hier sollte auch ein ähnlicher initialisierungsprozess durchlaufen wie wir in schon beim projektladen nutzen. Wir sollten generell all diese langen prozesse konsolidieren und in ein sauber zu überwachendes und erweiterbares system refactorn“

**Nutzen:** Nichts wirkt mehr eingefroren, egal was gerade läuft und von wo man zuschaut. Wo es zäh ist, steht in Zahlen da, statt dass jemand Spuren auf der Platte sucht.

## Befund

**Belegt** (nur gelesen, Liste nicht vollständig):

- Das Vorbild gibt es nur im Fenster am Rechner: `loadPlan` (`use-load-plan.ts`) mit den Zuständen wartet, läuft, fertig, eingeschränkt, gescheitert und Zeiten je Schritt; `StartupChecklist.vue` zeigt es, mit „Erneut versuchen“. Die Schritte sind fest auf Fenster und Projekt zugeschnitten, der Stand lebt in der Oberfläche.
- Der Sessionstart am Rechner hat eigene Schritte (`StartPhase` in `session-progress.ts`), das Beenden weitere (`StopPhase`). Der Start vom Handy meldet keinen davon.
- Der Abruf aus Azure DevOps zählt mit einer dritten Form (`FetchProgress`).
- Das Handy kennt für lange Aufträge nur „läuft noch“ (202) ohne Inhalt.
- Abbrechen ist mehrfach einzeln gelöst, etwa `start-cancels.ts` und `folder-tasks.ts`; beim Start vom Handy fehlt es.
- Dauer misst `timeOperation` in `timing.ts`, nur wenn die Aufzeichnung an ist und ohne Bezug zum einzelnen Vorgang.

## Vorschlag

1. Entwurf mit vollständiger Bestandsliste und ADR: Was ist ein Vorgang, wem gehört er, was überlebt einen Neustart?
2. Ein kleiner Kern am Rechner, als Erstes für den Start mit Arbeitsordner.
3. Danach je Push ein weiterer Vorgang: Projekt öffnen, Abgleich des Backlogs, Abrufe, Vorbereitung eines Worktrees.

Kein Vorgang in diesem Sinn sind Läufe der Agenten und der Workflows. Sie haben eigene Zustände und behalten sie.

## Abnahmekriterien

- [ ] Vor dem Bau liegen Bestandsliste und ADR vor und sind vom Nutzer angenommen. Die Liste sagt je Vorgang: umziehen, bleiben oder später, mit Grund.
  - Prüfung: critical · Nutzer
- [ ] Ein Vorgang hat Kennung, Art, Bezug (Projekt, Chat oder Pull Request), geordnete Schritte mit Zustand und Zeiten und genau einen Ausgang: fertig, gescheitert mit Grund, abgebrochen oder ungewiss.
  - Prüfung: critical · Unit-Test
- [ ] Jeder Schritt hat eine Höchstdauer. Kein Vorgang bleibt für immer „läuft“, auch nicht nach einem Absturz oder Neustart der App.
  - Prüfung: critical · Unit-Test mit gestellter Uhr
- [ ] Rechner und Handy zeigen denselben Stand mit denselben Schritten und Wörtern, im Aufbau der Schrittliste vom Projektladen. Wer später dazukommt, sieht den aktuellen Stand.
  - Prüfung: critical · Komponententest auf beiden Seiten · Nutzer
- [ ] Laufende und zuletzt beendete Vorgänge samt Dauer je Schritt stehen an einer Stelle am Rechner. So ist ablesbar, welcher Schritt bremst.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein neuer Vorgang entsteht aus der Beschreibung seiner Schritte und den Texten dazu; Anzeige, Weg zum Handy, Zeiten und Abbruch kommen ohne weiteren Code mit.
  - Prüfung: critical · Review anhand eines zweiten umgezogenen Vorgangs
- [ ] Ist ein Vorgang umgezogen, ist sein alter Weg entfernt; es gibt nie zwei Quellen für denselben Stand.
  - Prüfung: critical · review
- [ ] Ein Gerät sieht nur Vorgänge, deren Projekt es sehen darf. Pfade, Befehlsausgaben und Inhalte von Nachrichten gehen nicht zum Handy und nicht in die Messwerte.
  - Prüfung: critical · Vertragstest
- [ ] Vorgänge, die noch nicht umgezogen sind, verhalten sich wie vorher.
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Vorschlag zur Reihenfolge: 296 Teil 1 nicht aufhalten, aber seine Schritte gleich so benennen und übertragen, dass sie hier der erste Vorgang werden.
- 27.12.2026, Feedback: Annahme: Das System meldet Vorgänge und macht sie abbrechbar, es beschleunigt sie nicht. Was bei der Messung aus 296 als langsam auffällt, bekommt eigene Tickets.
- 27.12.2026, Projektleitung: Angenommen, aber noch nicht freigegeben. Bestandsliste und Entwurf des ADR schreibe ich, sobald #369 in #384 ist: Der Umbau am Tor ändert gerade die Wege, über die das Handy vom Rechner erfährt, eine Liste von heute wäre gleich überholt. Danach entscheidet der Nutzer, und erst dann wird der Kern gebaut. 296 Teil 1 wartet nicht darauf. Läufe von Agenten und Workflows bleiben außerhalb, wie vorgeschlagen.
