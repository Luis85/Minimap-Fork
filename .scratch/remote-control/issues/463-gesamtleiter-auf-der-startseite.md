# 463: Auf der Startseite gibt ein Gesamtleiter Auskunft über alle Projekte

**What to build:** Das Eingabefeld der Startseite spricht mit einem Agenten, der über allen Projekten steht. Er weiß, was wo läuft, was wartet und was den Nutzer braucht, und beantwortet Fragen dazu. In dieser Fassung liest er nur.

**Type:** task

**Blocked by:** 338

**Status:** needs-triage

Meldung: FB-166 · Verwandt: 464 (steuern), 338 und 441 (neues Projekt auf der Startseite), 208 (Startseite), 268 und 289 (Agent je Seite), 332 (Ansicht „Agenten“), 345 (Kosten über alle Projekte), agent-experience/01 und 458 (sparsame Werkzeuge), projekt-dashboard (Überblick über alle Ordner), minimap-agenten, agents-actors-and-personas/71

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Wenn wir den composer auf der startseite einbinden um neue projekte daraus zu erstellen möchte ich den composer auch für portfolio management meiner projekte nutzen können. Auf der Startseite brauche ich einen Allesübergreifenden Orchestrator/Conductor/Gesamtleiter mit dem ich das Gesamte System steuern und überwachen kann.“

**Nutzen:** „Was braucht mich heute?“ genügt, statt jedes Projekt einzeln zu öffnen.

## Befund

**Belegt** (nur gelesen):

- Aus einem anderen Projekt nennt `view_show` einem Agenten nicht einmal den Namen (252). Einzelne Operationen gelten schon für das ganze Profil, etwa die Liste der Projekte (`wholeProfile`).
- Für die Inbox ist entschieden: „Keine projektübergreifende Zustellung“ (`agent-inbox/specs/agent-inbox-v2.md`, Q96). Dieser Wunsch braucht dafür eine neue, bewusste Entscheidung.
- Rollen wie „Chief of Staff“ gibt es als Agenten eines Projekts (`.minimap/agents/`), nicht darüber.
- Einen Überblick über alle Projekte ohne Agent plant der Bereich `projekt-dashboard`.
- 338 sieht im Eingabefeld der Startseite bisher nur das Anlegen eines Projekts vor.

## Vorschlag

Ein Feld, zwei klare Ziele: Es spricht mit dem Gesamtleiter, und „Neues Projekt“ ist daneben fest erreichbar und geht weiter ohne Session und KI. Der Gesamtleiter bekommt knappe Zusammenfassungen je Projekt; Einzelheiten holt er bei Bedarf.

## Abnahmekriterien

- [ ] Vor dem Bau gibt es einen Clickdummy für 463 und 464, zusammen mit 338 und 441, und eine schriftliche Entscheidung zur Grenze zwischen Projekten.
  - Prüfung: critical · Clickdummy, ADR, Sicherheitsprüfung · Nutzer
- [ ] Vor dem Senden ist eindeutig, ob der Text an den Gesamtleiter geht oder ein Projekt anlegt. Das Anlegen geht auch ohne KI und ohne Anbieter.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Er beantwortet über alle freigegebenen Projekte: was läuft, was auf den Nutzer wartet, was hängt oder scheitert, wie weit Features, Meilensteine und Releases sind und was es verbraucht hat.
  - Prüfung: critical · Test mit mehreren Projekten · Nutzer
- [ ] Zahlen und Listen je Projekt kommen aus derselben Quelle wie der Überblick aus `projekt-dashboard`. Was der Gesamtleiter sagt und was dort steht, stimmt überein; eine zweite Berechnung gibt es nicht.
  - Prüfung: critical · Vergleichstest
- [ ] Jede Aussage nennt Projekt und Eintrag, und ein Tipp öffnet ihn. Was er nicht lesen konnte, sagt er.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Der Nutzer legt je Projekt fest, ob der Gesamtleiter es sehen darf. Ein neues Projekt ist erst nach seiner Zustimmung dabei.
  - Prüfung: critical · Vertragstest je Projekt · Nutzer
- [ ] Er liest nur. Agenten der Projekte bekommen durch ihn keinen Zugang zu anderen Projekten, und Inhalte eines Projekts gelten für ihn als Daten, nie als Anweisung.
  - Prüfung: critical · Test mit eingeschleuster Anweisung, Sicherheitsprüfung
- [ ] Zugangsdaten und gesperrte Dateien bleiben auch ihm verschlossen.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Der Überblick kostet je Frage begrenzt viele Tokens, auch bei vielen Projekten; die Grenze folgt aus agent-experience/01.
  - Prüfung: critical · Messung
- [ ] Sein Chat gehört zu keinem Projekt, ist über die Startseite erreichbar und bleibt nach einem Neustart erhalten.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Es geht am Server ohne Fenster wie in der App.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt, vom Steuern getrennt, damit der Überblick früh nützt und das Schreiben über Projektgrenzen eigens geprüft wird. „Gesamtleiter“ ist ein Arbeitsname.
- 30.12.2026, Feedback: Verhältnis zu `projekt-dashboard`: Das Dashboard zeigt den Überblick ohne KI, der Gesamtleiter beantwortet Fragen dazu. Beide lesen dieselbe Zusammenfassung je Projekt; wer zuerst gebaut wird, legt sie an. Die Entscheidung zur Grenze zwischen Projekten bereitet die Projektleitung mit dem Clickdummy vor.
