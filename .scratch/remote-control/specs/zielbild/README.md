# Remote Control am Handy

[Übergabe an den Integration Manager](integration.md)

Minimap hilft Menschen und Agenten, das Wissen über ein Produkt gemeinsam aufzubauen. **Jedes Gespräch ist ein Knoten der Projektkarte.** Von einer Änderung soll man bis zur ersten Idee zurückfinden und für den nächsten Auftrag gezielt übernehmen, was bereits geklärt ist.

Beim ersten Projekt führt die Einrichtung in einen Chat. Minimap fragt „Was wollen wir als Erstes bauen?“. Mit deiner ersten Nachricht beginnt die [Projektkarte](projektkarte.md). Im **Haus** wählst du danach ein Projekt. In **Chats** liest du die offene Frage direkt in der Liste. Im **Backlog** siehst du die Arbeitsstände und gelangst von einem Pull Request wieder in den Chat. In der **Inbox** entscheidest du, was ein Agent tun soll. Die **Einstellungen** trennen Projekt und Gerät.

Das Zielbild und der Clickdummy zu [#386](https://github.com/MichaelKayos/Minimap/pull/386) wurden am 26.12.2026 angenommen. Diese Fassung vom **27.12.2026** ist ein neuer Entwurf für die mobile Bedienung. Die folgenden Entscheidungen sind gesetzt. Die neue Ausarbeitung selbst steht zur Prüfung.

## Vom Rahmen bis zum einzelnen Tipp

| Frage | Einstieg |
| --- | --- |
| Was nehmen wir in den nächsten Auftrag mit? | [Vom ersten Gespräch zum Wissensgraphen](projektkarte.md) |
| Wie bearbeite ich den Clickdummy am PR? | [Studio und Rückmeldungen aus der App](studio-am-pr.md) |
| Wie komme ich hin und zurück? | [Sitemap mit allen 32 Ansichten](sitemap.md) · A3 |
| Welche Dinge hängen zusammen? | [Informationsarchitektur und Zustände](informationsarchitektur.md) · A4 |
| Was passiert Schritt für Schritt? | [Erststart, zwölf User Flows und Studio mit 115 Prüfschritten](user-flows.md) · A1 |
| Wo kann ich das ausprobieren? | [Clickdummy bauen, starten und prüfen](../../prototype/zielbild/README.md) · A2 |
| Wie prüfen Mensch und Agent das Ergebnis? | [Produktprüfung mit 13 Perspektiven und Gegenproben je Weg](produktreview.md) |
| Was hat die Prüfung ergeben? | [Impeccable-Review](review.md) und [Recherche mit Originalquellen](recherche.md) |
| Wie wirken Schrift, Farbe und Abstände? | [Styleguide](styleguide.md) · A5 |
| Welche Bausteine sind wiederverwendbar? | [Design-System und Ausnahmen von Nuxt UI](design-system.md) · A6 |

### Gemeinsam durchgehen

Öffne **Studio**, wenn du direkt am Beispiel-PR #386 weiterarbeiten willst. Dort kannst du eine Seite ändern und das Ergebnis bis zur Rückmeldung aus dem App-Beispiel verfolgen.

Öffne **Start** für die gesamte Geschichte eines Projekts. Spiele „Leseliste“ durch und wähle am Ende in der Prüfhilfe, ob der PR gemergt oder ohne Merge geschlossen wurde. Vergleiche, was der Agent danach wissen darf. Für einen kurzen Durchgang eignet sich **UC3**. Nach der Freigabe einen Schritt bewerten, die nächste Frage beantworten und nachsehen, ob der Zähler stimmt. [So funktioniert die Prüfhilfe](../../prototype/zielbild/README.md#schritt-für-schritt-prüfen). Bei einem Problem zuerst die Beobachtung festhalten, dann den Vorschlag und im nächsten Durchgang das Ergebnis prüfen.

## Entscheidungen

Die Nummern bezeichnen [Tickets in remote-control](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/issues). Für diesen Entwurf gilt weiterhin die vereinbarte Reihenfolge aus 222. Der Abgleich nennt die spätere Abweichung im Code ausdrücklich.

| Datum | Bezug | Entscheidung |
| --- | --- | --- |
| 26.12.2026 | 208, 131, 132 | Das Haus steht links. Genau ein Projekt ist aktiv. „Weiter, wo du warst“ öffnet den letzten Chat, PR oder die letzte Unterhaltung in seinem bzw. ihrem Projekt. |
| 26.12.2026 | 222 | Haus, Chats, Backlog, Inbox, Einstellungen. Ausgeschaltete Bereiche entfallen, die Reihenfolge der übrigen bleibt gleich. |
| 26.12.2026 | 133, 210, 224, 225 | Chats bleiben am Platz. Der freie Zustand heißt „frei“. Langer Druck ergänzt „Ordnen“. In der installierten iPhone-App führt Wischen auch aus der Mitte vor und zurück. |
| 26.12.2026 | 134, 212, [#385](https://github.com/MichaelKayos/Minimap/pull/385) | Neben „Senden“ ist „PR erstellen“ die einzige Zusatzaktion. Abzweigen geht an Antworten. Liste und Karte zeigen einen Baum mit dem ersten Chat als Wurzel. Zusammenführen gehört in die Karte. |
| 26.12.2026 | 135, [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Backlog öffnet mit „Arbeitsstände“. Danach folgen „Planung“ und „Features“ (Feature-Backlog). Ein Arbeitsstand enthält mindestens einen PR, auch lokale. Gezählt wird die Gruppe einmal. |
| 26.12.2026 | 134, 136, [#390](https://github.com/MichaelKayos/Minimap/pull/390) | Feedback beginnt im Chat unter „Mehr“ und in den Einstellungen. Vor der Veröffentlichung prüft man ein eigenes Issue. |
| 27.12.2026 | 231, 232 | Am iPhone gewählt wurden Feld **a** mit feiner Linie und Leiste **n2** mit Zeichen und aktiver Kapsel. Die Wahl ersetzt die frühere Fassung mit Wörtern. Namen für Screenreader bleiben. |
| 27.12.2026 | 235 | **C** ersetzt das Eingabefeld während einer Freigabe. Die Bitte und der genaue Inhalt stehen über den einzeln sichtbaren Antwortzeilen. |
| 27.12.2026 | 237, 242 | Der Worktree steht in der Liste. Die Angaben zum Chat zeigen Ordnername, Branch, Arbeitsstand und Aktivität. Fehlende Angaben heißen „unbekannt“. Beim Kontext steht dann „nicht gemessen“ (273). |
| 27.12.2026 | 243, 246 | Das Plus öffnet „Einfügen“ und „Foto oder Datei“. Später kommt „Aus Minimap“ nur für Claude, Codex und Ollama. Das gilt für den Umfang des Zielbilds. Der Code in #372 enthält die erste Stufe bereits. |
| 27.12.2026 | 132, 137 | Nuxt UI ist der Standard. Blatt, native Felder und Auswahllisten, Eingabefeld, Freigabekarte und Zeilen als Knopf bleiben eigenständig. |
| 27.12.2026 | H1, C1, 131, 133 | Im Haus fallen die Projekte zuerst auf. Die kompakte Chatliste zeigt die aktuelle Frage vollständig. Details bekommen mehr Platz. |
| 27.12.2026 | 150 · H1 | Chats, Backlog und Inbox öffnen die Liste des zuletzt genutzten Projekts, wenn es offen und sichtbar ist. Sonst bleibt man im Haus und wählt eines. Einstellungen sind immer erreichbar. |
| 27.12.2026 | 266, 267 | Unter dem Seitentitel entfällt die Linie. Die Zeichen im Feld stehen mittig. Plus, „PR erstellen“ und „Senden“ messen 20 px, das Stoppquadrat 14 px. |
| 27.12.2026 | [248](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/issues/248-mindmap-behaelt-beendete-und-archivierte-sessions.md) · C2, C3, C6 | „Beendet“ bleibt wählbar. „Archiviert“ bleibt auf der Karte des geöffneten Baums lesbar. Zum Zusammenführen vorher wiederherstellen. Dafür gilt dasselbe Recht wie zum Archivieren. |
| 27.12.2026 | 251 · UC4 | Liegt eine weitere Nachricht bereit, nennt „Unterbrechen“ den nächsten Auftrag und bietet „Zurücknehmen“ an. |
| 27.12.2026 | 260, 261 · C3 und C8 | Der Kontextknopf öffnet die Angaben mit bis zu drei Reitern. „Stand“ kommt zuerst. „⋯“ öffnet „Mehr“ mit den Aktionen. Ein bestehender PR steht dort zuerst und auch unter „Stand“. |
| 27.12.2026 | 254, 255, 257, 263 | Ein Bericht ist am Ende der Antwort und unter „Verlauf“ erreichbar. Die eingehenden Token enthalten gelesene und geschriebene Zwischenspeicheranteile. Senden springt zum Ende. Während man weiter oben liest, bleibt die Lesestelle auch bei einer neuen Antwort erhalten. |
| 27.12.2026 | 259 | Ein Tipp öffnet das Ziel oder zeigt eine Rückmeldung. Nur Auswahl, offene Menüs und Blätter sowie gesperrte Aktionen bleiben hervorgehoben. Der Tastaturfokus bleibt sichtbar. |
| 27.12.2026 | 269 | Ein Ziel pro Gerät. Oberhalb des Felds stehen Name und Stand der Session sowie die letzte Nachricht. Im offenen Chat ruht das Ziel. |
| 27.12.2026 | 270, 277 | Nur mit Änderungen am eigenen Branch und ohne offenen PR steht „PR erstellen“ mit Dateizahl neben „Senden“. „Mehr“ führt zum verknüpften PR. |
| 27.12.2026 | 274 | Der Kopf von Chat, PR und Ticket führt zur Karte, sobald ein zugehöriger Baum mindestens zwei Chats hat. Bei mehreren Bäumen wählt die Person. |
| 27.12.2026 | 271 · Abweichung | In #372 steht Backlog jetzt vor Chats. Im Zielbild und im Clickdummy bleiben Chats wie in 222 an zweiter Stelle. |
| 27.12.2026 | 273 | Im Kopf von C3 zeigt ein Kreis den belegten Kontext. Den Wert liest man unter „Stand“. Ein Screenreader nennt ihn bereits am Knopf. |
| 27.12.2026 | Produktziel · Setup 01 und Studio 01, 03, 14, 24, 28 | Jeder Chat ist ein Knoten der gemeinsamen Projektkarte. Der erste Chat fragt nach der Idee. Die [Verbindung von Einrichtung, Studio, Agenten und PR](projektkarte.md) ist als neuer Weg entworfen. |
| 27.12.2026 | Gemeinsame Prüfung · Start, UC1–12 und Studio | Nach einem erkannten Ergebnis wechselt die Aufgabe automatisch. Das Urteil ist freiwillig. Beobachtung und Verbesserungsvorschlag haben jeweils ein eigenes Feld. Diese Wahl betrifft nur den Clickdummy. |
| 27.12.2026 | Ziel für [#386](https://github.com/MichaelKayos/Minimap/pull/386) und [#394](https://github.com/MichaelKayos/Minimap/pull/394) | Der PR bündelt die Arbeit. Erst den Clickdummy dort anlegen und gemeinsam bearbeiten, dann im Studio die Umsetzung ableiten und in der App prüfen. [B8 und B9](studio-am-pr.md) schlagen den Ablauf vor. |

## Was „heute“ bedeutet

**Nachtrag vom 28.12.2026.** Der [Vergleich mit #372 bei `9a5db25750`](https://github.com/MichaelKayos/Minimap/compare/a915f23496efa0f7bc1b271bafccaa0d177f6f3e...9a5db25750c0d1849d501fbbc415311b667b29bd) zeigt Änderungen an 14 der 17 Ausgangstickets. Neben neuen Prüfnachweisen präzisiert 134 den Chatkopf (mit Mindmap bis zu drei Aktionen, 274). Ticket 137 bestätigt die [begründeten Ausnahmen von Nuxt UI](design-system.md). „Heute“ bezieht sich auf die folgende Codeprüfung. Neue Häkchen allein ändern diese Einstufung nicht.

Gelesen am 27.12.2026 in [#372 bei `a915f23496efa0f7bc1b271bafccaa0d177f6f3e`](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/phone). Grundlage sind die Dateien dieses Commits, einschließlich der Tickets 131–137, 222, 224, 225, 231, 232, 235, 237, 242, 243 und 246. Hinzu kommen die Tickets 150, 248, 251, 254, 255, 257, 259–261, 263 und 266–274, 277 und 278. Dort ist der Kern von **14 Ansichten** vorhanden. **18 Ansichten** sind geplant, darunter B8 und B9 am PR. **Beschlossen** sind darüber hinaus Änderungen an vorhandenen Ansichten. Keine der 32 Ansichten hat ausschließlich diesen Zwischenstand.

**Was beim Abgleich auffällt.** Der Code unterscheidet sich bei der Reihenfolge (271). Leiste n2, Feld a, Freigabe C, Ordnen per langem Druck, Wischen aus der Mitte und die Angaben zum Arbeitsstand und zur Aktivität sind in diesem Commit bereits enthalten. „Alle Projekte“ ist aus den drei Listen entfernt. Der Kopf hat keine Trennlinie mehr (150, 266). Auch die sechs Codefelder, die Gliederung nach Projekt und Gerät sowie die Auswahl direkt an der Inbox-Nachricht sind jetzt im Code zu sehen (135–137). Für das Backlog fehlt weiterhin die Gruppierung mehrerer PRs. Die archivierten Knoten aus 248 fehlen in der heutigen Mindmap. Der Code kennt außerdem schon „Aus Minimap“ für geeignete Chats (246, Stufe 1). Für die hier vereinbarte Fassung bleiben nur die zwei Einträge aus 243 im Menü. Die weitere Suche aus Stufe 2 bleibt geplant.

Die [Sitemap](sitemap.md) trennt den Codebeleg vom Ziel. Ein vorhandener Kern bedeutet weder, dass die Ansicht schon so aussieht, noch dass sie auf dem iPhone geprüft ist. Der Clickdummy zeigt das Ziel mit Beispieldaten. Seine beiden echten Eingabekomponenten stammen aus der älteren Basis [#386 bei `223eac8ce7`](https://github.com/MichaelKayos/Minimap/tree/223eac8ce77f154088ffb0023537ff58611b4d38).

### Weitere Arbeit am Eingabefeld

Stand 27.12.2026. Die Wahl des Agenten beim Start eines Chats wartet auf die Unterstützung am Rechner in #395 (268). Ein Standardagent je Seitentyp ist ein [Vorschlag in 289](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/issues/289-standardagent-je-seite.md). Eine Session lässt sich im gelesenen Code bereits mit dem Feld anderer Seiten verknüpfen (269). Auch die Dateizahl (277) und der direkte Weg zur Mindmap (274) sind dort vorhanden. Die Abnahme auf einem iPhone steht aus. Das Menü am Plus und der Platz neben „Senden“ bleiben unverändert.

### Annahmen im Entwurf

- Watcher ändern braucht wie bei Agenten beide Geräterechte. [#383](https://github.com/MichaelKayos/Minimap/pull/383) legt das noch nicht fest.
- Während ein Zweig arbeitet, eine Frage offen ist oder eine Nachricht wartet, bleibt der Baum in der Chatliste. Im Erststart schützt der Entwurf die beiden Gespräche, die den Prüfstand belegen.
- Der Feedback-Entwurf gehört zum Gerät und bleibt beim Projektwechsel getrennt vom Projektchat.
- Der Erststart setzt im Beispiel einen leeren Projektordner und ein bereits gekoppeltes Handy voraus. Er zeigt die Freigabe eines Beispielagenten als Teil der Einrichtung. Die Geräteverbindung selbst lässt sich in UC1 prüfen.
- Ein Studio-Auftrag zur Planung erzeugt im Beispiel ein Ticket je abgenommener Fassung. Der technische Anschluss an die App und die Zahl der echten Umsetzungstickets sind offen.
- Browser, Terminal und Rechner werden nur so weit gezeigt, wie sie am Erststart, den zwölf Wegen und der Arbeit im Studio beteiligt sind.
