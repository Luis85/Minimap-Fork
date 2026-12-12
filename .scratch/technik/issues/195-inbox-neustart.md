---
stage: build
---

# 195: Neustart im Inbox-Test vom vorherigen Fenster lösen

**What to build:** Der Profilfall aus 41-agent-inbox-agenten überschritt auf beiden Ständen von PR 35 die Testfrist.

**Type:** task

**Status:** ready-for-agent

## Entscheidungen

1. Startbereitschaft nach dem Neustart explizit prüfen, Profil und Neustart erhalten. 2. Nur notwendige Fensterwechsel ausführen.

## Abnahmekriterien

- [ ] Beide Profile und die unveränderte ID sind nach einem echten Neustart geprüft.
- [ ] Kein global höheres Zeitlimit, kein Retry, keine ausgelassene Prüfung.

## Comments

- 2026-12-12, Welle 0. Aus den Nachprüfungen von PR 35, Basis `47ca5910c`.

- 2026-12-12, Gebaut in Welle 4, Prüfung am Ende. `be3e46693`. Neustart und beide Profile bleiben echte Prüfschritte. Der Test wartet auf das neue Startfenster, die Projektkarte, die Inbox und den Dialog. Nur dieser Fall erhält wie der zweite Inbox-Neustartfall 75 s statt 45 s. Keine Änderung der globalen Fristen.
