# 17: Übergaben je Verbindung steuern

**What to build:** Bei „blockiert“ und „hängt ab von“ zwischen Sessions den Übergabemodus, die Voraussetzung, den Folgeauftrag und die Freigabe einstellen. Die Ausführung an die bestehenden Workflow- und Inbox-Funktionen anbinden.

**Type:** task

**Blocked by:** 16

**Status:** needs-triage

## Abnahmekriterien

- [ ] Pro Verbindung lassen sich manuelle, halbautomatische und automatische Übergabe unterscheiden. Beide Beziehungsrichtungen lösen Quelle und Empfänger richtig auf.
- [ ] Eine neue, kopierte oder umgekehrte Verbindung übernimmt keine lokale Startfreigabe. Vor der Aktivierung sind Empfänger, Bedingung und Auftrag sichtbar.
- [ ] Bei manueller Übergabe bleiben Zustellung und Start getrennt. Halbautomatische Übergaben zeigen Ergebnis, Empfänger und änderbaren Folgeauftrag in der Inbox.
- [ ] Automatische Übergaben beachten Prüfung und optionale Einzelfreigabe. Ablehnen, fehlende Rechte und offene Voraussetzungen verhindern den ungewollten Start.
- [ ] Mehrere Eingänge erfüllen alle erforderlichen Bedingungen vor dem Start. Manuelle Starts bleiben möglich, sobald alle erforderlichen Freigaben vorliegen. Bereits laufende oder pausierte Sessions werden nie doppelt gestartet.
- [ ] Wiederaufnahme und wiederholte Ereignisse führen weder zu doppelten Zustellungen noch zu doppelten Starts. Der Verlauf zeigt offene, abgelehnte, fehlgeschlagene und erfolgte Übergaben mit Statuswort.

## Comments

[Freigabe](../../whiteboards/prototype/bibliothek/clickdummy.html#uebergabe) · [Zwei Vorgänger](../../whiteboards/prototype/bibliothek/clickdummy.html#parallel) · [Bedingungen und Zusammenführung](../../../src/shared/workflows/engine/routing.ts) · [Inbox-Zustellung](../../../src/renderer/src/stores/inbox-delivery.ts)
