# 33: Eine PR-Akte lässt sich nur einmal ändern, wenn ihr Branch nirgends ausgecheckt ist

**What to build:** Liegt eine PR-Akte in mehreren Arbeitsordnern und ist ihr Branch in keinem davon ausgecheckt, gelingt nur die erste Änderung in Minimap. Jede weitere meldet „Der Stand hat sich geändert. Bitte neu laden.“, auch nach dem Neuladen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Liegt eine PR-Akte in mehreren Arbeitsordnern und ist ihr Branch in keinem davon ausgecheckt, gelingt nur die erste Änderung in Minimap. Jede weitere meldet „Der Stand hat sich geändert. Bitte neu laden.“, auch nach dem Neuladen. Der Kopf der Liste zählt die heile Akte außerdem als „nicht lesbar“.

Eine zweite Kopie entsteht ohne Zutun des Nutzers: Minimap legt selbst den Arbeitsordner `workspaces/root` an, und der enthält jede eingecheckte Akte.

Daten gehen nicht verloren. Die erste Änderung steht in der Akte im geöffneten Ordner.

Ursache: `addSource` in `src/main/pull-requests/files.ts` vergleicht die Kopien aller Arbeitsordner. Ist der Branch der Akte nirgends ausgecheckt, führt keine davon, und zwei verschiedene Fassungen gelten als Konflikt. Nach der ersten Änderung sind sie immer verschieden. `scan` zählt Konflikte danach zu den nicht lesbaren Akten.

## Was passieren sollte

Ist der Branch einer Akte nirgends ausgecheckt, lässt sie sich beliebig oft ändern. Gibt es wirklich zwei Fassungen, zwischen denen Minimap nicht entscheiden kann, nennt es den Ordner der zweiten, statt zum Neuladen zu raten.

## Schritte zum Nachstellen

1. Ein frisches Repository mit einer heilen, eingecheckten Akte unter `.minimap/pull-requests/` öffnen, deren Branch nirgends ausgecheckt ist, und dafür sorgen, dass es einen weiteren Arbeitsordner gibt, etwa `workspaces/root` von Minimap.
2. Die Stufe des Pull Requests ändern: Das gelingt.
3. Die Stufe noch einmal ändern: „Der Stand hat sich geändert. Bitte neu laden.“ Neu laden hilft nicht.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über `scan` und zweimaliges Speichern mit zwei Arbeitsordnern · manual
- [ ] Ist der Branch der Akte nirgends ausgecheckt, gilt die Kopie im geöffneten Ordner, beim Lesen und beim Speichern. Ist er ausgecheckt, gilt wie heute die Kopie dort.
  - Prüfung: review · Tests: Branch nirgends, im geöffneten Ordner, in einem anderen Ordner ausgecheckt; je mit gleicher und verschiedener Fassung · manual
- [ ] Kann Minimap zwischen zwei Fassungen nicht entscheiden, speichert es nicht, beide Dateien bleiben bytegleich, und der Nutzer sieht einen eigenen Grund mit dem Ordner der zweiten Kopie, in Deutsch und Englisch.
  - Prüfung: review · Interaktion in der Oberfläche und Test · manual
- [ ] Konflikte und nicht lesbare Akten werden getrennt gezählt und benannt; eine heile Akte heißt nie „nicht lesbar“.
  - Prüfung: standard · Test der Anzeige · manual
- [ ] Nach der Reparatur einer beschädigten Akte geht das Speichern ohne Neustart, auch mehrmals (Kriterium 4 von [29](29-app-speichert-fehlerhafte-akte.md)).
  - Prüfung: standard · Interaktion in der Oberfläche · manual

## Comments

26.12.2026 · Aus der Vorprüfung des zweiten Meilensteins des Umbaus (PR #369), dort Befund REL-146 (P1). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Nachgestellt hat ihn die Prüfung in der laufenden App auf dem ersten Stand des Umbaus (`4576046ce`); auf `main` (`b7c74b58d`) ist hier nur der Code gelesen, die Stelle ist dieselbe. Dass jeder weitere Arbeitsordner genügt, nicht nur `workspaces/root`, folgt aus dem Code und ist nicht nachgestellt. Behebung im Umbau vorgesehen; die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Folgerung aus dem zweiten Kriterium, vom Art-Director bestätigt: Führt der Ordner mit dem ausgecheckten Branch keine Kopie der Akte, gilt dasselbe wie für einen nirgends ausgecheckten Branch, also die Kopie im geöffneten Ordner. Hat auch der geöffnete Ordner keine und sind die übrigen verschieden, bleibt die Akte gesperrt und nennt den Ordner der zweiten Kopie. Test: `tests/unit/main/pull-requests/copies.test.ts`.
