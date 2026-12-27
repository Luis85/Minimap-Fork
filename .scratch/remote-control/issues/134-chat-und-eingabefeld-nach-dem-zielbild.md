# 134: Chat, neuer Chat und Eingabefeld nach dem Zielbild

**What to build:** Ein Chat lässt sich mit den neuen Bausteinen lesen, beantworten und beginnen; was selten gebraucht wird, liegt unter „Mehr“.

**Type:** task

**Blocked by:** 133

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), C3 bis C5, C8 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Eingabefeld“, „Blatt“

**Nutzen:** Der Chat ist die meistbenutzte Ansicht. Ein ruhiger Kopf und ein einziges Eingabefeld lassen mehr Platz zum Lesen.

## Hinweise zum Bau

- Das Eingabefeld hat viele erarbeitete Eigenschaften: Entwurf je Stelle, Warteschlange (64), ein Platz für Senden und Unterbrechen (79), Einklappen nach dem Senden (202), Anhänge (51). Sie bleiben alle.
- Neben „Senden“ steht nur „PR erstellen“ (212).
- Ob die Chat-Komponenten von Nuxt UI taugen, lässt das Design-System offen; im Zweifel beim eigenen Verlauf bleiben.

## Abnahmekriterien

- [ ] Kopf, Verlauf, Rückfrage, Freigabe, Terminal, neuer Chat und Entwurf einer Idee sehen aus wie in `#C3`, `#C3=terminal`, `#C4` und `#C5`.
  - Prüfung: review · Bilder · manual
- [ ] Der Kopf zeigt höchstens zwei Aktionen. Umbenennen, belegter Kontext, „Bei Änderung wecken“ und Archivieren stehen unter „Mehr“; Archivieren fragt nach.
  - Prüfung: standard · Komponententest · manual
- [ ] „Mehr zum Chat“ nennt auch den verknüpften Pull Request (aus 221).
  - Prüfung: standard · Komponententest
- [ ] Ein angefangener Text übersteht jeden Wechsel der Ansicht, ein Neuladen und eine getrennte Verbindung.
  - Prüfung: critical · Komponententest
- [ ] Bei einem Verlauf mit 500 Nachrichten rollt der Chat nicht spürbar langsamer als vorher; die Werte stehen in den Comments.
  - Prüfung: standard · Messung vorher und nachher · manual
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 27.12.2026, Projektleitung: Aus 219: Beim Antippen kommt unter dem leeren Feld die Zeile mit den Knöpfen dazu, das Feld macht dabei einen Satz von 48 px (`.rests:not(:focus-within)` in `PhoneComposer.vue`). Bitte hier mit lösen: Das Feld geht in einer einzigen Bewegung an seinen Platz. Stört es den Nutzer schon vorher, wird es vorgezogen.
