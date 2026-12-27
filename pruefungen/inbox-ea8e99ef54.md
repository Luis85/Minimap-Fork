# Prüfung Inbox-Nacharbeit, `ea8e99ef54`

**Urteil: frei**, kein P0, kein P1. Die fünf Punkte sind am Code behoben und getestet (Gegenprobe: 7 Tests rot mit dem alten Quelltext). Kein neuer Weg für einen Agenten: 29 Zieladressen nachgestellt.

- **P2-1, ein Klick auf einen Verweis verwirft Eingetipptes** (`InboxQuestionActionDialog.vue:66`, `InboxJobDialog.vue:123`, `InboxQuestionFacts.vue:40`): Der Verweis wechselt die Ansicht, `MainPages.vue` baut die Inbox ab, `note` und die Antwort in der Karte sind weg. Den Entwurf je Frage und Auftrag im Store halten, mit Test über den Wechsel der Ansicht.
- **P2-2, lokale Verweise sind mit der Tastatur nicht erreichbar** (`use-wiki-links.ts`, Abbruch bei `profile === 'inbox'`): Fokus und Rolle auch dort setzen, mit Enter testen.
- **P2-3, Verweise mit Umlaut, Leerzeichen, Anker oder Zeile gehen ins Leere** (`use-inbox-references.ts:53`): Mit `documentLink` zerlegen und dekodieren, erst danach mit `relativePath` prüfen, sonst käme `%2e%2e/` durch.
- **P2-4, Verweis auf eine Nachricht springt nicht überall** (`InboxQuestionFacts.vue:14`, `InboxQuestionActionDialog.vue:23`): `jump` durchreichen.
- **P2-5, die Listen verlieren weiter Inhalt** (`InboxJobs.vue:134`, `InboxThreadList.vue:72`, `:94`): auch dort `messageExcerpt`, Laufzeit bei langen Listen messen. Beim Kürzen kein Emoji halbieren.

Nicht geprüft: laufende App (Fokus in Chromium, schmale Breite, Kontrast), E2E, macOS, Windows.
