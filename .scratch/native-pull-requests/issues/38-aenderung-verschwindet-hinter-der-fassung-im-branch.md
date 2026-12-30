# 38: Eine geänderte Akte verschwindet hinter der Fassung aus ihrem Branch

**What to build:** Ändert man in Minimap einen Pull Request, dessen Branch nirgends ausgecheckt ist und die Akte schon im Commit trägt, bleibt die Änderung sichtbar.

**Type:** bug

**Status:** needs-triage

## Was passiert

Liegt die Akte in einem Arbeitsordner und zugleich eingecheckt in ihrem eigenen Branch, den niemand ausgecheckt hat, schreibt Minimap eine Änderung in den Arbeitsordner. Danach gewinnt beim Lesen wieder die Fassung aus dem Branch, und die Liste zeigt den alten Stand. Die Änderung steht in der Datei, zu sehen ist sie nicht.

Ursache: Seit ADR 0061 liest das Backlog die Akten auch aus den Branches, und dort führt die Fassung des eigenen Branches. Das Speichern kennt nur Arbeitsordner.

Verwandt: 33 (die Akte lässt sich nur einmal ändern). 27 bis 37 decken diesen Fall nicht ab.

## Was passieren sollte

Was der Nutzer ändert, sieht er danach auch. Kann Minimap die Fassung im Branch nicht ändern, sagt es das vor dem Speichern.

## Abnahmekriterien

- [ ] Ein Test stellt den Fall nach: Akte im Hauptordner und eingecheckt in einem nicht ausgecheckten Branch, Stufe ändern, Liste neu lesen. Vor dem Fix rot, danach grün.
  - Prüfung: standard · Test mit echtem Git · test
- [ ] Für einen ausgecheckten Branch und einen ohne eingecheckte Akte ändert sich nichts.
  - Prüfung: standard · vorhandene Tests bleiben unverändert grün · test

## Comments

- 27.12.2026, angelegt von der Umsetzung von Remote Control beim Merge von #369 in #384. Der Fehler bestand schon vor dem Merge; nachgestellt ist er nur durch Lesen des Codes.
