# 360: Zeilen im Backlog gleiten an ihren neuen Platz

**What to build:** Ändert sich im Backlog die Reihenfolge, gleiten die Zeilen sichtbar an ihren neuen Platz, statt dass die Liste nur überblendet.

**Type:** task

**Blocked by:** 354

**Status:** needs-triage

Meldung: FB-135 · Verwandt: 354 (ruhig aktualisieren, kleinste Fassung), 317 (Backlog als Baum)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

354 liefert die kleinste Fassung: Der neue Stand blendet über und wartet, solange der Finger aufliegt. Das Gleiten einzelner Zeilen wird bei verschachtelten Zeilen und gehaltener Leseposition größer und ist hierher abgetrennt.

**Nutzen:** Man sieht nicht nur, dass sich etwas geändert hat, sondern auch, wohin eine Zeile gewandert ist.

## Abnahmekriterien

- [ ] Ändert eine Zeile ihren Platz, gleitet sie in höchstens 300 ms dorthin, Unterzeilen mit ihr. Neue blenden ein, entfallene aus.
  - Prüfung: critical · Test im Browser · Nutzer
- [ ] Leseposition, Warten bei aufliegendem Finger und „Ein Tipp trifft die gemeinte Zeile“ aus 354 gelten weiter.
  - Prüfung: critical · Test im Browser
- [ ] Mit 100 Zeilen ruckelt nichts; ändern sich sehr viele auf einmal, bleibt es beim Überblenden.
  - Prüfung: standard · Test im Browser
- [ ] Mit „Bewegung reduzieren“ bleibt es beim Überblenden.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Projektleitung: Angelegt. Erst bauen, wenn der Nutzer das Überblenden aus 354 benutzt hat und das Gleiten noch vermisst.
