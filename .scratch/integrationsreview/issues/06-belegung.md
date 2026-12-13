# 06: Agenten und schreibende Workflow-Schritte je Arbeitskopie abgleichen

**What to build:** Direkte Agenten-PTYs bis Exit und schreibende lokale Schritte in die gemeinsame Belegungsprüfung aufnehmen.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

[IR-06](../specs/befunde.md) · P1 · Worktrees · Integrationslücke · 3–5 PT · Sicherheit mittel bis hoch · Vor Merge ja

## Auswirkung

Verschiedene Aufträge können gleichzeitig denselben Checkout ändern, ohne dass der zweite Nutzer den Konflikt sieht.

## Ziel

Direkte Agenten-PTYs bis Exit und schreibende lokale Schritte in die gemeinsame Belegungsprüfung aufnehmen.

## Schritte zum Nachstellen

Im selben Hauptordner nativen Schreiber und BPMN-Befehl mit workspace oder direkten Codex-Agenten in beiden Reihenfolgen anfordern. Statischer Kontrollfluss, keine beobachtete Dateikollision.

src/main/app/workflow-actors.ts:74–87, ipc/routes/start-direct.ts:41–84, git/worktree-use.ts:23–35, app/native-lifecycle.ts:103–112 und git/native-folders.ts:43–60. Shell-Belegung schützt Aufräumen. Eine eigene UUID schützt keinen Ordner.

## Abnahmekriterien

- [ ] Gleicher physischer Checkout einschließlich Alias meldet vor der zweiten Wirkung den Konflikt. Unbeaufsichtigt wird zurückgestellt.
- [ ] Getrennte Worktrees und normale interaktive Shells bleiben möglich. Nach bestätigtem Ende wird genau einmal freigegeben.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Abhängigkeit gemäß Tracker. [Prüfstand und Belege](../specs/pruefprotokoll.md).
