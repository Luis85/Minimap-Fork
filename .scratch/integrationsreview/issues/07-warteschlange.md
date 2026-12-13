# 07: Native Sessions in der Autopilot-Auswahl berücksichtigen

**What to build:** Native Übersicht und Änderungen für Auswahl und letzte Startprüfung berücksichtigen.

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

[IR-07](../specs/befunde.md) · P1 · Board und Autopilot · Integrationslücke · 2–3 PT · Sicherheit hoch · Vor Merge ja

## Auswirkung

Ein bereits nativ bearbeitetes Ticket kann nochmals in einer anderen Arbeitskopie vergeben werden.

## Ziel

Native Übersicht und Änderungen für Auswahl und letzte Startprüfung berücksichtigen.

## Schritte zum Nachstellen

Bereites Ticket ohne Ticket-Worktree mit aktivem nativem Chat im Hauptordner verknüpfen. Die Oberfläche kennt ihn, der Wächter erhält nur die Terminal-Liste.

src/main/app/compose.ts:270–295, app/autopilot-parts.ts:49–61, sessions/sessions.ts:284–294 und src/shared/autopilot/queue.ts:180–222 gegenüber src/renderer/src/stores/sessions.ts:81. Q2 umfasst auch freie lebende Sessions.

## Abnahmekriterien

- [ ] Verknüpfte aktive und freie native Sessions sperren den Start auch bei neuem Zielordner. Unbekannter Status löst keinen Start aus.
- [ ] Ende, Verknüpfung während der Vorbereitung und Session-Wechsel wecken die Prüfung. Danach höchstens ein Start.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Abhängigkeit gemäß Tracker. [Prüfstand und Belege](../specs/pruefprotokoll.md).
