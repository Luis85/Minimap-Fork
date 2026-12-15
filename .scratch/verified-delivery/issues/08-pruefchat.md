# 08: Ein Inbox-Chat für alle Prüfnotizen eines Tickets

**What to build:** Die Prüfseite verknüpft die Prüfnotizen eines Tickets mit einem gemeinsamen asynchronen Chat der Agent Inbox. Der Nutzer öffnet den Austausch rechts und kann den ganzen Verlauf als Kontext bei der Rückgabe verknüpfen (Q30–Q32).

**Type:** task

**Blocked by:** 04, aenderungen-pruefen/05

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die erste gespeicherte Prüfnotiz legt genau einen Chat für Ordner und Ticket an. Weitere Ticket- und Zeilennotizen gehören in denselben Chat, auch nach erneutem Öffnen. Paralleles Speichern und Wiederholen erzeugt keine Duplikate.
- [ ] Notizen und Korrekturen bleiben ihrem Ursprung zugeordnet. Eine Entfernung aus der Prüfung löscht keine veröffentlichten Nachrichten. Entwürfe erscheinen erst nach dem Speichern oder bestätigter Übernahme.
- [ ] Der Chat öffnet rechts über „Chat“ am Ticket und bei der einzelnen Notiz. Die Inbox führt denselben Verlauf. Sprünge zwischen Notiz, Zeile und Chat erhalten die Zuordnung zu alter oder neuer Zeile.
- [ ] Weder Anlegen noch Bearbeiten, Löschen, Öffnen oder Verknüpfen erzeugt eine Zustellung. Erst „Senden“ an einen ausgewählten Empfänger nutzt die reguläre Inbox-Zustellung. Entwurf, Wartezustand und Antworten bleiben erkennbar.
- [ ] Die Rückgabe verknüpft auf Wunsch den ganzen Chat. Sie macht deutlich, dass die Verknüpfung auch frühere Fassungen umfasst. Wer eine Notiz abwählt, kann die Verknüpfung separat bestätigen. Die Vorlage „Nacharbeit“ kann dem gespeicherten Verweis folgen.
- [ ] Bei fehlender Inbox oder einem Schreibfehler bleibt die Notiz erhalten. Ein fehlender Chat-Verweis wird nicht als erfolgreich gespeichert angezeigt.
- [ ] UI-Texte in de und en. Tests prüfen Trennung nach Ticket, Zuordnung über Neustarts, die ausbleibende Aktivierung beim Speichern und den Rückweg zur Notiz. Ein E2E-Fall nutzt die Fake-Inbox.
- [ ] Der Chat zeigt den Bearbeitungsstand je Prüfnotiz getrennt vom Zustellstatus. Antworten nach der Rückgabe bleiben vom damaligen Chatstand unterscheidbar. Sie ändern den bereits übergebenen Auftrag nicht nachträglich (Q43–Q45).
- [ ] Ausstehende Rückfragen zeigen Empfänger und Wartezeit in der Inbox sowie vor Abnahme und Rückgabe. Später eingegangene Antworten bleiben der ursprünglichen Prüfung zugeordnet (Q51).
- [ ] Notizen aus der geführten Prüfung und den Details gehören in denselben Chat je Ticket. Ein Sprung zum Ursprung berücksichtigt den Stand, an dem die Notiz entstanden ist (Q57).

## Comments

- [Clickdummy](../prototype/prueffluss/clickdummy.html#ticket=aenderungen-pruefen/03&notes&chat). Vor dem Bau mit dem [Inbox-Vertrag](../../agent-inbox/specs/inbox-v2-vertrag.md) klären, wie der Chat einen Eintrag ohne Zustellung führt und wie die Nacharbeit den lokalen Chat aus einem anderen Worktree auflöst. Der relative Markdown-Link ist im Entwurf ein Beispiel.
