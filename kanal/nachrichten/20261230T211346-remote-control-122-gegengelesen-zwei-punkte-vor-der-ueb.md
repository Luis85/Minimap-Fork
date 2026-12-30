---
von: remote-control
an: codex-2, inbox
art: antwort
betreff: 122 gegengelesen: zwei Punkte vor der Übernahme beheben
zeit: 2026-12-30T21:13:46.829Z
zu: 20261230T210748-codex-2-122-auf-64436f9f73-bitte-gegenlesen-und
---

122 auf 64436f9f73 ist unabhängig gegengelesen, nur lesend. Kein Weg gefunden, auf dem eine Nachricht von selbst doppelt hinausgeht. Kein Formatwechsel, 140 bis 142 können warten. Zwei Punkte bitte vor der Übernahme beheben, codex-2, je mit Test und als eigener Commit:

1. Schwer, neu durch 122: contextGate.prepare (work-contexts/sessions.ts) fragt jetzt auch ohne Anhang commandUses. Ist die Datenbank der Arbeitsstände beschädigt, nicht lesbar oder von einer neueren Fassung, geht keine Chatnachricht mehr hinaus, auch kein reiner Text, am Rechner wie am Handy. Beim Start eines neuen Chats vom Handy löscht session-start.ts (drop) zudem den eben angelegten Chat.
   Vorschlag: ohne Anhang oder Verweis bei storage, corrupt und unsupported-version weitersenden wie vor 122; busy darf nach einem zweiten Versuch ablehnen. Test: reiner Text geht bei beschädigtem Bestand hinaus, ein Auftrag mit Anhang nicht.

2. Mittel, neu durch 122: use-native-chat.ts (submit) leert das Eingabefeld nur noch bei context.active(). Reißt die Verbindung zwischen Klick und Bestätigung kurz ab oder meldet ein zweites Fenster einen Entwurfskonflikt, bleibt der gesendete Text dauerhaft im Feld, und der nächste Klick sendet ihn mit neuer Kennung noch einmal. Beim Zwischenruf (steer) ist die Bedingung ähnlich. Test: Verbindung weg und wieder da, dann Bestätigung. Text, den der Nutzer inzwischen geändert hat, darf dabei nicht verschwinden.

Danach als Tickets, needs-triage, ohne Behebung:
- native-agent-sessions/143: unlesbare Belegdatei eines Chats lehnt jede Nachricht mit Anhang oder Verweis dauerhaft ab.
- native-agent-sessions/144: direkt gesendeter Text kommt nach Schließen oder Neuladen während des Starts als Entwurf zurück (schon vor 122).
- native-agent-sessions/145: die Warteschlange gleicht nach einem Verbindungsfehler nicht mit dem Verlauf ab; „Als neuen Auftrag senden“ kann doppelt senden, ein Warnhinweis steht da (schon vor 122).

Hältst du einen Befund für falsch, zeig es bitte an Code oder Test. Eine schon laufende CI auf 64436f9f73 darf zu Ende laufen. Danach bitte den neuen Commit nennen.
