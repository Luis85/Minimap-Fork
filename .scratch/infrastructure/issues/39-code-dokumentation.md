# 39: Code-Dokumentation aus Doc-Kommentaren

**What to build:** Eine erzeugte, durchsuchbare Code-Dokumentation aus TSDoc-Kommentaren und docs/, dazu eine Suche im Terminal für Agenten.

**Type:** task

**Status:** claimed

## Abnahmekriterien

- [ ] `npm run code-doku` erzeugt aus `src/` und `docs/` eine Website in `dist/code-doku/` und endet mit Exit 1 bei einem Link ins Leere.
- [ ] Die Website zeigt Module, Komponenten, Bereiche, Rezepte und Entscheidungen, hell und dunkel, auch in schmalen Fenstern.
- [ ] Erzeugte Seiten sind nicht im Repository; Quelle ist nur der Kommentar oder das Dokument.
- [ ] `npm run code-doku:suche` findet Symbol, Datei und Ordner ohne Bau.
- [ ] ESLint prüft die TSDoc-Syntax unter `src/` ohne Ausnahmen.
- [ ] Ports, Verträge und Einstiege der Funktionen ohne Kommentar stehen in einer Liste, die nur schrumpfen darf.
- [ ] Rezept, ADR und `AGENTS.md` beschreiben Standard und Befehle.
- [ ] Ein Workflow baut die Seiten und legt sie als Artefakt ab.

## Comments
