# 454: Der Idee-Knopf im Backlog wird zum einstellbaren Aufnahmeknopf je Ansicht

**What to build:** Der Knopf „Idee“ im Backlog am Handy nimmt Neues in die gewählte Ansicht auf. Für jede Ansicht legt der Nutzer Zeichen und Workflow fest. Ein Tipp öffnet das Eingabefeld mit diesem Workflow.

**Type:** task

**Status:** needs-triage

Meldung: FB-161 · Verwandt: 455 (Workflows am Handy verwalten), 451 bis 453 (Ansichten „Meilensteine“ und „Pläne“), 336 (Idee im Kopf jeder Hauptseite), 288 (Eingabefeld aus einer Beschreibung je Ort), 289 (Standardagent je Seite)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Ich möchte den Idea button im Backlog konfigurierbar machen. Ich möchte Icon und hinterlegten Workflow konfigurieren können. Der idea button wird der ingest button für das Backlog und startet für die jeweilige gewählte Ansicht den vom user eingestellten ingest workflow. Jede View im Backlog kann ihren eigenen Ingest Button konfigurieren. Klick auf den Ingest button startet einen hinterlegten Workflow im Composer. Workflows müssen durch den User im Remote Control Mobile Settings editierbar und managebar sein“

**Nutzen:** Neues kommt mit einem Tipp auf dem Weg ins Backlog, der zum eigenen Vorgehen passt: eine Idee anders als ein Feature oder ein Meilenstein.

## Befund

**Belegt** (nur gelesen, Stand `origin/feature/idee-bis-backlog`):

- Der Knopf ist fest: `PullsTop.vue` öffnet immer die Ansicht für eine neue Idee, gleich welche Ansicht des Backlogs gewählt ist.
- Der Ablauf dahinter ist ein fester Text, den Minimap an die erste Nachricht hängt (`composeIdea` in `shared/prompts/idea.ts`, `idea.frame`), kein Workflow. Eine Idee bekommt dabei einen eigenen Worktree.
- Workflows liegen je Projekt in `.minimap/workflows/`. Die Handyseite kennt sie nicht.
- 336 möchte denselben Idee-Knopf auf allen Hauptseiten.

## Vorschlag

Der heutige Ablauf für Ideen bleibt als mitgelieferte Vorgabe für „Arbeit“. Wer nichts einstellt, merkt keinen Unterschied. Auf den übrigen Hauptseiten bleibt der Knopf aus 336 „Idee“; nur im Backlog richtet er sich nach der Ansicht.

## Abnahmekriterien

- [ ] Jede Ansicht im Backlog hat ihren eigenen Aufnahmeknopf an derselben Stelle. Beim Wechsel der Ansicht wechseln Zeichen, Name und Workflow mit.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] In den Einstellungen am Handy wählt man je Ansicht Zeichen, Name und Workflow und kann auf die Vorgabe zurücksetzen. Zeichen kommen aus einer festen, durchsuchbaren Auswahl.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein Tipp öffnet das Eingabefeld und nennt den Workflow und die Rechte, mit denen er läuft. Erst das Senden startet ihn, mit dem Text als Eingabe; Abbrechen startet nichts.
  - Prüfung: critical · Komponententest, Test am Hauptprozess · Nutzer
- [ ] Verlangt der Workflow weitere Angaben, fragt das Eingabefeld sie vor dem Start ab.
  - Prüfung: standard · Komponententest
- [ ] Danach öffnet sich der Chat des Workflows. Fortschritt, Rückfragen und Freigaben sind dort zu sehen und zu beantworten.
  - Prüfung: critical · Test am Hauptprozess, Komponententest · Nutzer
- [ ] Ohne eigene Einstellung verhält sich der Knopf in „Arbeit“ wie heute. Für die übrigen Ansichten liefert Minimap eine passende Vorgabe mit.
  - Prüfung: critical · vorhandene Tests, Komponententest
- [ ] Ist der gewählte Workflow gelöscht, ungültig oder nicht veröffentlicht, sagt der Knopf das beim Tipp und führt zur Einstellung. Er startet nie still etwas anderes.
  - Prüfung: critical · Komponententest je Fall
- [ ] Starten braucht das Recht, Sessions zu starten; ein Workflow bekommt vom Handy aus nie mehr Rechte, als dieses Gerät vergeben darf.
  - Prüfung: critical · Vertragstest je Recht
- [ ] Die Einstellung gilt je Projekt und auf allen gekoppelten Geräten.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt. Annahmen: „Startet im Composer“ heißt, dass der Tipp das Feld mit dem Workflow öffnet und das Senden ihn startet; die Einstellung gilt je Projekt, weil Workflows dem Projekt gehören. Der Knopf heißt in der Oberfläche nicht „Ingest“, sondern nach dem, was er tut, etwa „Neue Idee“ oder „Neues Feature“.
- 30.12.2026, Feedback: Laut Projektleitung ein Clickdummy für 451 bis 455 in 0.1.2, danach zuerst dieses Ticket mit vorhandenen Workflows. Rechte vor dem Start ergänzt.
