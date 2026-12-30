# 455: Workflows am Handy ansehen, bearbeiten und verwalten

**What to build:** In den Einstellungen am Handy gibt es einen Bereich „Workflows“. Dort legt man Workflows an, ändert ihre Schritte und verwaltet sie.

**Type:** task

**Status:** needs-triage

Meldung: FB-162 · Verwandt: 454 (Aufnahmeknopf je Ansicht), 289 (Standardagent je Seite), 81 (Agenten am Handy), 338 (eigenes Recht zum Anlegen von Projekten), workflows (Definitionen und Läufe), workflow-board/91 (Läufe steuern)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Workflows müssen durch den User im Remote Control Mobile Settings editierbar und managebar sein“ (ganzes Zitat in 454)

**Nutzen:** Wer unterwegs merkt, dass ein Ablauf nicht passt, ändert ihn gleich und muss nicht bis zum Rechner warten.

## Befund

**Belegt** (nur gelesen):

- Am Rechner gibt es Workflows als BPMN-Diagramme in `.minimap/workflows/`, mit Entwurf und veröffentlichter Fassung, Prüfung und einem Editor auf der Canvas.
- Für Agenten gibt es Operationen zum Lesen, Anlegen, Speichern, Kopieren, Umbenennen und Starten (`shared/agent-api/operations/write-the-workflows.ts`, `start-a-workflow.ts`). Ein gekoppeltes Gerät darf keine davon aufrufen (`DEVICE_OPERATIONS` in `devices.ts`).
- Geräte haben heute zwei Rechte: Zusatzrechte und Sessions starten.
- Ein Workflow kann Befehle und Dienste auf dem Rechner ausführen. Ihn zu ändern wiegt deshalb schwerer als eine Nachricht.

## Vorschlag

Am Handy zeigt ein Workflow seine Schritte als Liste, nicht als Diagramm. Einfache Abläufe lassen sich ganz bearbeiten; bei Verzweigungen und Teilprozessen ändert man die Angaben der Schritte, den Aufbau weiter am Rechner. Statt selbst zu ändern, kann man auch einen Agenten darum bitten und bestätigt dessen Vorschlag.

## Abnahmekriterien

- [ ] Vor dem Bau gibt es einen Clickdummy zusammen mit 454, den der Nutzer bestätigt.
  - Prüfung: review · Clickdummy · Nutzer
- [ ] Die Sicherheitsprüfung des Entwurfs ist vor dem Bau abgeschlossen; ihr Ergebnis steht hier.
  - Prüfung: critical · Sicherheitsprüfung
- [ ] Die Einstellungen zeigen alle Workflows des Projekts mit Name, Stand (Entwurf, veröffentlicht, ungültig) und wo sie verwendet werden, etwa am Aufnahmeknopf.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Anlegen aus einer Vorlage oder leer, Umbenennen, Kopieren, Archivieren und Löschen gehen am Handy. Löschen nennt vorher, was den Workflow verwendet.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Schritte lassen sich lesen, hinzufügen, ändern, entfernen und ordnen: Art, Name, Anweisung, Agent und nötige Bestätigung.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Was das Handy nicht bearbeiten kann, zeigt es an und lässt es beim Speichern unverändert.
  - Prüfung: critical · Test mit allen Workflows des Projekts: laden, speichern, vergleichen
- [ ] Änderungen bleiben ein Entwurf. Erst „Veröffentlichen“ macht sie wirksam, nach einer Übersicht der Änderungen; ungültige lassen sich nicht veröffentlichen, und der Grund steht am Schritt.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Laufende Workflows behalten ihre Fassung.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Die Rechte sind aufgeteilt: Ansehen, Umbenennen und Archivieren sind getrennt vom Ändern der Schritte und vom Veröffentlichen. Dafür ist „Workflows bearbeiten“ ein eigenes Recht je Gerät, anfangs aus, nur am Rechner zu vergeben. (Annahme; über ein neues Recht entscheidet der Nutzer)
  - Prüfung: critical · Vertragstest je Recht · Nutzer
- [ ] Schritte, die Befehle oder Dienste ausführen, sind deutlich gekennzeichnet. Eine Änderung vom Handy gibt keinem Workflow von selbst mehr Rechte und gilt nicht als Freigabe am Rechner.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Haben Rechner, Agent oder ein zweites Gerät inzwischen etwas geändert, wird nichts still überschrieben.
  - Prüfung: critical · Test am Hauptprozess mit gleichzeitiger Änderung
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt. Die Annahme zum eigenen Recht folgt der Entscheidung des Nutzers zu 338 („Projekte anlegen“ als eigenes Recht).
- 30.12.2026, Feedback: Vorgaben der Projektleitung ergänzt: Sicherheitsprüfung vor dem Bau und aufgeteilte Rechte. Gebaut wird nach 454.
