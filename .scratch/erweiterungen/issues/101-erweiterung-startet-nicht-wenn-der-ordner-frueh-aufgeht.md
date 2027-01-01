---
stage: refine
---

# 101: Eine Erweiterung startet auch, wenn der Ordner während des Hochfahrens aufgeht

**What to build:** Geht der erste Ordner auf, während der Erweiterungsprozess hochfährt, startet eine Erweiterung mit dem Auslöser `environment.opened` trotzdem. Bisher blieb sie in einer kurzen Lücke ohne Hinweis aus.

**Type:** bug

**Status:** needs-triage

## Was passiert

Der Prozess fragt den Kern nach den Teilen. Der Kern entscheidet dabei, ob ein Teil gleich starten soll (`start`); ohne offenen Ordner nicht. Erst nach der Antwort abonnierte der Prozess `environment.opened`. Ging der Ordner dazwischen auf, hatte das Ereignis keinen Empfänger, und nichts holte es nach. Die Erweiterung startete erst, wenn erneut ein Ordner aufging, beim Aufruf ihres Vertrags oder nach einem Neustart des Prozesses.

Aufgefallen am App-Test `erweiterung-messen` unter Windows (Lauf 52669695036 im Fork, einmal rot, einzeln grün). Dass genau diese Lücke den Lauf rot machte, ist wahrscheinlich, aber nicht bewiesen: Unter Linux waren 15 Wiederholungen grün.

## Abnahmekriterien

- [ ] Geht der Ordner zwischen der Entscheidung des Kerns und dem Abo der Auslöser auf, startet die Erweiterung genau einmal.
  - Prüfung: critical · `tests/unit/extension-host/run.test.ts` · auto
- [ ] Der App-Test `erweiterung-messen` ist unter Windows im vollen Lauf grün.
  - Prüfung: standard · volle CI · auto

## Comments

- 2026-12-30: Behoben im Release-Zweig: Der Prozess abonniert `environment.opened`, bevor er nach den Teilen fragt; das Ereignis wartet, bis die Auslöser hören. Offen bleibt dieselbe kurze Lücke für andere Auslöser wie `ticket.moved`. Dort geht höchstens ein einzelnes Ereignis verloren, das nächste startet die Erweiterung.
