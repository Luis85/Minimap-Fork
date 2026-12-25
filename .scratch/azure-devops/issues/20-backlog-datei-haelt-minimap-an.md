# 20: Eine Backlog-Datei hält Minimap beim Lesen an

**What to build:** Eine präparierte Datei unter `.minimap/azure-devops/backlog/` mit tief verschachtelten Schlüsseln im Kopf hält beim Lesen den Hauptprozess an. Schon 2.000 Zeichen kosten 18 Sekunden, in denen kein Fenster reagiert.

**Type:** bug

**Status:** needs-triage

## Was passiert

Eine präparierte Datei unter `.minimap/azure-devops/backlog/` mit tief verschachtelten Schlüsseln im Kopf hält beim Lesen den Hauptprozess an. Schon 2.000 Zeichen kosten 18 Sekunden, in denen kein Fenster reagiert.

Die Datei kommt mit einem Klon oder Pull ins Projekt; gelesen wird sie ohne eigenen Klick, sobald Minimap den Ordner einliest. Die Grenze `MAX_HEAD` von 8.192 Zeichen hilft nicht, denn die Zeit wächst mit der Tiefe viel schneller als mit der Länge.

Ursache: `headOf` in `src/main/azure-devops/backlog-file.ts` liest den Kopf mit `parse` von `yaml`, ohne die Tiefe zu begrenzen.

## Was passieren sollte

Eine fremde Datei darf den Hauptprozess nicht anhalten. Einen Kopf, der tiefer verschachtelt ist, als Minimap ihn je schreibt, lehnt es sofort ab und zählt die Datei wie jede andere nicht zuzuordnende.

## Schritte zum Nachstellen

1. Unter `.minimap/azure-devops/backlog/5.md` eine Datei mit den Feldern `source`, `organization`, `project`, `id: 5` und `schema_version: 1` anlegen, dazu `x:` mit 300-mal `{[`, einem `a` und 300-mal `]: 1}`.
2. Das Projekt mit Azure DevOps verbinden und das Backlog öffnen, oder `readBacklogFile` mit dem Text aufrufen.
3. Der Aufruf dauert rund 18 Sekunden (200 Ebenen: 3,6, 100 Ebenen: 0,2). Die Datei gilt danach als gültig.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test mit der Datei aus den Schritten · manual
- [ ] `readBacklogFile` ist für jeden Text bis zur Größengrenze der Datei in höchstens 0,5 Sekunden fertig: verschachtelte Listen und Schlüssel in Block- und Klammerform, `? `-Schlüssel, offene Klammern, viele Schlüssel, Leer- und Kommentarzeilen.
  - Prüfung: review · Zeittest über alle Formen an der Grenze, mit Abstand zur gemessenen Zeit, damit er unter Last nicht wackelt · manual
- [ ] Jede Datei, die `backlogText` schreibt, liest sich wie bisher; eine abgelehnte Datei bleibt unverändert liegen.
  - Prüfung: standard · Vorhandene Tests samt `backlog-file.property.test.ts` unverändert grün · manual
- [ ] Die übrigen Leser von YAML aus dem Projekt unter `src/main/azure-devops/` sind auf dieselbe Lücke durchgesehen, das Ergebnis steht unter `## Comments`.
  - Prüfung: standard · Liste der Aufrufe mit Urteil · manual

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur, dort Befund AZURE-1 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Behebung läuft im Umbau (PR #369) bereits unter dieser Kennung; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgemessen: 610 Zeichen mit 300 `? `-Schlüsseln 1,4 s, 2.185 Zeichen mit `{[…]: 1}` 17,9 s. Im Umbau begrenzt `readYamlHead` (`src/shared/yaml-head.ts`) die Tiefe schon für andere Dateien; auf `main` gibt es die Funktion noch nicht.
