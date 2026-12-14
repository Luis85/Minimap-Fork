---
stage: verify
---

# 06: Agenten und schreibende Workflow-Schritte je Arbeitskopie abgleichen

**What to build:** Direkte Agenten-PTYs bis Exit und schreibende lokale Schritte in die gemeinsame Belegungsprüfung aufnehmen.

**Type:** task

**Blocked by:** 01

**Status:** claimed

[IR-06](../specs/befunde.md) · P1 · Worktrees · Integrationslücke · 3–5 PT · Sicherheit mittel bis hoch · Vor Merge ja

## Auswirkung

Verschiedene Aufträge können gleichzeitig denselben Checkout ändern, ohne dass der zweite Nutzer den Konflikt sieht.

## Ziel

Direkte Agenten-PTYs bis Exit und schreibende lokale Schritte in die gemeinsame Belegungsprüfung aufnehmen.

## Schritte zum Nachstellen

Im selben Hauptordner nativen Schreiber und BPMN-Befehl mit workspace oder direkten Codex-Agenten in beiden Reihenfolgen anfordern. Statischer Kontrollfluss, keine beobachtete Dateikollision.

src/main/app/workflow-actors.ts:74–87, ipc/routes/start-direct.ts:41–84, git/worktree-use.ts:23–35, app/native-lifecycle.ts:103–112 und git/native-folders.ts:43–60. Shell-Belegung schützt Aufräumen. Eine eigene UUID schützt keinen Ordner.

## Abnahmekriterien

- [x] Gleicher physischer Checkout einschließlich Alias meldet vor der zweiten Wirkung den Konflikt. Unbeaufsichtigt wird zurückgestellt.
- [x] Getrennte Worktrees und normale interaktive Shells bleiben möglich. Nach bestätigtem Ende wird genau einmal freigegeben.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Abhängigkeit gemäß Tracker. [Prüfstand und Belege](../specs/pruefprotokoll.md).

14.12.2026 · Erster Lauf von `npm run check` abgebrochen (Exit 2). Der Registertest war während des Lint-Laufs nach `tests/unit/main/app/` verschoben worden. Ausgabe von ESLint 10.16.0 (Pfad gekürzt) `Error: ENOENT: no such file or directory, open '…\tests\unit\main\ipc\routes\handoff-terminal.test.ts'`. Gesamtlauf mit endgültiger Dateiliste neu gestartet.

14.12.2026 · Zweiter Lauf von `npm run check` (Exit 1) nach 12.641 bestandenen Tests bei `fallow health` gestoppt. Ausgabe `src/main/ipc/routes/new-session.ts:131 reserveManual` · `1 Funktionen über einer Schwelle, Deckel 0: Es kam etwas hinzu.` (CRAP 42,0 bei 0 % Abdeckung). Drei Routentests für Belegung, Umgebungswechsel und Widerruf ergänzt.

14.12.2026 · `npm run check` und `npm run quality:change -- --base b43da6fbf` bestanden. [Umsetzung, Regressionstests und verbleibende Grenzen](../specs/welle-b-pruefung.md). Zur gemeinsamen Prüfung vorgelegt.

14.12.2026 · Nachprüfung · Fortsetzen, Rückfrage im Fenster, sofortige Übernahme kurzer Starts und wiederholbarer Workflow-Schritt geprüft. [Gegenproben und Grenzen](../specs/welle-b-nachpruefung.md). Erster Korrekturlauf von `npm run check` (Exit 1) nach 12.661 bestandenen Tests bei `fallow health`. Ausgabe `tests/unit/main/app/resume-writer.test.ts:86 <arrow>` · `1 Funktionen über einer Schwelle, Deckel 0: Es kam etwas hinzu.` Erwartungswerte in einer Tabelle zusammengefasst (`c8c155eb5`). Änderungsprüfung bestanden. Zur erneuten Abnahme offen.

14.12.2026 · Erneuter Gesamtlauf auf `b78e8dae9` unter Windows bestanden. `npm run check` meldete null Funktionen über der Schwelle, die simulierte Electron-Stufe 234 bestandene Fälle und einen übersprungenen Linux-Fall. Anschließend wurden in zwei Tests die Pfadregeln an das Betriebssystem des Testverzeichnisses gebunden. [Prüfprotokoll](../specs/welle-b-nachpruefung.md).
