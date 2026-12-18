---
stage: build
---

# 75: M15 · Arbeitsstände und Worktrees in beide Richtungen verknüpfen

**What to build:** Vorhaben und konkrete Arbeitskopien unabhängig auswählen und zuordnen. Bisherige Worktree-Aktionen und Schutzregeln bleiben innerhalb der gemeinsamen Ansicht erhalten.

**Type:** task

**Blocked by:** 57, 74

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Arbeitsstand ohne Worktree, unzugeordneter Worktree, mehrere Vorhaben je Arbeitskopie und mehrere Arbeitskopien je Vorhaben sind in beiden Richtungen auffindbar. Die Verknüpfung ändert weder Besitzer noch Ticketstatus oder Rechte.
- [ ] Vorschau, aktuelle Arbeitskopie und Schreibziel der Session bleiben getrennt. Nur eine bewusste Auswahl wechselt das Ziel. Weder Navigation noch Verknüpfen senden Kontext, verschieben laufende Prozesse oder ändern Git-Dateien.
- [ ] Im Hauptbereich bleiben Basis, Pfad, Branch, Sessions, Commits, Dateien und Diff erreichbar. Neue Session im Hauptordner, in bestehendem oder neuem Worktree mit und ohne Arbeitsstand prüfen. Bei mehreren Treffern ist die Auswahl explizit.
- [ ] Öffnen, Pfad kopieren, Terminal, Vorbereiten, Zusammenführen, Aufräumen, Worktree entfernen und fehlenden Eintrag entfernen behalten die bisherigen Dialoge, Verfügbarkeits- und Sperrregeln. Den Hauptordner niemals wie einen entfernbaren Worktree behandeln.
- [ ] Beim Entfernen, Archivieren oder Löschen einer Seite bleibt die andere erhalten. Nach Ersetzen eines Pfads dürfen weder Zuordnung noch Datei- oder Exportziel auf die neue Kopie übergehen. Nach Neustart veraltete Verweise anzeigen.
- [ ] Projektwechsel, Rücknavigation und neue Sessions erhalten den jeweils richtigen Arbeitsordner. Verspätete Tests bleiben der ursprünglichen Ausführung zugeordnet. Suchtreffer und Rückkehr aus dem Chat öffnen die erwartete Ansicht.

- [ ] D51 · Bei aktuell gewähltem feature/git-panel einen Chat aus der Vorschau von main starten. „Session in main“ und die abweichende aktuelle Arbeitskopie bleiben am Eingabefeld sichtbar. Weder Start noch Versand ändern den aktuellen Branch.

## Comments

Welle 2 · [D46 und Ausgestaltung](../specs/m15-entscheidungen.md) · [Projektidentität](../research/m15/48-projekt.md) · [Weg 02](../prototype/m15/clickdummy.html#2). Der Prototyp zeigt die Zuordnung mit Beispieldaten. Die reale Verhaltensgleichheit ist im Produkt separat zu belegen. [Gemeinsame Prüfschritte](../specs/m15-plan.md).

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 7 (e51bc692c bis 6a84ab5ba), Prüfung am Ende. Neue Session mit und ohne Arbeitsstand sowie die ausdrückliche Wahl bei mehreren Treffern baut 58 auf dem Modell aus `checkout-selection.ts`. Die aktuelle Arbeitskopie gilt je Umgebung und überdauert keinen Neustart. Den echten D51-Weg belegt nur E2E oder eine Live-Prüfung.
