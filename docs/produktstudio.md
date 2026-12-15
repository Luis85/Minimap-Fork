# Digitales Produktstudio

**Zielbild aus der Discovery · 15. Dezember 2026**

[Clickdummy und Rundgang durch die zweite Runde](../.scratch/design-studio/prototype/produktstudio/README.md)

Dieser Entwurf beschreibt die gewünschte Zusammenarbeit. Der [Forschungsstand](produktstudio-research.md) zeigt, welche Teile es bereits gibt, welche Annahmen offen sind und was wir zuerst prüfen wollen.

„Produktstudio“ bezeichnet hier die gesamte Produktidee. Das [Studio](../.scratch/design-studio/spec.md) bleibt der Ort, an dem Teams Prototypen öffnen, kommentieren und prüfen. Das Whiteboard liefert den gewählten Entwurf und die Gründe dafür.

Wer ein Feature verantwortet, soll eine Idee erklären, beim Sprechen skizzieren und die fertige Interaktion selbst ausprobieren können. Die Person trifft die gestalterischen Entscheidungen. Ihr KI-Team arbeitet sie aus und übernimmt die technische Umsetzung. Für die kreative Leitung soll an keiner Stelle ein Blick in den Code nötig sein.

## User Flow 01 · Von der Idee zur zweiten spielbaren Version

**Erste Priorität für die Umsetzung** · [Studio-Ticket 28](../.scratch/design-studio/issues/28-idee-bis-zur-zweiten-version.md)

Idee eingeben → Clickdummy ausprobieren → Feedback geben → geändertes Verhalten ausprobieren.

Die Person beschreibt eine Feature-Idee und startet den ersten spielbaren Entwurf. Die Recherche kann parallel beginnen. Für den Einstieg muss sie weder ein Team zusammenstellen noch ein Board vorbereiten. Einen Actor, eine Arbeitsfläche oder eine formale Spezifikation richtet sie bei Bedarf später ein.

Beim Ausprobieren bleibt das Feedback neben der Interaktion sichtbar. Die Person benennt die störende Stelle, prüft die vorgeschlagene Änderung und probiert sie direkt aus. Jede Runde hält den Ausgangsstand, die Rückmeldung und die Änderung zusammen. Ein früherer Stand bleibt als Ausgangspunkt für eine Alternative erreichbar.

Die Recherche soll vor allem die nächste ausprobierbare Frage liefern. In der Discovery messen wir zusätzlich die Zeit von der Idee bis zur ersten eigenen Handlung und vom Feedback bis zum geänderten Verhalten. Der aktuelle Clickdummy simuliert diesen Weg mit drei vorbereiteten Mustern.

## Ein konkreter Weg durch das Studio

