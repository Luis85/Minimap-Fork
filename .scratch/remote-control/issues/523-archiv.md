# 523: Abgeschlossene Gespräche archivieren und wiederfinden

**What to build:** Abgeschlossene Sessions aus den aktiven Listen nehmen und über Archiv und Suche lesbar halten.

**Type:** task

**Blocked by:** 519

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A6, A7

## Umsetzung

Den aktiven Filter visible in src/shared/remote/rows.ts bewahren. Den Lebenszyklus mit sessions/126 und die Herkunft mit 248 abstimmen.

## Abnahmekriterien

- [ ] Der ausdrückliche Nutzerbefehl „Session abschließen“ archiviert einmalig für alle Beteiligten. Weder Leerlauf noch Prozessende oder Netzverlust gelten als Abschluss. Der Hauptchat ist auch über den Dienst vor Archivierung geschützt.
  - Prüfung: critical · Zustandstest für Abschluss, Wiederholung, Abbruch und Hauptchat · studio
- [ ] Archiv und globale Suche finden Titel, Beteiligte sowie ältere Nachrichten. Ergebnisse sind seitenweise, projektgebunden und nach Entzug von Leserechten nicht mehr verfügbar.
  - Prüfung: critical · Suchtest über mehrere Seiten mit Rechtewechsel · studio
- [ ] Wiederöffnen erhält Kennung, Verlauf, Mitgliedschaft und Wissensbezüge. Archivierte Treffer bleiben bei fehlendem Schreibrecht lesbar. Die aktive Liste und der Graph enthalten keine Kopien.
  - Prüfung: critical · Integrationstest über Neustart und Rückkehr · studio

## Comments
