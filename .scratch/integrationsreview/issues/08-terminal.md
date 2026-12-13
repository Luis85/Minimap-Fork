# 08: Erlaubte Übergabe aus dem Chat ins Terminal ermöglichen

**What to build:** Eine angebotene Terminalübergabe scheitert selbst bei erlaubtem Ziel.

**Type:** bug

**Status:** needs-triage

[IR-08](../specs/befunde.md) · P1 · Chat und Anbieter · Fehler · 1–2 PT · Sicherheit hoch · Vor Merge ja

## Was passiert

Eine angebotene Terminalübergabe scheitert selbst bei erlaubtem Ziel.

## Was passieren sollte

Quellbindung und terminalgerechte Zielprüfung trennen. Beide bei Bestätigung wiederholen.

## Schritte zum Nachstellen

Ein erlaubtes Terminalziel mit ausgewählter Antwort vorbereiten. Probe E liefert false trotz positiver Richtlinie. Der Web-Ersatz zeigt die Vorschau.

src/main/app/compose.ts:293–294, app/native-lifecycle.ts:52–58, app/provider-registry.ts:30–37, sessions/native-sessions.ts:409–410 und sessions/native-handoff.ts:70–84,147–148. Die Zielprüfung verlangt immer native.

## Abnahmekriterien

- [ ] Ein Regressionstest reproduziert den Fehler vor der Korrektur. Danach bestehen Test und Nachstellfolge.
- [ ] Mit echtem Register und lokalen Adaptern funktionieren erlaubte Terminalziele und native Ziele. Vor Bestätigung null Starts, danach genau einer.
- [ ] Widerruf an Quelle oder Ziel, falscher Ordner und unklarer Start führen zu keiner automatischen Wiederholung.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
