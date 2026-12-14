---
stage: build
---

# 02: Katalog und Modell der Übersicht

**What to build:** Ein Katalog der ortsgebundenen Kürzel und der Terminal-Tasten neben dem Befehls-Register und eine Funktion, die daraus und aus dem Register die Bereiche und Zeilen der Übersicht baut, samt Filter.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `src/shared/key-catalog.ts` (oder ein gleichwertiger Ort in `src/shared/`) enthält die ortsgebundenen Kürzel aus `docs/user-flows.md` („Tastenkürzel“) und die Terminal-Tasten unter Windows (Abschnitt 22), je mit Bereich, Tasten je System, optionalem Ort und Texten aus `src/shared/i18n/de/` und `en/`.
- [ ] Eine Funktion liefert die Bereiche der Übersicht in der Reihenfolge der Spec (Allgemein, Suche, Gehe zu, Felder, Raster, Explorer und Session-Baum, Board, Ansicht, Terminal): Befehle mit Taste aus dem Register (`commands.ts`, `app-menu-commands.ts`, `pane-menu-commands.ts`), dazu der Katalog.
- [ ] Sie nimmt System und Fensterart (Umgebung, Startseite) entgegen: nur Kürzel des eigenen Systems, im Fenster der Startseite nur die dort geltenden; Befehle mit `visible` false fehlen, Befehle mit `enabled` false bleiben.
- [ ] Tasten sind beschriftet wie Menü und Tooltips (`keyLabel()` in `src/shared/command-keys.ts`).
- [ ] Ein Filter findet nach Aktion, Bereich, Ort und Taste („shift+r“, „cmd+k“), ohne Groß- und Kleinschreibung; leere Bereiche fallen weg.
- [ ] Unit-Tests unter `tests/unit/shared/` decken System, Fensterart, Sichtbarkeit und Filter ab; ein Test prüft, dass jeder Katalog-Eintrag Texte in beiden Sprachen hat.
- [ ] Eine Anleitung in `docs/howto/` sagt, wohin ein neues Kürzel gehört: Befehl ins Register, ortsgebundenes Kürzel in den Katalog.
- [ ] `npm run check` und `npm run quality:change` laufen durch.

## Comments

- Entscheidungen: `spec.md`, „Inhalt und Anordnung“, „Quelle der Kürzel“, „Grenzen“. Daten und Gruppen zum Vergleich im Clickdummy (`prototype/uebersicht/clickdummy.html`, `GROUPS`).
- Gebaut in Welle 1 (b9aa14f39, c3bf417a0, 8fd3181cf), Prüfung am Ende. `check:fast` grün, `quality:change -- --base 607506466` ohne Befund.
