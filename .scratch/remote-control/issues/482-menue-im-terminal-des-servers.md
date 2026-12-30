# 482: Menü und mitlaufendes Protokoll im Terminal des Servers

**What to build:** Wer den Server im Terminal startet, bedient ihn dort über ein Menü statt über getippte Befehle. Ein Punkt darin zeigt das Protokoll, das mitläuft.

**Type:** task

**Status:** ready-for-agent

Verwandt: 146 (getippte Befehle), 369, 391 (Protokoll im Journal), agenten-zugriff/46 (Rückfrage am Terminal)

Quelle: Auftrag des Nutzers vom 30.12.2026: „ich möchte im server eine vernünftige interaktive cli haben, zusätzlich brauche ich ein rolling log ansicht wenn ich den server im terminal gestartet hab, das ist ein menüpunkt in der interaktiven cli“

## Entscheidungen

- Das Menü nimmt den zweiten Bildschirm des Terminals ein; danach steht wieder da, was vorher da stand. Keine neue Abhängigkeit.
- Das Protokoll kommt aus `main.log`, nicht über die Leitung zum Kern. Dort schreibt der Kern unter Linux synchron: Ein angehaltenes Terminal hielte sonst den Server an. Der Kern nennt mit „bereit“ nur den Ort der Datei.
- Die Rückfrage eines Agenten bleibt zeilenweise und geht vor. Ein Tastendruck im Menü kann so nie eine Stufe erteilen.
- Die getippten Befehle bleiben für Terminals, die nur Zeilen können (`TERM=dumb`).

## Abnahmekriterien

- [x] Das Menü zeigt den Stand (Adresse, Geräte, Warnungen und Fehler) und lässt sich mit Pfeilen, Enter, Ziffern und Esc bedienen.
  - Prüfung: standard · `serve-menu.test.ts`, `terminal-screen.test.ts`, Lauf im Pseudo-Terminal · manual
- [x] „Protokoll live ansehen“ zeigt neue Zeilen von selbst, hält beim Blättern an und kann nur Warnungen und Fehler zeigen; auch nach dem Neubeginn der Datei geht keine Zeile verloren.
  - Prüfung: standard · `serve-log.test.ts`, `log-tail.test.ts` · manual
- [x] Koppeln, Rechte, Entfernen, Ein- und Ausschalten und Zurücknehmen gehen im Menü wie mit den Befehlen; was Handys trennt oder ein Gerät entfernt, fragt nach, mit „Nein“ vorgewählt.
  - Prüfung: standard · `serve-menu.test.ts` · manual
- [x] Eine Rückfrage zum Zugriff schließt das Menü und wird wie bisher beantwortet; danach ist es wieder da.
  - Prüfung: critical · `serve-menu.test.ts`, `serve-questions.test.ts` · manual
- [x] Nach dem Ende, auch einem unerwarteten, ist das Terminal wieder normal benutzbar.
  - Prüfung: critical · `terminal-screen.test.ts`, Lauf im Pseudo-Terminal · manual
- [ ] Der Nutzer hat Menü und Protokoll an seinem Server benutzt.
  - Prüfung: standard · Nutzer · manual
