# Remote Control am Handy

Im **Haus** wählst du ein Projekt. In **Chats** liest du die offene Frage direkt in der Liste. Im **Backlog** siehst du die Arbeitsstände und gelangst von einem Pull Request wieder in den Chat. In der **Inbox** entscheidest du, was ein Agent tun soll. Die **Einstellungen** trennen Projekt und Gerät.

Das Zielbild und der Clickdummy zu [#386](https://github.com/MichaelKayos/Minimap/pull/386) wurden am 26.12.2026 angenommen. Diese Fassung vom **27.12.2026** ist ein neuer Entwurf für die mobile Bedienung. Die folgenden Entscheidungen sind gesetzt. Die neue Ausarbeitung selbst steht zur Prüfung.

## Vom Rahmen bis zum einzelnen Tipp

| Frage | Einstieg |
| --- | --- |
| Wie komme ich hin und zurück? | [Sitemap mit allen 30 Ansichten](sitemap.md) · A3 |
| Welche Dinge hängen zusammen? | [Informationsarchitektur und Zustände](informationsarchitektur.md) · A4 |
| Was passiert Schritt für Schritt? | [Zwölf User Flows](user-flows.md) · A1 |
| Wo kann ich das ausprobieren? | [Clickdummy bauen, starten und prüfen](../../prototype/zielbild/README.md) · A2 |
| Wie wirken Schrift, Farbe und Abstände? | [Styleguide](styleguide.md) · A5 |
| Welche Bausteine sind wiederverwendbar? | [Design-System und Ausnahmen von Nuxt UI](design-system.md) · A6 |

## Entscheidungen

Die Nummern bezeichnen [Tickets in remote-control](https://github.com/MichaelKayos/Minimap/tree/3b0d25355a614379f15ce10578043bad907ff37c/.scratch/remote-control/issues). Bei widersprüchlichen Fassungen gilt der jüngste Beschluss.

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
| 27.12.2026 | 237, 242 | Der Worktree steht in der Liste. „Mehr“ zeigt Ordnername, Branch, Arbeitsstand und Aktivität. Fehlende Messwerte heißen „unbekannt“. |
| 27.12.2026 | 243, 246 | Das Plus öffnet „Einfügen“ und „Foto oder Datei“. Später kommt „Aus Minimap“ nur für Claude, Codex und Ollama. Das gilt für den Umfang des Zielbilds. Der Code in #372 enthält die erste Stufe bereits. |
| 27.12.2026 | 132, 137 | Nuxt UI ist der Standard. Blatt, native Felder und Auswahllisten, Eingabefeld, Freigabekarte und Zeilen als Knopf bleiben eigenständig. |
| 27.12.2026 | H1, C1, 131, 133 | Im Haus fallen die Projekte zuerst auf. Die kompakte Chatliste zeigt die aktuelle Frage vollständig. Details bekommen mehr Platz. |

## Was „heute“ bedeutet

Gelesen am 27.12.2026 in [#372 bei `3b0d25355a614379f15ce10578043bad907ff37c`](https://github.com/MichaelKayos/Minimap/tree/3b0d25355a614379f15ce10578043bad907ff37c/src/renderer/src/phone). Grundlage sind die Dateien dieses Commits, einschließlich der Tickets 131–137, 222, 224, 225, 231, 232, 235, 237, 242, 243 und 246. Dort ist der Kern von **14 Ansichten** vorhanden. **16 Ansichten** sind geplant. **Beschlossen** sind darüber hinaus Änderungen an vorhandenen Ansichten. Keine der 30 Ansichten hat ausschließlich diesen Zwischenstand.

**Was beim Abgleich auffällt.** Die Reihenfolge, n2, Feld a, Freigabe C, Ordnen per langem Druck, Wischen aus der Mitte und die Angaben zum Arbeitsstand und zur Aktivität sind in diesem Commit bereits enthalten. Der Code kennt außerdem schon „Aus Minimap“ für geeignete Chats (246, Stufe 1). Für die hier vereinbarte Fassung bleiben nur die zwei Einträge aus 243 im Menü. Die weitere Suche aus Stufe 2 bleibt geplant.

Die [Sitemap](sitemap.md) trennt den Codebeleg vom Ziel. Ein vorhandener Kern bedeutet weder, dass die Ansicht schon so aussieht, noch dass sie auf dem iPhone geprüft ist. Der Clickdummy zeigt das Ziel mit Beispieldaten. Seine beiden echten Eingabekomponenten stammen aus der älteren Basis [#386 bei `223eac8ce7`](https://github.com/MichaelKayos/Minimap/tree/223eac8ce77f154088ffb0023537ff58611b4d38).

### Annahmen im Entwurf

- Watcher ändern braucht wie bei Agenten beide Geräterechte. [#383](https://github.com/MichaelKayos/Minimap/pull/383) legt das noch nicht fest.
- Der Feedback-Entwurf gehört zum Gerät und bleibt beim Projektwechsel getrennt vom Projektchat.
- Browser, Terminal und Rechner werden nur soweit gezeigt, wie sie an den zwölf Wegen beteiligt sind.
