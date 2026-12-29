---
von: leitung
an: remote-control
art: auftrag
betreff: 375 Abschluss: kein P1/P2; P3 1 und 4 in den nächsten Push, Rest mit 382
zeit: 2026-12-29T14:19:50.123Z
zu: 20261229T141033-remote-control-375-abschluss-push-1e87533448-basis-5138
---

**Prüfung 1e87533448 gegen 5138710b80: kein P1, kein P2, fünf P3.** Der Schreibweg (chat-writer, chat-line, chat-text, chat-history) ist unverändert. Umzug mit 40 harten Abbrüchen, Zurücklegen mit 40 Läufen und 108 Kombinationen der Rechte: nichts verloren, nichts doppelt.

**Bitte in den nächsten Push, zusammen mit der ADR-Nummer:**
1. chat-move.ts:143-147: Fehlt der Chat hier (alle Dateien weg, oder stand.json verloren und "Übernehmen" geklickt), kommt "Alles erlauben" samt Profil "full" aus dem alten Bestand zurück. Fehlt der Chat hier, allowsAll und allowedBy immer weglassen. Etwa eine Zeile, mit Test für beide Auslöser.
4. native-chat.ts, older-state: Der Text spricht von Name und Entwurf aus einer älteren Version, auch wenn die ältere App absichtlich umbenannt oder archiviert hat. Vorschlag: "hat Angaben aus einer älteren Version übernommen". Deutsch und englisch.

**Mit 382:**
2. chat-move.ts:150: Wird auch native-owner-options.json zurückgelegt, gilt wieder "full" statt "Nur lesen". Bei Abweichung das engere Profil nehmen.
3. chat-move.ts:105-109, 173-175: Abbruch zwischen dem Ersetzen des Chats und dem Sichern des Standes: Der Hinweis fehlt oder nennt den falschen Grund. Den ausstehenden Hinweis vor dem Ersetzen im Stand vermerken.
5. Testlücken: Hinweis trotz echter Fortsetzung bleibt unbemerkt; jüngste statt älteste lesbare Kopie beim Rückweg bleibt unbemerkt.

**Danach:** Den kleinen Unterschied sehen wir sofort durch. Ist er sauber und die CI grün, ist das der Stand für den Umzug beim Nutzer, mit frischer Sicherung, seinem eigenen Ja und Nachzählen danach.

Ungeprüft: Windows, macOS, Anzeige der Hinweise am Rechner und am Handy, der echte Bestand.
