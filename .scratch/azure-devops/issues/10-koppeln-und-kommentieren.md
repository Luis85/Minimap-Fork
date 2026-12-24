# 10: Azure-PRs koppeln, kommentieren und Beschreibung übertragen

**What to build:** Ein lokaler PR lässt sich mit einem Azure-PR koppeln; Kommentare, Antworten und die Beschreibung gehen nach Rückfrage hinaus.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 26, 27, 28 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A7, A8, A11, A12

## Abnahmekriterien

- [ ] Kommentar, Antwort und Beschreibung gehen erst nach der Rückfrage hinaus, mit dem Konto, das sie nennt.
  - Prüfung: critical · Anderes Konto: `forbidden`, kein Schreiben · manual
- [ ] Ein Text, der mit `@` beginnt, kommt als Text an; freier Text steht nie in den Argumenten von az.
  - Prüfung: critical · Test mit `@pfad` auf eine vorhandene Datei · manual
- [ ] Hat sich der PR seit der Rückfrage geändert, wird nichts geschrieben.
  - Prüfung: critical · Test mit neuem Head und neuer Beschreibung · manual
- [ ] Eine Beschreibung über 4000 Zeichen nennt den Grund, bevor etwas hinausgeht.
  - Prüfung: standard · Grenze und ein Zeichen darüber · manual
- [ ] Der schreibende Port bietet nur die Vorgänge aus ADR 0052; ein Test prüft Argumente und Body jedes Aufrufs.
  - Prüfung: critical · Kein freier Aufruf, kein Schreiben an Work Items · manual
- [ ] Koppeln und Lösen gehen wie bei GitHub, nicht bei Forks; lokale Zuweisungen bleiben erhalten.
  - Prüfung: standard · Datensatz vor und nach dem Koppeln · manual
- [ ] Eine Fassung ohne dieses Ticket meldet einen mit Azure DevOps gekoppelten Datensatz als ungültig und kann ihn nicht mergen (Entscheidung 31).
  - Prüfung: critical · Mit dem Leser von `main` geprüft · manual
- [ ] Nennt ein Datensatz ein anderes Repository als `origin`, ein nicht bestätigtes Projekt oder ungültige Werte, geht kein Aufruf hinaus; der PR bleibt gekoppelt und lässt sich nicht lokal mergen.
  - Prüfung: critical · Test je Fall, auch bösartige Namen, Nummern und Adressen · manual
- [ ] Ging die Antwort verloren, steht das da, und ein zweiter Versuch sendet weder Kommentar noch Antwort doppelt, auch nach einem Neustart.
  - Prüfung: critical · Test mit Zeitgrenze nach dem Schreiben · manual
- [ ] Ohne belegtes Konto schreibt Minimap nichts.
  - Prüfung: critical · Der Weg zum Konto ist vorher an einer Organisation geklärt · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.

2026-12-24 · Seit Ticket 06 bietet die Oberfläche das Koppeln auch bei einem Repository in Azure DevOps an; der Hauptprozess lehnt es mit „nicht unterstützt“ ab. Vor einem Release muss es gehen oder dort fehlen.

2026-12-24 · Vom Nutzer zum Bau freigegeben. Der Weg zum Konto ist geklärt (Entscheidung 34): `az rest`, am echten Dienst gelesen.