Beim Bearbeiten einer Datei wechselt jemand in eine andere Session. Was soll mit den ungespeicherten Änderungen passieren? Der [heutige Ablauf](user-flows.md#18a-datei-bearbeiten) beschreibt unter anderem Speichern, Verwerfen und Abbrechen. Im Workshop spielt das Team eine Änderung durch.

1. **Sammeln.** Im Feature „Dateien“ öffnet ein Klick ein leeres Whiteboard. Der bevorzugte Actor ist dabei. Die Person gruppiert Feedback und markiert die Aussage „Ich möchte später genau hier weitermachen“ als Beispiel für eine offene Frage. Im Versuch ist das eine erfundene Notiz.
2. **Erklären.** Sie zeichnet zwei Wege und sagt „Den zweiten bitte als Alternative behalten“. Zwei Pfeile liegen dicht beieinander. Der Actor hebt den vermuteten Pfad hervor und fragt nach, bevor er ihn verzweigt. Markieren und Tippen führen zum gleichen Ergebnis.
3. **Variieren.** Variante A behält die Rückfrage bei. B merkt sich einen lokalen Entwurf. Der Actor ergänzt für B den Fall, dass sich die Datei inzwischen extern geändert hat. Die Originalnotizen bleiben erhalten.
4. **Ausprobieren.** Die Person klickt durch beide Varianten. Sie entscheidet sich für A, weil der Umgang mit externen Änderungen bei B offen ist. Sie fixiert A, Version 2, einschließlich dieser Begründung. B bleibt als Alternative verfügbar.
5. **Umsetzen.** Nach Freigabe leitet das Team daraus Anforderungen und Tickets ab. Ein Ticket nennt den konkreten Stand und den Schritt „Abbrechen“. Ein späterer Entwurf A3 ändert den Auftrag für A2 nicht.
6. **Abnehmen.** In der Testversion führt „Abbrechen“ zurück ins Raster. A2 verlangt, dass Text und aktive Ansicht erhalten bleiben. Die Person markiert die Abweichung direkt am Schritt. Nach der Korrektur prüft sie ihn erneut. Ein Testergebnis und ihre Abnahme bleiben getrennt sichtbar.

Die zentrale Probe gelingt, wenn ein anderes Teammitglied später zeigen kann, **welcher Stand galt, warum er gewählt wurde und was noch abweicht**.

## Was zusammengehört

| Begriff | Bedeutung im Entwurf |
|---|---|
| Whiteboard | Dauerhafte, frei erweiterbare Fläche am Feature. Aus einem Cluster kann ein fokussiertes Board mit Rückverweis entstehen. |
| Sitzung | Gemeinsame Arbeitszeit mit Teilnehmern, Aufgabe und optionalem Ergebnis. Beim nächsten Öffnen bleibt das Board erhalten. |
| Artefakt | Eigenständig benennbares Ergebnis. Eine Notiz kann zusätzliche Eigenschaften erhalten. Eine daraus abgeleitete Anforderung behält einen Verweis auf die Notiz. |
| User Flow | Nutzerziel mit Schritten, Entscheidungen und Systemreaktionen. Ein Fehlerpfad gehört zum Ablauf. |
| Variante | Eine alternative Lösung für dasselbe Ziel. Sie kann von einer bestimmten Version abzweigen. |
| Version | Festgehaltener Stand einer Variante. Freigabe, Nachweis und Abnahme beziehen sich auf einen bestimmten Stand. |
| Actor | Persistentes KI-Teammitglied mit eigener Identität. Eine laufende Agentensession ist eine mögliche Ausführungsform. |

Ein Flow kann vom Hauptboard und einem Workshop aus erreichbar sein. Eine aktuelle Ansicht folgt dem Arbeitsstand. Eine fixierte Referenz zeigt weiterhin die vereinbarte Version. Beim Ausgliedern eines Bereichs muss erkennbar sein, welche Objekte weiterhin gemeinsam bearbeitet werden.

## Die passende Detailtiefe wählen

Aus der Ferne zeigt das Board Themen und Zusammenhänge. Beim Hineinzoomen erscheinen Notizen, Schritte und Quellen. Für denselben Schritt kann die Person zwischen Ablauf, Wireframe, visuellem Entwurf, Clickdummy, Umsetzung und Abnahme wechseln. Ein ausgearbeiteter Bildschirm darf neben einem offenen Gedanken stehen.

Die Person kann einen Button zeigen, seine Gewichtung verändern oder Varianten anfordern. Wo es sich anbietet, verwenden die Actors echte Projektkomponenten mit Testdaten. Ein Prototyp erhält keinen stillen Zugriff auf produktive Daten. Ob seine Komponenten übernommen werden können, prüft das Team vor der Umsetzung. Wenn eine Änderung eine Darstellung überholt, soll die Stelle sichtbar als „Prüfung offen“ markiert werden.

## Wie das Team arbeitet

| Entscheidung | Voreinstellung und Spielraum im Zielbild |
|---|---|
| Einstieg | Sofort beginnen. Alternativ eine Vorlage einsetzen, einen Workshop vorbereiten oder mit dem Actor planen. Vorlagen lassen sich auch mitten in einer Sitzung auf eine Auswahl anwenden. |
| Identität | Globale Bibliothek mit persönlichen Actors. Rolle, Stimme, Charakter, Cursor, Avatar und optionale animierte Figur sind pro Actor einstellbar. Projektwissen und Rechte bleiben je Umgebung getrennt. |
| Initiative | Je nach Situation zuhören, mitschreiben, mitgestalten, hinterfragen oder moderieren. Der aktuelle Modus und die Tätigkeit stehen als Text am Actor. |
| Verständigung | Zeigen, Sprache, Kommentare und direkte Änderungen teilen einen zeitlichen Kontext. Sprache ist optional. Dauerhafte Audioaufzeichnung erfordert eine eigene Entscheidung. |
| Lernen | Erfahrungen und Arbeitspräferenzen können sich entwickeln. Dauerhafte Profiländerungen schlägt der Actor zur Prüfung vor. Sie lassen sich zurücknehmen. |
| Expertise | Ein Actor darf im gewährten Rahmen andere Experten konsultieren. Person, Kontext, Auftrag und erlaubte Änderungen bleiben sichtbar. Ein Experte erhält keine zusätzlichen Rechte durch die Einladung. |
| Abwesenheit | Standardmäßig läuft nur ein ausdrücklich erteilter Auftrag weiter. Umfang, Ende, Budget und Stopp müssen klar sein. Weitergehende Autonomie ist eine eigene Einstellung. |
| Teilen | Actor- und Whiteboard-Templates lassen sich erstellen, importieren und teilen. Erinnerungen, Projektinhalte, Schlüssel und erteilte Rechte gehören nicht in die Vorlage. Import führt keine Aktionen aus. |

## Welche Technik verdient einen Versuch?

Eine einfache ereignisgesteuerte Steuerung ist der Vergleichspunkt. Bei einem Vorschlag speichert sie Auswahl und Ausgangsstand. Vor der Übernahme prüft sie erneut Rechte und Stand. Hat sich ein betroffener Schritt verändert, bleibt der Vorschlag zur Prüfung liegen.

Ein Behavior Tree könnte festlegen, wann Zuhören, Nachfragen oder Handeln Vorrang hat. GOAP könnte bei veränderten Voraussetzungen einen mehrstufigen Auftrag neu planen. Eine Gewichtung konkurrierender Ziele wäre eine weitere Option. Diese Modelle sind offene Architekturfragen. Ein Vergleich sollte zeigen, welcher zusätzliche Mechanismus unnötige Aktionen, Unterbrechungen oder Modellaufrufe tatsächlich vermeidet.

Für eine wiederholbare Prüfung braucht die Steuerung dieselben Ereignisse, Regeln und aufgezeichneten Ergebnisse. Ein erneuter Modellaufruf kann einen anderen Vorschlag liefern. Die Entscheidung über erlaubte Änderungen muss außerhalb des Modells überprüfbar bleiben.

## Nächste Entscheidung

Der [Forschungsbericht](produktstudio-research.md) stellt der Gesamtvision einfachere Wege gegenüber. Für den ersten User Flow prüfen wir, wie schnell die zweite Version erlebbar wird. Der Ausbau zum gemeinsamen Whiteboard und zum persistenten Team bleibt eine eigene Entscheidung.
