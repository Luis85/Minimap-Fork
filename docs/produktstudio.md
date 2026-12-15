# Digitales Produktstudio

**Zielbild aus der Discovery · 15. Dezember 2026**

[Gemeinsamer Clickdummy](../.scratch/design-studio/prototype/produktstudio-gesamt/clickdummy.html) · [Rundgang](../.scratch/design-studio/prototype/produktstudio-gesamt/README.md) · [Frühere Ideation-Runde](../.scratch/design-studio/prototype/produktstudio/README.md)

Dieser Entwurf beschreibt die gewünschte Zusammenarbeit. Der [Forschungsstand](produktstudio-research.md) dokumentiert die erste Untersuchung. Der Entwicklungszweig enthält einen Intervieweinstieg und den direkten Weg zum spielbaren Entwurf. Das gemeinsame Whiteboard und das persistente Team bleiben Zielbild.

„Produktstudio“ bezeichnet hier die gesamte Produktidee. Das [Studio](../.scratch/design-studio/spec.md) bleibt der Ort, an dem Teams Prototypen öffnen, kommentieren und prüfen. Das Whiteboard liefert den gewählten Entwurf und die Gründe dafür.

Wer ein Feature verantwortet, soll eine Idee erklären, beim Sprechen skizzieren und die fertige Interaktion selbst ausprobieren können. Die Person trifft die gestalterischen Entscheidungen. Ihr KI-Team arbeitet sie aus und übernimmt die technische Umsetzung. Für die kreative Leitung soll an keiner Stelle ein Blick in den Code nötig sein.

## Im Projekt eine Idee ausarbeiten

1. Wähle **Idee ausarbeiten** in der Titelleiste, im Feature Backlog oder im Studio. Im Menü am Actor-Namen wählst du Alex, Robin oder Sam. Der Stern setzt den Projektstandard.
2. Sende die Idee. Damit beginnt ein lokales Interview im aktuellen Projektordner. Die erste Modellantwort erfordert eine Freigabe. Sie gilt für dieses Interview beim selben Anbieter, auch für weitere gesendete Antworten. Bei Ablehnung bleibt dein Text lokal. Über **Erneut versuchen** kannst du dich später entscheiden.
3. Kombiniere Richtungen oder schreibe frei. Im Feature-Entwurf öffnet die Abschnittsüberschrift einen Dialog. **Speichern** übernimmt den Text, **Abbrechen** behält den bisherigen Stand. Die Unterhaltung bleibt im Wortlaut erhalten.
4. Über **Eigeninitiative im Interview** stellst du je Actor ein, ob du eine Einschätzung anforderst oder Hinweise mit oder ohne ausgearbeitete Alternativen erhältst. Öffne eine Anmerkung und wähle selbst, was du im Chat vertiefen möchtest. Eine angefangene Antwort bleibt erhalten. Du kannst einen Änderungsvorschlag bearbeiten, übernehmen oder verwerfen.
5. Kehre über **Interview fortsetzen** oder die Liste aktiver Interviews zurück. Der Entwurf, der Gesprächsverlauf und die ungesendete Antwort liegen im lokalen Profil. Aus dem Interview entsteht noch kein Eintrag im Feature Backlog. Die Research-Übergabe kannst du im gemeinsamen Clickdummy erproben.

## Neuer Einstieg im gemeinsamen Clickdummy

Das Ribbon aus PR #65 wechselt den App-Bereich. Links im Studio stehen Ideation und aktive Interviews oben, dann Features mit ihren Werkzeugen und darunter die vorhandenen Prototypen. Der Chat gehört zum geöffneten Projekt.

Der Pfeil neben dem Namen öffnet die Actor-Auswahl. Ein Haken zeigt, wer das nächste Interview führt. Der Stern wählt diesen Actor und speichert ihn als Projektstandard. Ein Klick auf eine andere Zeile wechselt den Actor nur für die aktuelle Auswahl. Laufende Interviews behalten ihren Actor.

