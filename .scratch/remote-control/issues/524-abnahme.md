# 524: Den mobilen Weg mit zwei Agenten auf echten Daten prüfen

**What to build:** Vor Freigabe die komplette Reise und die Rückkehr zur bestehenden Hierarchie an der integrierten App nachweisen.

**Type:** review

**Blocked by:** 521, 522, 523

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A1, A2, A3, A4, A5, A6, A7

## Umsetzung

Die Prüfmatrix aus abnahme.md auf dem Implementierungscommit ausführen. Echte Nutzerinhalte aus Testbelegen fernhalten.

## Abnahmekriterien

- [ ] Alle Wege der Matrix haben ein Ergebnis mit Commit und Umgebung. Für das iPhone liegen die Schritte mit eingeblendeter Tastatur, VoiceOver und Rücknavigation vor.
  - Prüfung: critical · Geräteprotokoll und E2E-Bericht · manual
- [ ] Alte Gegenstelle, fehlende Rechte und geteilte Session zeigen weder doppelte Nachrichten noch ein falsches Ziel. Die bisherige Baumansicht bleibt nutzbar.
  - Prüfung: critical · Regressionstest mit zwei Versionen · manual
- [ ] Jede Anforderung verweist auf mindestens einen Nachweis. Offene Fehler, Restumfang und Rückweg sind dokumentiert. Kein Ticket wird automatisch geschlossen.
  - Prüfung: critical · Abnahmereview mit Integrationsverantwortlichem · manual

## Comments
