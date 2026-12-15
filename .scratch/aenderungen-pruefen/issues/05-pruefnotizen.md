# 05: Prüfnotizen zu Tickets und Zeilen

**What to build:** Prüfnotizen entstehen am Ticket oder an einer Zeile im Diff. Die Prüfseite gruppiert sie nach Bezug und macht sie für den Chat und die Rückgabe zugänglich.

**Type:** task

**Blocked by:** 03, 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine Zeilennotiz entsteht über einen Knopf am Zeilenrand oder eine Auswahl von Zeilen und eine Tastenkombination; sie trägt Datei, Zeilen, Seite (alt oder neu), Text und den Inhalt der Zeilen, an denen sie hängt.
- [ ] Entwürfe bleiben lokal je Ordner und Ticket. Gespeicherte Notizen haben eine stabile Identität für den gemeinsamen Chat (`verified-delivery/08`). Valibot prüft gespeicherte Daten.
- [ ] Ändert sich der Inhalt der Zeilen, steht die Notiz als „veraltet“ da (Wort), bleibt aber lesbar und sendbar.
- [ ] Die Liste der Notizen eines Tickets steht auf der Prüfseite und im Dialog „Zurückgeben …“ (`verified-delivery/05`); übergebene Notizen bleiben nach der Rückgabe mit ihrem Bearbeitungsstand sichtbar (Q45).
- [ ] Erst „Zurückgeben …“ schreibt Notiztexte ins Ticket (Q19). Der Eintrag im Inbox-Chat aktiviert keinen Agenten (Q31).
- [ ] Unit-Tests für Ablage, Veralten (reine Funktion) und Komponente.
- [ ] Ein Entwurf bleibt je Datei, Zeile und Seite beim Wechsel von Datei oder Reiter erhalten. Er ist in „Prüfnotizen“ erreichbar und im Rückgabedialog als „Entwurf“ vorausgewählt (Q24).
- [ ] Haben eine entfernte und eine hinzugefügte Zeile dieselbe Nummer, bleiben beide über „alt“ bzw. „neu“ im zugänglichen Namen, in der Liste, im Rückgabedialog und im Ticketkommentar unterscheidbar.
- [ ] „Ticketnotiz hinzufügen“ funktioniert ohne Datei und Worktree. Ticketnotizen lassen sich bearbeiten, löschen und einzeln bei der Rückgabe auswählen (Q29).
- [ ] Ticketnotizen stehen vor den nach Datei gruppierten Zeilennotizen. Pfade und Texte brechen um, Absätze bleiben erhalten. Die letzte Notiz ist auch in kleinen Fenstern ganz erreichbar.
- [ ] Prüfnotizen unterscheiden „Offen“, „Übergeben“, „In Bearbeitung“, „Bereit zur Prüfung“ und „Erledigt“. Eine Korrekturmeldung des Agenten führt zu „Bereit zur Prüfung“. Nur der Mensch bestätigt die Erledigung einzeln oder gesammelt (Q45).
- [ ] Ein veralteter Zeilenbezug ändert den Bearbeitungsstand der Notiz nicht. Der ursprüngliche Bezug bleibt für die Wiederprüfung erhalten (Q43, Q45).
- [ ] Auch Kriterien, Testergebnisse, UI-Elemente, Bereiche im visuellen Vergleich und Runbook-Schritte lassen sich mit einer Prüfnotiz und dem zugehörigen Stand verbinden (Q57). Die Rückgabe nennt den Bezug. Ein veralteter Bezug führt nicht still zur neuen Fassung.

## Comments
