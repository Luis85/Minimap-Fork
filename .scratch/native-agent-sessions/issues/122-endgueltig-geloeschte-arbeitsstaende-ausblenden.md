# 122: Endgültig gelöschte Arbeitsstände erscheinen wieder in Liste und Editor

**What to build:** Sobald ein Fenster vom endgültigen Löschen eines Arbeitsstands erfährt, verwirft es noch ausstehende Antworten zu diesem Stand. Das gilt im bestätigenden Fenster und in jedem anderen Fenster des Projekts. Der Bestand bleibt auch bei einem späteren Schreibversuch gelöscht.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** 121

**Entscheidung:** [D38 und D45](../specs/m15-entscheidungen.md) · [Löschen und Rücksicherung](72-arbeitsstand-loeschen.md)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · [Paket 02](../../architecture/pakete/02-offene-fehler.md)

## Was passiert

1. Zwei Fenster desselben Projekts öffnen. Im ersten die Liste laden und Arbeitsstand A öffnen.
2. Im zweiten A ändern. Im ersten die Antwort auf das Nachlesen von A zurückhalten. Den Ablauf mit einer zurückgehaltenen Antwort auf die Liste wiederholen.
3. Im zweiten Fenster den Umfang prüfen und A endgültig löschen. Die Löschmeldung erreicht das erste Fenster. A verschwindet.
4. Die alte Antwort freigeben. Beim Nachlesen erscheinen Titel und Inhalt wieder im Editor und A steht erneut in der Liste. Mit der alten Listenantwort kommt die Zeile zurück.
5. Aus dem wieder sichtbaren Stand einen Entwurf sichern und eine Änderung bestätigen. Nach erneutem Öffnen auch den Bestand prüfen.

## Abnahmekriterien

- [ ] Nach endgültiger Löschung bringt keine ausstehende Antwort den Stand in Liste, Archiv oder Editor zurück. Das gilt für die Bestätigung und die Meldung in einem zweiten Fenster, auch wenn sie in anderer Reihenfolge eintreffen.
  - Prüfung: critical · zwei Fensterzustände, echter SQLite-Bestand, verzögerte Antworten auf Liste, Lesen und Schreiben · manual
- [ ] Gesicherte und offene Entwürfe, Verknüpfungen und die Löschfrage bleiben entfernt. Auch beim Übernehmen eines Entwurfs und beim Schließen kehrt nichts zurück.
  - Prüfung: critical · Sicherung, Übernahme, Bestätigung und Laden der Entwürfe gezielt aufhalten · manual
- [ ] Nachträgliches Sichern oder Bestätigen legt die Akte nicht neu an. Erneutes Öffnen findet sie nicht. Die Löschung gibt keinen Inhalt und keine Rechte wieder frei.
  - Prüfung: critical · Schreiben gegen den echten Bestand nach Löschung, neu lesen und Liste prüfen · manual
- [ ] Abbruch und abgewiesenes Löschen lassen ausstehende Antworten gültig. Andere Stände bleiben nutzbar. Das Fenster liest nicht in einer Schleife nach.
  - Prüfung: standard · Abbruch, geänderter Umfang, Wechsel des Stands und Zählen der Anfragen · manual

## Comments

- 28.12.2026, Codex 2. Beim Prüfen von 121 entdeckt. Auf `54ad9e6029` unter Linux beide Wege je zweimal einzeln nachgestellt. Die Probe meldet `AssertionError [ERR_ASSERTION]: Deleted context reappeared in list`. SQLite antwortet bereits mit `not-found`. Die frühere Antwort übergeht das Aufräumen in `work-context-deletion.ts`, weil `show` und `load` in `work-contexts.ts` nur die Revision noch vorhandener Einträge vergleichen können.
- Die unabhängige Gegenprobe auf demselben Stand nutzte zwei SQLite-Verbindungen. Nachträgliches Sichern und Bestätigen, die Wiederholung der früheren Vorgänge und ein Neustart brachten die Akte nicht zurück. Der Bestand wies die Versuche mit `not-found` ab. Auch der ursprüngliche Eintrag fehlte weiterhin in `contexts`, `drafts`, `entries`, `revisions` und `operations`.
- Bevor eine Antwort einen Stand in Liste, Editor oder Löschfrage einträgt, prüft das Fenster, ob die Löschmeldung oder die erfolgreiche Bestätigung ihre Marke entfernt hat. Listen, Archiv und Anlegen kennen die betroffenen IDs erst aus der Antwort. Sie berücksichtigen Löschungen bis zum Ende ihrer Anfrage. Ein abgelehnter oder abgebrochener Löschversuch entwertet nichts.
- Beim Prüfen der lokalen Löschbestätigung scheiterte die Kopie der Eingabe mit `structuredClone` in zwei Einzelproben. Das Fenster meldete `storage`. Der bestätigte Umfang geht jetzt ohne Vue-Proxy an den unveränderten Vertrag. Die Gegenprobe gelang.
- Unter Linux 19 Abläufe aus `work-context-deletion.late.node.test.ts` mit einem lokalen Node-Lader, Pinia, SQLite und nachgebildeter Nachrichtenfolge bestanden. Ein Lauf erreichte beim ersten Fall die lokale Wartefrist der Probe. Einzeln und im nächsten Gesamtlauf bestanden. Der reguläre Testlauf, die App und andere Plattformen sind damit noch offen.
- Die unabhängige Prüfung auf `608de1d3cd` fand zwei weitere Wege. Die Worktree-Ansicht erhielt nach dem Löschen noch eine ältere Liste von Zuordnungen. Im Chat ersetzten eine frühere Liste und eine alte Vorschau den Hinweis auf das entfernte Ziel durch den früheren Anhang. Der Bestand lehnte die Verwendung mit `not-found` ab. Beide Abläufe scheiterten auch einzeln mit zwei SQLite-Verbindungen. Die beiden Listen nehmen verspätete Antworten jetzt nur für noch vorhandene Stände an. Dem Chat bleibt der Hinweis auf das entfernte Ziel, bis eine aktuelle Antwort vorliegt.
- Für den Versand zählt der Stand unmittelbar vor dem Start. Geht das Ziel nach der Wahl beim Öffnen einer PR-Session verloren, bleibt der Auftrag als Entwurf stehen. Hinzu kommen verspätete Antworten bei der Zuordnung, der Auswahl von Quellen und den daraus abgeleiteten Dokumenten. Eine Quelle oder Ableitung verschwindet sofort, bis der Bestand gegebenenfalls eine eigenständig freigegebene Fassung liefert.
