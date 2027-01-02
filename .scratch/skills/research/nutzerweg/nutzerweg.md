# Nutzerweg: Skills bearbeiten und verwalten

Stand 25. Dezember 2026, Entwurf für den Clickdummy. Grundlage sind D1 bis D13 der [Spezifikation](../../spec.md) und [ADR 0056](../../../../docs/adr/0056-projekt-skills-bearbeiten.md). Der heutige Weg stammt aus `docs/user-flows.md` und dem Code, nicht live geprüft.

## Heute

1. Dem Nutzer fällt während der Arbeit etwas zum Automatisieren ein, der Agent legt einen Skill an.
2. Später hakt der Skill in einer Session. **Hier geht die Beobachtung verloren:** Es gibt keinen Ort dafür.
3. Der Nutzer sucht `SKILL.md` im Explorer unter `.claude/skills/<name>/` und bearbeitet die Rohdatei.
4. Ob Verweise stimmen, was ohne Rückfrage läuft und ob Codex eine andere Fassung hat, muss er selbst herausfinden.
5. Ob die Änderung geholfen hat, sieht er nirgends.

## Neu: der Kreislauf

```mermaid
flowchart LR
  session["Session: Skill hakt"] -->|Notiz| skills["Übersicht Skills"]
  skills -->|öffnen| editor["Editor"]
  editor -->|"ändern, speichern, Notiz erledigen"| lauf["Nächste Läufe"]
  lauf -->|hakt wieder| session
  lauf -->|"läuft gut"| skills
```

| Schritt | Absicht | Ansicht | Was die App zeigt | Quelle |
|---|---|---|---|---|
| 1 | Festhalten, dass etwas hakt, ohne die Arbeit zu verlassen | Session, Menü „⋯“ › **Notiz zum Skill …** | Kleiner Dialog, der zuletzt aufgerufene Skill ist gewählt, ein Textfeld | D12, D13 |
| 2 | Sehen, welcher Skill Arbeit braucht | Übersicht **Skills** | Je Skill Name, Beschreibung, Agenten, letzte Nutzung und Zustände als Wort: *2 Notizen*, *abweichend*, *Verweis fehlt*, *ohne Rückfrage* | D2, D4, D5, D12 |
| 3 | Verstehen, was zu ändern ist | **Editor**, Notizen neben dem Text | Offene Notizen mit Datum und Sprung in die Session | D11, D12 |
| 4 | Anleitung verbessern | Editor, Markdown | Verweise per Auswahl einfügen, fehlende Ziele markiert | D3, D11 |
| 5 | Rechte bewusst setzen | Editor, **Läuft ohne Rückfrage** | Freigaben, Hooks und eingebettete Befehle | D4 |
| 6 | Sichern | **Speichern** | Geschriebene Dateien; Vorschau nur bei heiklen Schritten | D6 bis D9 |
| 7 | Notiz abschließen | Editor, Notiz **Erledigt** | Notiz wandert zu den erledigten, mit der Fassung | D12, D13 |
| 8 | Erkennen, ob es geholfen hat | Übersicht und Editor | Läufe und Notizen seit der letzten Änderung und davor | D12, D15 |

## Nebenwege

- **Start aus dem Nichts:** Ohne Skills zeigt die Übersicht **Neuer Skill**. Name, Beschreibung und Agenten genügen, danach öffnet der Editor (D5, D7).
- **Aus dem Explorer:** Eine `SKILL.md` bleibt eine normale Datei, **Als Skill bearbeiten** führt in den Editor (D11).
- **Unterbrechung:** Ungespeicherter Text bleibt als Entwurf erhalten, wie bei jeder Datei (D11).
- **Änderung durch einen Agenten:** Zusammenführen wie im Markdown-Editor (D11).
- **Abweichung:** Der Editor zeigt beide Fassungen; eine Seite übernehmen oder zusammenführen (D6, D9).
- **Persönlicher Skill:** nur lesbar (D2). **Workflow-Skill:** nur lesbar, mit **Workflow öffnen** und **Vom Workflow lösen …** (D10).
- **Aufräumen:** Umbenennen, duplizieren und löschen im Menü der Zeile, mit betroffenen Skills und Workflows (D5, D9). Rückgängig geht über Git; nicht gesicherte Änderungen nennt die Warnung.

## Platz in der App

| Element | Ort | Deutsch | Englisch |
|---|---|---|---|
| Übersicht | eigener Ribbon-Bereich (D14) | Skills | Skills |
| Zu verbessern, Zuletzt bearbeitet | Seitenleiste des Bereichs (D18) | Zu verbessern, Zuletzt bearbeitet | To improve, Recently edited |
| Editor | Hauptbereich, als Tab | Name des Skills | skill name |
| Notiz erfassen | Menü der Session | Notiz zum Skill … | Add skill note … |
| Rechte | Bereich im Editor | Läuft ohne Rückfrage | Runs without asking |

Für die Übersicht standen zwei Orte zur Wahl, entschieden am 25. Dezember 2026 für den ersten:

- **Eigener Ribbon-Bereich „Skills“** (gewählt, D14): ein Klick von überall, eigene Liste in der Seitenleiste, im Ribbon ausblendbar. Preis: ein weiteres Symbol.
- **Im Bereich „Workflows“** als zweite Liste: kein neues Symbol, und Workflow-Skills liegen nahe bei ihrem Workflow. Preis: ein Klick mehr, und wer keine Workflows nutzt, findet Skills dort kaum.

## Story Map

| | Beobachten | Finden | Verbessern | Sichern | Prüfen |
|---|---|---|---|---|---|
| **1. Schnitt: der Kreislauf** | Notiz aus der Session | Übersicht mit Suche und Notizen | Text bearbeiten, Notiz erledigen | Speichern in einer Fassung | Aufrufe, letzte Nutzung |
| **2. Sicher verfeinern** | | Zustände *Verweis fehlt*, *ohne Rückfrage* | Verweise, Freigaben | Vorschau bei Freigaben | Läufe seit der Änderung |
| **3. Aufräumen und abgleichen** | | Zustand *abweichend* | Neue Fassung je Agent | Umbenennen, löschen, Abgleich | |
| **4. Workflow-Skills** | | „aus Workflow“ | Vom Workflow lösen | | |

Der erste Schnitt prüft die Annahme aus dem Outcome: Werden Skills besser, wenn Beobachtungen nicht mehr verloren gehen? Die Reihenfolge ändert nichts am Umfang der ersten Version (D5).

## Fragen an den Clickdummy

1. Sieht man in der Übersicht auf einen Blick, welcher Skill Arbeit braucht, auch bei 50 Skills?
2. Passen Anleitung, Notizen und Rechte nebeneinander, und was geschieht bei schmalem Fenster?
3. Ist die Notiz aus der Session in wenigen Sekunden erfasst?
4. Versteht man „abweichend“ und die Wahl zwischen zwei Fassungen ohne Erklärung?
5. Hilft „Läufe und Notizen seit der letzten Änderung“ beim Beurteilen?
