---
stage: build
---

# 03: Dialog „Tastenkürzel“

**What to build:** Der modale Dialog, der die Bereiche aus 02 einspaltig mit Filter zeigt, im Rahmen der Suche und so wie im Clickdummy.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein modales `<dialog>` im Rahmen der Suche (`SearchDialog.vue`: Fläche, Rahmen, Schleier, oben abgesetzt), eine Spalte, etwa 600 px breit, im schmalen Fenster mit Rand; nur die Liste scrollt.
- [ ] Kopf mit Titel „Tastenkürzel“ / „Keyboard shortcuts“, Filterfeld mit Fokus beim Öffnen und Schließen-Knopf; Fuß mit den Tasten des Dialogs (↑↓, Esc).
- [ ] Je Bereich eine Überschrift, je Kürzel eine Zeile: Aktion, bei ortsgebundenen Kürzeln der Ort grau als zweite Angabe („Zurück ins Raster · Leseansicht, Vorschau“), rechts die Tasten als Kappen (`.key-hint`), Alternativen mit „oder“.
- [ ] Der Filter wirkt beim Tippen und markiert den Treffer im Text; ohne Treffer steht „Keine Kürzel für „…““.
- [ ] Esc leert zuerst den Filter, dann schließt es; ↑/↓ rollen die Liste; ein Klick neben den Dialog schließt ihn; der Fokus geht beim Schließen dorthin zurück, wo er war.
- [ ] Alle Texte aus dem Katalog `src/shared/i18n/de/` und `en/`; kein Text unter 12 px, keine Statusfarben, keine Erklärsätze (DESIGN.md).
- [ ] Komponententests unter `tests/unit/` (Rendern, Filter, Esc-Folge, leerer Zustand).
- [ ] In der laufenden App (`npm run live`) bei 1280, 1030 und 700 px Breite angesehen, Deutsch und Englisch.
- [ ] `npm run check` und `npm run quality:change` laufen durch.

## Comments

- Vorlage: `prototype/uebersicht/clickdummy.html` (`#open`, `#q=shift`, `#q=zzz`, `#open&lang=en&host=linux`). Entscheidungen: `spec.md`, „Inhalt und Anordnung“.
- Gebaut in Welle 2 (93b079e19, 9297a0eaf, 3562137a1, f975b31f1), Prüfung am Ende. `check:fast` grün; live bei 1280/1030/700 px in Deutsch und Englisch angesehen (Writer, Screenshots unter /tmp/hk03-live/). Store-API für 04: `openKeyOverview()`, `toggleKeyOverview()` in `stores/dialogs.ts`.
