# 05: Abnehmen und Zurückgeben

**What to build:** Auf der Prüfseite schließt „Abnehmen“ das Ticket, und „Zurückgeben …“ schreibt einen Grund mit den Prüfnotizen ins Ticket, schiebt es in die Bauspalte und bietet eine neue Session mit der Vorlage „Nacharbeit“ an.

**Type:** task

**Blocked by:** 04, aenderungen-pruefen/05

**Status:** needs-triage

## Abnahmekriterien

- [ ] „Umfang anpassen“ zeigt die vorausgewählten Beanstandungen, Bugs, zugehörigen Belege und Entwürfe. Der bearbeitete Auftrag bleibt bei Auswahländerungen erhalten. Nur die bestätigte Auswahl gelangt in den Kommentar. Die Chatverknüpfung ist optional und der Sessionstart am Knopf erkennbar (Q67).
- [ ] „Abnehmen“ setzt `**Status:** resolved` und `resolved_from` wie das Schließen im Board; bei offenen Kriterien, fehlenden oder veralteten Belegen fragt Minimap einmal nach und nennt die Zahl („2 Kriterien ohne Beleg. Trotzdem abnehmen?“).
- [ ] „Zurückgeben …“ öffnet einen Dialog mit Pflichtfeld „Nacharbeitsauftrag“ und den offenen Prüfnotizen des Tickets (an- und abwählbar); bestätigt schreibt Minimap einen datierten Eintrag unter `## Comments` (Grund, Prüfnotizen als `Datei:Zeile (alt/neu) — Text` oder `Gesamtes Ticket — Text`; erst hier gelangen Prüfnotizen ins Ticket, Q19), setzt `stage` auf die Bauspalte und behält den Status.
- [ ] Der Dialog „Zurückgeben“ bietet „Danach Session starten“ mit der Vorlage „Nacharbeit“ an (Q16, Q22). Mit Haken startet erst nach erfolgreicher Rückgabe eine neue Session, ohne weiteren Dialog. Ohne Haken, bei Abbruch oder Schreibfehler startet keine Session. Minimap schreibt nie in eine laufende Session.
- [ ] Die eingebaute Vorlage „Nacharbeit“ (Einstieg `ticket`, de und en) bittet, den letzten Rückgabe-Kommentar abzuarbeiten, die Belege zu erneuern und das Ticket wieder in die Prüfspalte zu schieben.
- [ ] Ohne Prüfspalte in der Konfiguration erscheinen beide Knöpfe nicht. Minimap schreibt dabei nur ins Ticket, nie in Git.
- [ ] Unit-Tests für das Schreiben ins Ticket (reine Funktion in `src/shared/workflow/`), Route und Dialog; ein E2E-Fall für Zurückgeben mit neuer Session gegen den Fake-`claude`.
- [ ] Der Rückgabedialog zeigt nicht leere Entwürfe als „Entwurf“ und wählt sie vor (Q24). Beim Bearbeiten einer Notiz erscheint nur die neue Fassung. Abgewählte Entwürfe bleiben lokal.
- [ ] Fehlen alle Kriterien, nennt die Bestätigung das ausdrücklich. Sie zählt offene Prüfnotizen und Entwürfe. Die Bestätigung nennt den Commit und die Zahl offener Änderungen, sofern bekannt. Bei Warnungen liegt der erste Fokus auf „Abbrechen“.
- [ ] Nach der Rückgabe zeigt das Ergebnis, ob die Nacharbeit gestartet wurde.
- [ ] Die Rückgabe bietet den gesamten Inbox-Chat als Kontext an (Q32, [08](08-pruefchat.md)). Ausgewählte Notiztexte und der Verweis auf den Verlauf sind gesondert sichtbar. Der Verweis bleibt aus dem Ticket erreichbar.
- [ ] Bei erfolgreicher Rückgabe bleiben der Prüfstand und die übergebenen Notizen für die Wiederprüfung erhalten. Nur ausgewählte Notizen wechseln auf „Übergeben“. Abbrechen oder ein gescheiterter Schreibvorgang erzeugt keine erfolgreiche Rückgabe (Q43, Q45).
- [ ] Vor beiden Entscheidungen sind noch ausstehende Antworten sichtbar. Frage öffnen, abwarten oder bewusst fortfahren ist möglich. Der Entwurf der Rückgabe übersteht den Wechsel (Q51).
- [ ] Bei vollständig nachgewiesener Arbeit ohne ausstehende Prüfungen, Beanstandungen, Rückfragen oder ungeklärte Zusatzänderungen genügt ein Klick. Die Aktion lässt sich zeitlich begrenzt rückgängig machen, auch nach dem Wechsel zum nächsten Ticket. Bei Abweichungen bleibt die Rückfrage (Q52).

## Comments
