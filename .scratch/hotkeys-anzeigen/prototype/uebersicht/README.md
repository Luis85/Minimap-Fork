# Übersicht der Tastenkürzel ausprobieren

[Clickdummy öffnen](clickdummy.html). Die Datei läuft direkt in einem Desktop-Browser und nutzt Farben, Schriften, Felder, Tastenkappen (`.key-hint`) und den Rahmen der Suche (`SearchDialog.vue`) aus der App. Grundlage sind die Entscheidungen in [`../../spec.md`](../../spec.md) („Ziel“, „Öffnen“) und das Ticket [01](../../issues/01-initial-concept.md).

Die Kürzel stammen aus dem Befehls-Register (`src/shared/commands.ts`, `app-menu-commands.ts`, `pane-menu-commands.ts`) und der Tabelle in `docs/user-flows.md` (Stand 14. Dezember 2026). Das Register kennt mehr als die Tabelle: Neues Terminal (Ctrl+Shift+T) und Zoom fehlen dort. Erfunden sind der Hintergrund (Kacheln, Baum, Terminal) und die Texte der Zeilen. Nichts wird gespeichert.

Zum Durchklicken:

1. Ins Raster klicken und `?` drücken: Die Übersicht öffnet, der Fokus steht im Filter.
2. Ins Feld „Sessions filtern“ oder ins Terminal klicken und `?` tippen: Es kommt als Zeichen an. Cmd+/ (unter Windows und Linux Ctrl+/) öffnet die Übersicht auch von dort.
3. „Hilfe“ in der Titelzeile steht für das Menü Hilfe → Tastenkürzel.
4. Im Filter tippen: nach Aktion („speichern“), Bereich („board“) oder Taste („shift+r“, „cmd+k“). Esc leert zuerst den Filter, dann schließt es; ↑/↓ rollen die Liste.

Die Leiste **Prototyp** oben rechts schaltet System (macOS, Windows mit Terminal-Abschnitt, Linux), Sprache, eine Spalte (gewählt) oder zwei und „Ort als zweite Angabe“ (gewählt, an) (etwa „Esc · Leseansicht, Vorschau“), und zeigt, was passiert ist.

Direkt in einen Zustand springen: `#open`, `#open&host=win32`, `#open&cols=two&where=0` (verworfene Variante), `#q=shift`, `#q=zzz` (keine Treffer), `#open&lang=en&host=linux&where`, `&panel` öffnet die Leiste.
