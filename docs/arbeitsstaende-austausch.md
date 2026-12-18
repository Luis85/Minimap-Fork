# Austauschfassung eines Arbeitsstands (Markdown)

Stand: 18. Dezember 2026 · M15, Ticket 67 · Entscheidungen D05, D15, D17, D26, D27, D29 · [ADR 0030](adr/0030-markdown-abgleich.md)

Eine Austauschfassung ist eine Markdown-Datei, die der Nutzer aus einem privaten Arbeitsstand ausdrücklich in eine Arbeitskopie schreibt. Sie bleibt außerhalb von Minimap lesbar und bearbeitbar. Diese Seite legt Formatversion, Ablagepfad und Kennungen fest. Den Code dazu enthalten `src/shared/work-contexts/exchange-format.ts` (Schreiben und Lesen der Datei) und `src/main/work-contexts/exchange.ts` (Vorschau und Schreiben).

## Pfad

`.minimap/contexts/<Kennung des Stands>.md` relativ zur gewählten Arbeitskopie. Die Kennung ist die zufällige ID des Stands. Titel, Branch oder Ticket gehen nicht in den Namen ein. So bleibt der Pfad beim Umbenennen gleich. Minimap schreibt nur in eine Arbeitskopie, die dem Stand zugeordnet ist (Ticket 75), und nie über einen Verweis. Minimap staged, committet und pusht nicht.

## Formatversion 1

```markdown
<!-- minimap:exchange format=1 context=6f0c…-…-… revision=7 -->
# Titel des Stands

<!-- minimap:section=9a1b2c3d4e5f6071 -->
## Anforderungen

<!-- minimap:entry=0d6e…-…-… -->
- Erste Zeile des Eintrags
  weitere Zeile desselben Eintrags

<!-- minimap:derived=51c2…-…-… -->
## Lokaler Überblick

> Text einer freigegebenen Ableitung
```

- **Kopfzeile:** `format` ist die Formatversion (heute `1`). `context` ist die ID des Stands. `revision` ist die lokale Revision, aus der die Datei entstand. Eine Datei mit einer unbekannten Formatversion liest Minimap nicht als Austauschfassung.
- **Marken:** Jede Marke steht als HTML-Kommentar allein am Zeilenanfang. Was bis zur nächsten Marke folgt, gehört zu ihr. Marken in eingerückten Zeilen oder mitten im Text sind Inhalt.
- **Abschnitte:** `minimap:section=` mit 16 Hexziffern, danach die Überschrift `## …`. Einträge stehen als Listenpunkt `- `. Folgezeilen sind mit zwei Leerzeichen eingerückt. Zeilenenden schreibt Minimap als `\n`, liest aber auch `\r\n`.
- **Ableitungen (Ticket 64):** Nur ausdrücklich gewählte und für den Export zulässige Ableitungen stehen unter `minimap:derived=`. Ihr Text ist als Zitat `> ` eingerückt. Beim Abgleich (Ticket 68) liest Minimap sie nicht zurück.

## Kennungen

- Die Kennungen sind bedeutungsfrei und stabil. Ein Eintrag behält seine zufällige ID aus dem Bestand. Ein Abschnitt erhält eine Prüfsumme aus Stand-ID und Abschnittsschlüssel, keinen Namen und keine Art. Eine Ableitung behält ihre zufällige ID.
- Pfade, Konten, Sessions, Agenten, Freigaben und Rechte erscheinen weder in Kennungen noch im Text.
- Überschriften und Titel dürfen außerhalb von Minimap umbenannt werden. Die Zuordnung hängt allein an der Kennung. Fehlende, doppelte oder unbekannte Kennungen verlangen einen manuellen Abgleich (Ticket 68).
- In Vorschau und Vergleich sind die Kennungen eingeklappt.

## Was in die Datei gelangt

Für jeden Abschnitt prüft die zentrale Zugriffsprüfung den Zweck `export` mit den heutigen Rechten. Private Abschnitte und Abschnitte ohne Exportfreigabe gelangen nie in Vorschau oder Datei. Ausblenden ist Darstellung und filtert nicht. Von den zulässigen Abschnitten nimmt Minimap nur die gewählten. Entwürfe, Konflikte, Vorschläge, Herkunft, Rechte und Freigaben gehören nicht zur Austauschfassung. Eine Ableitung nimmt Minimap nur auf, wenn der Nutzer sie wählt und ihre Prüfung für den Export sie freigibt.

## Schreiben

1. Die Vorschau bindet Arbeitskopie (ID und Ordneridentität), aufgelöstes Ziel, Dateiversion oder erwartetes Fehlen, lokale Revision und die Prüfsumme des Texts. Sie erzeugt keine Datei und keinen Ordner.
2. Bei der Bestätigung rechnet der Hauptprozess die Vorschau neu. Bei geänderter Arbeitskopie, getauschtem Verweis, geänderter Datei, geändertem Inhalt oder entzogenem Recht bricht der Schreibversuch ab. Der Nutzer prüft dann erneut.
3. Eine vorhandene Datei, die Minimap nicht als letzte bestätigte Fassung kennt, bleibt geschützt, bis sie abgeglichen ist (Ticket 68).
4. Vor dem Schreiben vermerkt der Bestand den Versuch. Danach liest Minimap die Datei erneut. Erst bei gleichem Text gilt die Fassung als neue gemeinsame Basis. Bei ungewissem Ausgang gleicht Minimap die Datei vor jeder Wiederholung ab. Unverändert hebt den Vermerk auf. Der beabsichtigte Text wird zur Basis. Jeder andere Stand bleibt geschützt.

## Gemeinsame Basis für den Abgleich (Ticket 68)

Je Stand und Arbeitskopie hält der Bestand die letzte bestätigte Fassung fest: lokale Revision, gewählte Abschnitte und Ableitungen, Prüfsumme des geschriebenen Texts und Dateiversion. Den Inhalt der Basis erhält Minimap aus der Revision, gefiltert nach den heutigen Rechten. Den Text speichert der Bestand nicht. Auch eine ältere Vergleichsseite zeigt deshalb nach einem Entzug keinen Inhalt mehr.

## Grenzen

Die Prüfung von Dateiversion und Ziel und das Ersetzen der Datei sind getrennte Schritte des Dateisystems. Schreibt ein anderer Prozess genau dazwischen, kann Minimap das nicht in jedem Fall erkennen. Die Prüfung danach erkennt eine Datei, die nicht den geschriebenen Text enthält. Eine Datei im Repository können auch andere Personen und Prozesse lesen.
