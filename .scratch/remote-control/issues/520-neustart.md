# 520: Mit einem Agenten eine unabhängige Session beginnen

**What to build:** Das Plus neben Sessions öffnet einen getrennten Entwurf mit dem gewählten Agenten. Die erste Nachricht erzeugt die Session.

**Type:** task

**Blocked by:** 519

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A3, A5, A7

## Umsetzung

SessionStart.vue, start-store.ts und use-drafts.ts sowie die Titelvergabe aus 127 prüfen. Den bestehenden Startweg aus 268 verwenden.

## Abnahmekriterien

- [ ] Vor dem Senden existiert kein Registereintrag. Hin- und Herwechseln erhält getrennte Texte, Anhänge und Verweise für Hauptchat und neues Thema.
  - Prüfung: critical · Komponententest mit zwei Entwürfen und Projektwechsel · studio
- [ ] Die erste Nachricht geht genau einmal an den gewählten Agenten. Doppeltippen und Wiederverbinden erzeugen keine zweite Session. Bei Startfehler bleibt der Entwurf lokal über einen Neustart erhalten. Bei unklarem Ausgang nach Absturz sendet die App erst nach einer Nutzerentscheidung erneut.
  - Prüfung: critical · Starttest mit verzögerter Bestätigung · studio
- [ ] Das neue Gespräch zeigt einen automatisch erzeugten Titel, steht oben in der aktiven Liste und enthält keine früheren Nachrichten. Der Hauptchat bleibt unverändert.
  - Prüfung: critical · Ende-zu-Ende-Test aus Stand 09 mit Geteilte Liste · studio

## Comments
