---
schema_version: 3
id: "pr-feature-session-composer-112-ae934ec"
title: "Neuer Chat – erst beim Senden starten (sessions/112)"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T09:08:11.310Z"
blocked_by: []
arbeitsstand: null
branch: "feature/session-composer-112"
base: "feature/session-dienst"
worktree: null
created_at: "2027-01-02T09:08:11.310Z"
updated_at: "2027-01-02T09:08:11.310Z"
github: null
---

# Neuer Chat – erst beim Senden starten (sessions/112)

`pr-feature-session-composer-112-ae934ec` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** „Neuer Chat“ öffnet ein leeres Eingabefeld. Erst mit der ersten gesendeten Nachricht entsteht der Chat.

**Nutzen:** Ich kann zwei Ideen parallel vorbereiten, Dateien auswählen und nach einem Neustart weiterarbeiten. Meine Chatliste bleibt frei von leeren Gesprächen.

**Outcome:** Alle vier Einstiege erzeugen vor dem Senden null Chats. Ein erfolgreicher erster Versand erzeugt genau einen Chat an derselben Stelle.

**Vorhaben:** Minimap rund machen

Entwurfsstand für #30 auf Basis von #54. Dieser PR beschreibt das Verhalten und die Abnahme. Er enthält noch keinen Laufzeitcode.

## Offene Fragen

Die fett gedruckten Antworten sind Empfehlungen. Ein Wort je Frage genügt.

1. **Wo finde ich einen geschlossenen Entwurf wieder?** **Chatliste** oder Seitenleiste? Ich würde ihn in der Chatliste bei seinem Projekt mit der ersten Textzeile und einer Kennzeichnung anzeigen. Er zählt dabei als Entwurf, auch wenn noch kein Chat existiert.
2. **Was passiert beim Schließen eines ausgefüllten Composers?** **Behalten** oder Nachfragen? Ich würde automatisch speichern, leere Entwürfe beim Schließen verwerfen und das bewusste Löschen separat anbieten. Auch eine ausgewählte Datei oder ein Übergabetext zählt als Inhalt.
3. **Was macht ein weiterer Klick auf „Neuer Chat“, wenn der aktuelle Composer noch leer ist?** **Fokussieren** oder Neu? Ich würde im selben Fenster und bei gleichem Ziel das leere Feld fokussieren. Sobald Inhalt da ist, öffnet sich ein eigener Entwurf.
4. **Wie viel vom Übergabetext sehe ich bei „In neuem Chat fortsetzen“?** **Vorschau** oder Volltext? Ich würde die Herkunft mit einer kurzen Vorschau zeigen und den vollständigen Text vor dem Senden zugänglich machen.

## Ablauf

```mermaid
flowchart TD
  A[Neuer Chat] --> B[Lokaler Entwurf]
  B --> C[Schreiben und Kontext wählen]
  C --> D[Senden]
  D --> E{Übergabe}
  E -->|Bestätigt| F[Chat am selben Platz]
  E -->|Abgelehnt| G[Text und Auswahl bleiben]
  G --> C
  E -->|Unklar| H[Nachricht im Chat prüfen]
  H -->|Bewusster Klick| I[Schreibrecht prüfen]
```

## Anforderungen aus sessions/112

- [ ] Schnellstart, rechte Seitenleiste, Startdialog und „In neuem Chat fortsetzen“ nutzen denselben Composer. Vor dem Senden entstehen weder Registereintrag noch Verlauf oder Gespräch beim Anbieter.
- [ ] Jeder offene Composer hat eine eigene lokale Kennung. Zwei Fenster im selben Ordner behalten nach Neuladen und Neustart jeweils Text, Ordner, Anbieter, Modell und Rechte. Eine ältere Fassung überschreibt keine neuere.
- [ ] Arbeitsstand, Übergabetext, Dateien, Skills und ein Bild aus dem Fenster erreichen den gewählten Anbieter mit der ersten Nachricht. Die Zuordnung zum Arbeitsstand erfolgt erst beim Start.
- [ ] Nach dem Senden bleibt der Fokus erhalten. Bei sicherer Ablehnung bleiben Inhalt und Auswahl bearbeitbar. Der Grund erscheint als einzelnes Wort. Texte kommen auf Deutsch und Englisch aus dem Katalog.
- [ ] Bei unklarer Übergabe bleibt die Nachricht sichtbar. Kein automatischer Neuversand. Einen bereits bestätigten Lauf setzt der Nutzer fort, ohne den Auftrag zu wiederholen.
- [ ] Ältere leere Chats bleiben samt Entwurf lesbar. Der Fenstervertrag bietet kein `native.open` ohne Auftrag mehr an.

## Umsetzung und Grenzen

Den Entwurfsspeicher aus 110 und die Übergabe im Session-Dienst aus 111 verwenden. Den vorhandenen Composer und die bestehende Auswahl für Modell und Rechte weiterverwenden. Vor dem Senden trägt die Entwurfskennung die Auswahl. Erst beim Start prüft der Dienst Ziel, Konto und Rechte erneut.

Beim Entfernen von `native.open` auch PR- und Dokumentübergaben prüfen. Beide reservieren heute vorab eine Kennung. Der Dokumenttext bleibt bis zum ausdrücklichen Senden bearbeitbar.

Die vier Fragen betreffen die Oberfläche. Der Unterbau kann unabhängig davon beginnen. Neue Ansichten und Begriffe warten auf die UX-Entscheidung. Mobile Entwürfe und die Platzierung der Agentenwahl gehören gemäß Paket 20 in eigene Tickets.

## Tickets

- `.scratch/sessions/issues/112-der-composer-schreibt-ohne-session.md` · offen · A2 und A25
- Grundlage sind [ADR 0066](https://github.com/Luis85/Minimap-Fork/blob/1853f89db3/docs/adr/0066-zielbild-der-session.md) und [Paket 20, Schritt 3](https://github.com/Luis85/Minimap-Fork/blob/1853f89db3/.scratch/architecture/pakete/20-session-kern-zielbild.md).

## Prüfung für die spätere Umsetzung

- [ ] Pro Einstieg öffnen, schließen und am Testanbieter nachweisen, dass kein Gespräch begonnen hat.
- [ ] Zwei Entwürfe im selben Projekt in getrennten Fenstern anlegen, neu starten und beide unabhängig weiterschreiben.
- [ ] Erste Nachricht mit jedem Kontexttyp prüfen. Den Übergang mit Tastaturfokus aufzeichnen.
- [ ] Ablehnung, Doppelklick und Absturz vor und nach der Übergabe prüfen. Bei unklarem Ausgang darf kein zweiter Auftrag automatisch starten.
- [ ] Profil einer älteren Version öffnen, bestehenden Entwurf lesen und den Fenstervertrag auf verbliebene Leerstarts prüfen.

## Kommentare

- 2027-01-02, UX Designer: Klickbarer Entwurf zu den vier Fragen, mit Abgleich zum Handy: [neuer-chat](../../.scratch/sessions/prototype/neuer-chat/README.md). Offen für den Nutzer: die vier Antworten und ob der Ablehnungsgrund ein Wort oder ein Satz ist (E403).
- 2027-01-02, UX Designer: Der Entwurf zeigt jetzt auch das Kontextmenü am Plus, denselben Composer am Handy und einen gemeinsamen Verlauf. Plan: [Ein Composer, ein Verlauf](../../.scratch/composer/specs/ein-composer.md), Tickets composer/05 bis 10. Gebaut wird das nicht in diesem PR.
