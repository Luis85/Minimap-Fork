# 103: Alte Sicherung wird nach Zusammenführen im Tab dahinter angeboten

**What to build:** Endet das Zusammenführen von Fassungen erst nach dem Tabwechsel, kann die lokale Sicherung der früheren Eingabe als Wiederherstellung angeboten werden, obwohl die zusammengeführte Fassung bereits in der Datei steht.

**Type:** bug

**Status:** needs-triage

## Was passiert

Endet das Zusammenführen von Fassungen erst nach dem Tabwechsel, kann die lokale Sicherung der früheren Eingabe als Wiederherstellung angeboten werden, obwohl die zusammengeführte Fassung bereits in der Datei steht.

Der gehaltene Stand enthält beim Tabwechsel noch die eigene Fassung. Erst nach der erfolgreichen Schreibantwort übernimmt das Editormodell die zusammengeführte Fassung, sofern die Eingabe unverändert ist. Der geschriebene Text kann damit vom beim Wechsel gehaltenen Text abweichen. Die ältere Sicherung kann stehen bleiben und beim nächsten Öffnen als Angebot erscheinen. Die Ablaufbeschreibung folgt aus der statischen Prüfung.

Solange der Konfliktdialog offen ist, blockiert `ModalDialog` den normalen Tabklick und die Tastenkürzel zum Tabwechsel. Ob der Nutzer im Fenster einen anderen Wechselweg auslösen kann, bei dem der Editor vor der Schreibantwort abgebaut wird, ist offen.

## Was passieren sollte

Nach einem erfolgreich abgeschlossenen Zusammenführen kann Minimap die Sicherung der darin aufgegangenen Eingabe eindeutig zuordnen und aufräumen. Beim erneuten Öffnen zeigt die Datei die zusammengeführte Fassung ohne das alte Angebot. Neuere Eingaben und fremde Sicherungen bleiben erhalten.

## Schritte zum Nachstellen

1. Für den vorgeschlagenen Test „Automatisch speichern“ ausschalten und eine Markdown-Datei in einem losen Tab bearbeiten. Warten, bis ihre eigene Fassung lokal gesichert ist.
2. Die Datei von außen ändern, damit der Editor einen Konflikt meldet. Die Fassungen so zusammenführen, dass das Ergebnis Text aus beiden Fassungen enthält und sich vom eigenen Entwurf unterscheidet. Das Schreiben starten und im Test die erfolgreiche Schreibantwort zurückhalten.
3. Vor der Antwort im Test programmatisch zu einem anderen Tab wechseln. Prüfen, dass der Editor des losen Tabs tatsächlich abgebaut wird und der Tab die Markdown-Datei weiter hält. Erst danach die Schreibantwort freigeben.
4. Die zusammengeführte Fassung in der Datei und den Stand der lokalen Sicherung prüfen. Anschließend den Tab der Datei wieder nach vorn holen und nachsehen, ob die frühere eigene Fassung zur Wiederherstellung angeboten wird.

## Abnahmekriterien

- [ ] Vor jeder Fehlerbehebung ist geklärt und im Ticket belegt, ob ein im Fenster erreichbarer Wechselweg den Editor bei offener Schreibantwort tatsächlich abbaut. Falls sich ein Weg bestätigen lässt, sind Bedienfolge und Ergebnis dokumentiert. Andernfalls sind die geprüften Wege und ihre Grenzen dokumentiert, und die weitere Behandlung bleibt der Triage vorbehalten.
  - Prüfung: review · Bei verzögerter Schreibantwort die erreichbaren Wechselwege im Fenster und den tatsächlichen Abbau des Editors prüfen · manual
- [ ] Ein Test stellt den vermuteten Fehler mit verzögerter Schreibantwort vor der Korrektur nach und besteht danach. Nach erfolgreichem Zusammenführen im Tab dahinter steht die ganze zusammengeführte Fassung in der Datei. Beim Wiederöffnen erscheint kein Angebot für die dadurch erledigte eigene Sicherung.
  - Prüfung: review · Dateiinhalt und Wiederherstellungsangebot nach Abschluss im Tab dahinter prüfen · manual
- [ ] Scheitert das Zusammenführen, bleibt die eigene Eingabe wiederherstellbar. Eine verspätete Bestätigung löscht oder überschreibt weder eine neuere Eingabe noch eine fremde Sicherung, auch bei gleichem Wortlaut mit anderer Revision.
  - Prüfung: review · Fehlgeschlagenes Schreiben, neuere Eingabe und fremde Revision jeweils separat prüfen · manual

## Comments

28.12.2026 · Befund der Leitung bei der unabhängigen Prüfung von [dateien/99](99-zurueckgenommene-aenderung-kommt-wieder.md). Fundstelle ist [`use-edit-model.ts:323`](../../../src/renderer/src/composables/use-edit-model.ts#L323). Der Ablauf bestand laut statischer Prüfung schon vor der Änderung für dateien/99. Das Nachstellen steht aus.
