# 28: Skript für PR-Akten stuft Akten der Fassung 4 zurück oder überschreibt sie

**What to build:** `pr-record.mjs` erkennt die Fassung 4 einer Akte (mit Azure DevOps gekoppelt) nur in einer Schreibweise. Steht sie anders da, schreibt `--migrate` oder `--sync` sie als Fassung 3 neu, und die Kopplung mit Azure DevOps ist weg.

**Type:** bug

**Status:** needs-triage

## Was passiert

`pr-record.mjs` erkennt die Fassung 4 einer Akte (mit Azure DevOps gekoppelt) nur in einer Schreibweise. Steht sie anders da, schreibt `--migrate` oder `--sync` sie als Fassung 3 neu, und die Kopplung mit Azure DevOps ist weg.

Betroffen sind gültige YAML-Schreibweisen derselben Zahl: `"schema_version": 4`, `schema_version : 4`, `0x4`, `+4` und `!!int 4`. `--migrate` benennt die Akte dabei auch noch um, denn es hält sie für Fassung 1 und berechnet eine neue ID. Mit einem BOM am Dateianfang überschreibt `--sync` die Akte. Minimap selbst schreibt keine dieser Formen; sie entstehen von Hand, durch einen Agenten oder einen Formatierer.

Ursache: `newerVersion` in `scripts/lib/pr-record.mjs` sucht die Fassung mit einem Ausdruck im Text statt im gelesenen Kopf, `migrate` behandelt jede unbekannte Fassung als Fassung 1, und `write` in `.claude/skills/claim-pr/pr-record.mjs` ersetzt eine vorhandene Datei, die es nicht lesen konnte.

## Was passieren sollte

Eine Akte, deren Fassung das Skript nicht kennt oder deren Kopf es nicht lesen kann, bleibt Zeichen für Zeichen, wie sie ist, unter ihrem Namen. Das Skript nennt Datei und Grund.

## Schritte zum Nachstellen

1. Eine Akte `.minimap/pull-requests/pr-x-1234567.md` mit `"schema_version": 4` und einem Block `azure_devops` anlegen.
2. `node .claude/skills/claim-pr/pr-record.mjs --migrate --dir <ordner>` ausführen: Die Datei heißt danach `pr-t-….md`, trägt `schema_version: 3`, und `azure_devops` fehlt.
3. Mit einer frischen Kopie `--sync --id pr-x-1234567` und einem PR auf stdin ausführen: Die Datei steht danach auf Fassung 3 ohne `azure_devops`. Dasselbe mit `schema_version: 4` und einem BOM davor.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über das echte Skript · manual
- [ ] Für jede Schreibweise, die der YAML-Leser als dieselbe Fassung liest, entscheidet das Skript gleich. Die Fassung kommt aus dem gelesenen Kopf, nicht aus einer Suche im Text.
  - Prüfung: review · Tabelle der Schreibweisen (Schlüssel und Wert in Anführungszeichen, Leerraum, Hex, Vorzeichen, Tag, Kommentar, CRLF, BOM) mal `--set`, `--sync`, `--migrate`, `--triage` · manual
- [ ] Kein Aufruf ersetzt, benennt um oder löscht eine vorhandene Akte, die er nicht lesen konnte oder deren Fassung er nicht kennt (4, eine spätere, keine Zahl, kaputter Kopf). Die Datei bleibt bytegleich, die Meldung nennt sie.
  - Prüfung: review · Dateien vor und nach jedem Aufruf Byte für Byte verglichen · manual
- [ ] Akten der Fassungen 1, 2 und 3 liest, hebt und schreibt das Skript wie bisher.
  - Prüfung: standard · Vorhandene Tests in `tests/unit/scripts/` unverändert grün · manual

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur, dort Befund AKTE-2 (P0). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Behebung läuft im Umbau (PR #369) bereits unter dieser Kennung; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt: acht Schreibweisen mal `--set`, `--migrate` und `--sync`. `schema_version: 4` und `'4'` bleiben geschützt; die fünf anderen verlieren mit `--migrate` und `--sync` die Kopplung, die Form mit BOM nur mit `--sync`. `--set` änderte keine.
