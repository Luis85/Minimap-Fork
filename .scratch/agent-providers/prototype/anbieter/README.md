# Agent Providers ausprobieren

[Clickdummy öffnen](clickdummy.html) · [Direkt zur Szenenauswahl](clickdummy.html#scene=workspace&panel) · [English](clickdummy.html?lang=en#scene=workspace)

Die HTML-Datei läuft direkt im Desktop-Browser. Das Beispielprojekt Nordlicht, die Konten Personal und Company, Sessions, Modellbezeichnungen, Quoten und Dateien sind erfunden. Es laufen weder CLI noch Chatdienst. Die Anmeldung, ein zweites Fenster, Freigaben, Terminalausgabe, Datenbank, Import und Zustellungen sind simuliert. Nur die eingeklappte Seitenleiste merkt sich der Browser lokal. **Prototyp → Zurücksetzen** entfernt auch diesen Wert.

## Rundgang

1. [Workspace](clickdummy.html#scene=workspace) zeigt Codex im Chat neben Claude Code im Terminal. Den Diff prüfen, die Änderung einmal erlauben oder ablehnen. Über den Sessiontitel die Minimap-ID einsehen. Über **…** ein zweites Fenster simulieren und dort den Besitzer fokussieren. Den Teiler ziehen oder fokussieren und mit Pfeiltasten verschieben. Doppelklick teilt wieder gleichmäßig.
2. [Neue Session](clickdummy.html#scene=new) öffnen. Namen und Nachricht schreiben, Ticket und Worktree wählen, zwischen Claude und Codex wechseln. [Mit abgemeldetem Chat](clickdummy.html#scene=login) die Anmeldung abschließen oder abbrechen und den Entwurf prüfen.
3. [Erststart](clickdummy.html#scene=welcome) überspringen, Board öffnen und **Anbieter → Codex → Installation prüfen** wählen. In [Anbieter](clickdummy.html#scene=settings) Standard und letzte Auswahl ausprobieren. [Ungeprüfte Version](clickdummy.html#scene=version) prüfen oder im [anderen Profil](clickdummy.html#scene=account) auf Personal zurückwechseln.
4. [Offene Freigabe](clickdummy.html#scene=switch) ablehnen oder [laufenden Auftrag](clickdummy.html#scene=running) unterbrechen. Steuerung freigeben, übernehmen und die ID vergleichen. Beim zweiten Versuch **Verbindung verloren** wählen. [Ungeklärter Zugriff](clickdummy.html#scene=lost) und [Beobachtung](clickdummy.html#scene=observe) zeigen unterschiedliche Leserechte. Der positive Wechsel ist ein Zielbild. Der [technische Nachweis](../../research/codex/README.md) reicht noch nicht für die reale Freigabe.
5. [Übergabe](clickdummy.html#scene=hand) mit einer erfundenen sensiblen Passage öffnen. Schlüssel schwärzen, Diff einschließen, Vorschau prüfen, bearbeiten und erneut prüfen. [Vorschau](clickdummy.html#scene=preview) zeigt den Zielinhalt. Übergeben öffnet eine verknüpfte neue Session.
6. [Vergleich](clickdummy.html#scene=compare) aufrufen, Befunde auswählen und den Rücktext vor dem Einreihen in die Inbox ändern. Unter **Prototyp** die simulierten Schreibziele kontrollieren.
7. [Speicher](clickdummy.html#scene=storage) öffnen. Vor und nach dem Leeren des Caches die Größe der nativen Gespräche vergleichen. Sicherungen ansehen und einen lesenden Import simulieren.

## Ansichten und Grenzfälle

Mit den Pfeilen unten oder den Pfeiltasten außerhalb von Eingabefeldern zwischen [A · Workspace](clickdummy.html?variant=A), [B · Raster](clickdummy.html?variant=B) und [C · Liste](clickdummy.html?variant=C) wechseln. Im Raster nach Anbieter, Status und Suchtext filtern. Escape schließt Dialoge. Die Szenenauswahl startet jeweils mit neuen Beispieldaten.

- [Viele Sessions](clickdummy.html#scene=stress) enthält 55 Einträge, lange Titel, zwölf Sessions zu #84 und einen unbekannten Bezug.
- [Leerer Ordner](clickdummy.html#scene=empty) und [alles archiviert](clickdummy.html#scene=archive) prüfen die Randfälle.

## [Impeccable-Review und Nachprüfung](review.md)

Die Felder liegen nach Q135 ohne Abstand direkt nebeneinander. Unter 641 px Breite stehen sie direkt übereinander. Schmale Kopfzeilen bündeln Übergabe und Wechsel im Menü **…**. Bei einer Rückgabe zählt die Beziehung zur Quelle. Bei unabhängigen Sessions lässt sich die Richtung wechseln.

## Erste Sichtung vor der Überarbeitung

Die Frage ist, ob der Unterschied zwischen neuem Anbieter und anderer Bedienung beim Arbeiten verständlich bleibt. Die **Session-ID** bleibt beim Wechsel erhalten. Eine **Übergabe** erzeugt eine weitere Session und macht das Ziel vor dem Start sichtbar.

| Bereich | Beobachtung und Anpassung | Offene Frage für die Sichtung |
| --- | --- | --- |
| Start | Auswahllisten zeigen wieder Pfeile. Der Fokus liegt auf dem Namen und kehrt bei Escape zum Auslöser zurück. | Reichen Modell, Aufwand und Rechte als Kurzzeile? |
| Workspace | Bei 700 px belegte die Ansicht zunächst die ausgeblendete Spalte. Die Felder stehen jetzt untereinander. Die offene Freigabe bleibt über der Aktionszeile sichtbar. | Soll im schmalen Fenster stattdessen nur ein Feld sichtbar sein? |
| Konten und Besitz | Die vorhandene Session bleibt bei falschem Konto lesbar. Ein fehlgeschlagener Wechsel sperrt die Eingabe. | Sind die Unterschiede zwischen Beobachtung und unklarem Besitz deutlich? |
| Übergabe | Änderung des Diffs verlangt eine erneute Vorschau. Sensible Beispielpassage sperrt die Zustellung bis zum Entfernen oder Schwärzen. | Sind Zielkonto und Umfang ausreichend sichtbar? |
| Vergleich und Speicher | Befunde sind einzeln wählbar. Leeren des Caches erhält die 148 MB nativer Daten. | Ist die Abgrenzung von lokalen Originalen verständlich? |

**Geprüft am 12. Dezember 2026.** Vor den Aufnahmen das extrahierte Skript mit Node geprüft. Impeccable konnte Chrome für die Aufnahmen nicht starten. Playwright mit Chromium lieferte die Sichtprüfung bei 1280, 1030 und 700 Pixeln Breite und 900 Pixeln Höhe. Nach Korrektur meldete der Impeccable-Detektor keine Befunde. Die Sichtprüfung umfasste auch Anmeldedialog, Übergabe, Raster mit 55 Sessions und Prototyp-Leiste. Durchgeklickt wurden Entwurfswechsel, Anmeldung, Erststart, Unterbrechung, Erfolg und Verlust beim Wechsel, Beobachter, Profilwechsel, Vorschau mit und ohne Diff, Rückgabe, Cache, Import, Filter, Sprachwechsel, Escape und leere bzw. archivierte Daten. Die Beispieleingaben im Terminal und die Inhalte der Sicherungen sind keine echten Programme oder Dateizugriffe. Die fachliche Abnahme steht aus.
