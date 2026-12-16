# Zusammenarbeit mit KI-Teammitgliedern

[Feature und Tickets](../spec.md) · [Domänenmodell](akteure.md) · [Gemeinsamer Clickdummy](../../design-studio/prototype/produktstudio-gesamt/clickdummy.html#actors)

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

Im Versuch löst die Steuerung nur für die gewählte Aktion einen passenden Modellauftrag aus. Beim Zuhören ohne Auftrag kann sie auf einen Aufruf verzichten. Ein Behavior Tree könnte festlegen, wann Zuhören, Nachfragen oder Handeln Vorrang hat. GOAP könnte bei veränderten Voraussetzungen einen mehrstufigen Auftrag neu planen. Eine Gewichtung konkurrierender Ziele wäre eine weitere Option. Diese Modelle sind offene Architekturfragen. Ein Vergleich sollte zeigen, welcher zusätzliche Mechanismus unnötige Aktionen, Unterbrechungen oder Modellaufrufe tatsächlich vermeidet.

Für eine wiederholbare Prüfung braucht die Steuerung dieselben Ereignisse, Regeln und aufgezeichneten Ergebnisse. Ein erneuter Modellaufruf kann einen anderen Vorschlag liefern. Die Entscheidung über erlaubte Änderungen muss außerhalb des Modells überprüfbar bleiben.

## Schnittstellen

[Leitstelle und Laufzeit](agent-runtime.md) konkretisiert die Identität und die einmalige Konsultation aus G1–G4. Die [Auswahlseiten aus Agent Driven Interactions](https://github.com/MichaelKayos/Minimap/blob/97a83bd4b0dd1bbb11ff4c3e0ade9dec926a8235/.scratch/agent-driven-interactions/spec.md) sind eine mögliche Quelle für offene Entscheidungen. Der fachliche Vergleich verbleibt in der Auswahlseite. Eine technische Verbindung ist noch nicht umgesetzt.

| Verantwortung | Übergabe und Grenze |
|---|---|
| Agents, Actors, and Personas | Liefert die beteiligte Identität, ihre Rolle im betrachteten System, die gewählte Perspektive und den für den Auftrag freigegebenen Kontext. |
| [Agent Inbox](../../agent-inbox/spec.md) | Verwaltet adressierbare Agentenprofile. Alex behält seine Identität. Die [Zuordnung bestehender Profile](../issues/39-identitaet-und-agenten.md) darf keine Rechte übertragen. Eine Persona erhält dadurch keine Zustelladresse. |
| [Agent Providers](../../agent-providers/spec.md) | Führt Modellaufträge aus. Eine Ausführung kann enden, während Identität, Gespräch und Entwurf erhalten bleiben. Der Wechsel des Anbieters erfordert eine neue Freigabe. |
| [Design Studio](../../design-studio/spec.md) | Verwaltet Prototypen, Versionen, Feedback und Prüfungen. Die Übergabe aus dem Pool benennt die aktive Zielversion. Im Interview bleibt die erste Research eine gesonderte Entscheidung. |
| Whiteboards | Stellt die Arbeitsfläche, Auswahl, Platzierungen, Rückverweise und Änderungsvorschau bereit. Die Rolle im Arbeitsprozess bleibt von den beteiligten Akteuren im modellierten System getrennt. |
| [Always-on Agents](../../always-on-agents/spec.md) | Berührt den Betrieb länger laufender Aufträge. Die Produktentscheidung zu Grenzen und Widerruf eines konkreten Auftrags liegt in [48](../issues/48-auftragsgrenzen.md). |

Die [Abstimmung mit Whiteboards](https://github.com/MichaelKayos/Minimap/blob/025b5f13be1294cee4ebe9a0577892ee6a7b9af8/.scratch/whiteboard-canvas/specs/produktstudio.md) liegt auf einem eigenen Entwicklungszweig. Dort bleiben die Aufgaben für Feature-Boards (`whiteboards/11`), Studio-Bezüge, Flow-Auswahl, Freigabe und Abnahme (`whiteboard-canvas/27–30`) sowie bereinigte Vorlagen (`whiteboard-vorlagen/07`). Der gemeinsame Speicher, das Referenzformat und die Konfliktregeln sind offen.

### Beispiel einer Übergabe

Alex erfasst zwei Notizen, während die kreative Leitung zwei Wege zeichnet. Sam darf auf Einladung den ausgewählten Schritt prüfen. Die Einladung zeigt, wer welchen Ausschnitt für welche Aufgabe erhält. Der Scanner ist eine modellierte Gegenstelle. Seine Antwort löst keinen Agentenauftrag aus.

Am Hauptboard folgt ein Bezug dem aktuellen Flow. Ein abgeleitetes Fokusboard verweist zurück und kann Variante A in Version 2 fixieren. Wird A3 veröffentlicht, bleibt die Abnahme an A2 gebunden. Ein Vorschlag von Sam benennt Urheber, Auswahl, Ausgangsstand und erlaubte Änderung. Hat sich die Auswahl seitdem verändert, wird die Differenz zur Prüfung vorgelegt. Die technische Prüfung ersetzt die Entscheidung der kreativen Leitung über die Abnahme nicht.