Die [Ideation](../.scratch/design-studio/prototype/produktstudio-gesamt/clickdummy.html#ideas) beginnt im Chat. Erst die erste Nachricht eröffnet das Interview. Der Actor stellt eine Frage nach der anderen. Gleichzeitig entsteht eine bearbeitbare Feature-Definition. Unter „Interview fortsetzen“ lässt sich die Arbeit wieder aufnehmen.

Erst wenn die Person den Research-Auftrag bestätigt, wird aus dem Entwurf ein Feature. Auf die Research folgt ein Vorschlag für den ersten User Flow. Die Person passt die Schritte an und gibt die Übergabe an `ui-clickdummy` frei. Im [Clickdummy](../.scratch/design-studio/prototype/produktstudio-gesamt/README.md) sind beide Skill-Aufträge kopierbar. Die Rückmeldungen der KI und die Ergebnisse der Skills sind simuliert.

## Bisheriger App-Flow 01 · Von der Idee zur zweiten spielbaren Version

**Erste Priorität für die Umsetzung** · [Studio-Ticket 28](../.scratch/design-studio/issues/28-idee-bis-zur-zweiten-version.md)

Idee eingeben → Clickdummy ausprobieren → Feedback geben → geändertes Verhalten ausprobieren.

Die Person beschreibt eine Feature-Idee und startet den ersten spielbaren Entwurf. Die Recherche kann parallel beginnen. Für den Einstieg muss sie weder ein Team zusammenstellen noch ein Board vorbereiten. Einen Actor, eine Arbeitsfläche oder eine formale Spezifikation richtet sie bei Bedarf später ein.

Beim Ausprobieren bleibt das Feedback neben der Interaktion sichtbar. Die Person benennt die störende Stelle, prüft die vorgeschlagene Änderung und probiert sie direkt aus. Jede Runde hält den Ausgangsstand, die Rückmeldung und die Änderung zusammen. Ein früherer Stand bleibt als Ausgangspunkt für eine Alternative erreichbar.

Die Recherche soll vor allem die nächste ausprobierbare Frage liefern. In der Discovery messen wir zusätzlich die Zeit von der Idee bis zur ersten eigenen Handlung und vom Feedback bis zum geänderten Verhalten. Der HTML-Clickdummy der zweiten Entwurfsrunde simuliert diesen Weg mit drei vorbereiteten Mustern.

### In der App ausprobieren

1. Öffne in der Seitenleiste **Studio → Idee ausprobieren**. Beschreibe die gewünschte Handlung, etwa „Ich möchte zwischen zwei Dateien wechseln. Wenn ich eine geänderte Datei verlasse, frag mich vorher, ob ich die Änderung verwerfen will.“
2. Wähle bei Bedarf **Parallel recherchieren** und dann **Clickdummy erstellen**. Prüfe die einmalige Freigabe. Die App verwendet den für Hintergrundaufgaben eingerichteten KI-Anbieter. Dafür brauchst du eine gültige Anmeldung. Je nach Anbieter können Kosten entstehen.
3. Ändere Text im ersten Entwurf und wechsle die Datei. Die optionale KI-Recherche untersucht nebenher Ziel, Alternativen und Risiken anhand der Idee und, soweit verfügbar, der Projekttexte `README.md` und `PRODUCT.md`. Sie ist eine erste Prüfung von Annahmen. Eine externe Marktstudie oder ein vollständiges Discovery-Dossier wird dabei nicht erstellt.
4. Gib unter **Was soll sich ändern?** beispielsweise „Bitte ohne Rückfrage wechseln und den Entwurf behalten“ ein. Über **Ins Feedback übernehmen** kannst du eine einzelne Erkenntnis ergänzen. Wähle **Nächste Version erstellen**. Wechsle im neuen Entwurf die Datei und prüfe, ob dein Text bei der Rückkehr noch da ist.
5. Öffne eine frühere Version im **Verlauf**, um sie erneut auszuprobieren oder auf dieser Grundlage weiterzuarbeiten. Bei einem Fehler bleibt die Eingabe am Ausgangsstand erhalten. Wenn die Tableiste voll ist, schließe einen Tab und öffne die gespeicherte Version im Verlauf.

Die App speichert je Version eine eigenständige HTML-Datei und die Zuordnung von Idee, Ausgangsversion und Feedback im Projekt unter `.minimap/studio/ideas/<id>/`. Diese Dateien können mit dem Projekt geteilt werden. Unversendete Eingaben und einzelne Rechercheergebnisse bleiben im Fenster. Die Vorschau läuft als isolierter Studio-Gast. Das Studio prüft vorab Form und Skriptsyntax des Entwurfs. Ob das Ergebnis der Idee entspricht, beurteilst du beim Ausprobieren.

## Research-Pool in der App

Im Studio öffnet **Research** die lokale Notizsammlung des Projektordners. Das geht auch aus einem laufenden Ideenentwurf. Die Rückkehr lässt den geöffneten Clickdummy und das ungesendete Feedback stehen.

1. **Notiz anlegen** wählen, Interview oder Beobachtung auswählen und Quelle oder Fallkürzel sowie den Wortlaut erfassen.
2. Speichern und den vollständigen Text mit seiner Kennung prüfen. Zwei wortgleiche Eingaben sind getrennte Notizen.
3. Zur Liste zurückkehren oder später im selben Projekt erneut **Research** öffnen. „Ohne Persona“ zeigt die Notizen, denen noch kein Profil zugeordnet ist.

Die Datei `research-pool.json` liegt im lokalen Minimap-Profil. Der Pool trennt die Daten nach Projektordner. Die App legt beim Erfassen keine Projektdateien an und beauftragt kein Modell. Das Feld „Quelle“ ist kein Auftrag zum Abruf einer Webseite. Bei einem Schreibfehler bleibt der Text zur Korrektur oder zum erneuten Versuch im Formular.

### Mit Personas arbeiten

Lege unter **Research → Personas** ein Profil mit Name, Rolle, Ziel und Arbeitsbedingungen an. Die geteilte Datei liegt unter `.minimap/studio/personas/<id>.json`. Ein Umbenennen ändert die Kennung nicht. Du kannst eine Notiz direkt am Profil anlegen oder im Pool mehreren Personas zuordnen. Das Lösen der letzten Zuordnung erhält die Notiz.

Wenn du ein bestehendes Profil bearbeitest, bleibt die aktive Fassung bis zur Freigabe unverändert. Prüfe vor dem Freigeben auch den Wortlaut der Annahme, den Vertrauensgrad und den Entscheidungsgrund. Diese Inhalte gelangen ins Projekt. Schreibe keine vertraulichen Rohdaten in diese Felder. Vergleiche frühere Fassungen oder greife eine als neuen Entwurf auf. Die Freigabe legt einen weiteren Stand an.

Zu einer Annahme kannst du eine zugeordnete Notiz als **Stützt**, **Widerspricht** oder **Kontext** einordnen. Vergleiche die Bezüge je Fassung. Zuordnung, lokale Einschätzung und Testidee bleiben in deinem Profil. Eine zusätzliche Quelle verändert den freigegebenen Vertrauensgrad nicht automatisch.

### Erkenntnisse in eine Version übernehmen

Öffne eine spielbare Version, wechsle zu **Research** und wähle Notizen für eine eigene Erkenntnis. **Übernahme prüfen** zeigt den Text und die Zielversion. **Ins Feedback übernehmen** ergänzt das vorhandene Feedback. Erst die separate Freigabe der nächsten Version sendet das bearbeitete Feedback an den Anbieter. Der gesamte Text einschließlich Zeilenumbruch darf höchstens 4.000 Zeichen lang sein.

Für ein **Originalzitat** markiere den gewünschten Wortlaut innerhalb einer einzelnen Interviewnotiz. Prüfe den Ausschnitt und das Ziel vor der Übernahme. Du kannst ihn im Feedback wieder entfernen. Bei Freigabe erhält der Anbieter den verbliebenen Inhalt und die App legt ihn mit der Version im Projekt ab. Für Beobachtungen ist diese Aktion nicht verfügbar.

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
| Akteur (Actor) | Beteiligter mit eigener Identität. Menschen, KI-Teammitglieder, externe Systeme und Maschinen können je nach betrachtetem System unterschiedliche Rollen haben. |

Der [Entwurf zu Akteuren und Perspektiven](produktstudio-akteure.md) verbindet die Arbeit im Studio mit dem Modell des entstehenden Produkts. Wo die folgenden Abschnitte von einem konfigurierbaren Actor mit Stimme oder Gedächtnis sprechen, ist ein KI-Teammitglied gemeint.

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
