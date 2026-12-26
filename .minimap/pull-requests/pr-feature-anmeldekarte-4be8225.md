---
schema_version: 3
id: "pr-feature-anmeldekarte-4be8225"
title: "Anmeldekarte: ein sauberer Weg zum eigenen Abo"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T16:00:51.479Z"
blocked_by: []
arbeitsstand: null
branch: "feature/anmeldekarte"
base: "main"
worktree: "artifacts/tmp/anmeldekarte"
created_at: "2026-12-26T16:00:51.479Z"
updated_at: "2026-12-26T16:00:51.479Z"
github: null
---

# Anmeldekarte: ein sauberer Weg zum eigenen Abo

`pr-feature-anmeldekarte-4be8225` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Eine einheitliche Anmeldekarte für Claude und ChatGPT, in den Einstellungen, beim Start einer Session, im Chat und auf dem Handy. Dahinter läuft immer der offizielle Weg des Anbieters. Dieser Pull Request enthält bisher den Clickdummy, die Entscheidungen und die Tickets.

**Nutzen:** Heute sieht die Anmeldung je Anbieter anders aus und führt oft durch ein Terminal. Künftig reicht ein Klick, der Browser öffnet sich, und die Karte sagt, ob es geklappt hat. Läuft eine Anmeldung mitten im Chat ab, bleibt die Nachricht erhalten.

**Outcome:** Annahme – wer ein Abo hat, meldet sich ohne Terminal und ohne Anleitung an. Zu erkennen daran, dass das Terminal bei einer gelungenen Anmeldung am Rechner nie aufgeht.

![Drei Anmeldekarten untereinander: Claude wartet auf den Browser, der ChatGPT-Chat ist angemeldet, das Codex-Terminal ist abgemeldet](https://raw.githubusercontent.com/MichaelKayos/Minimap/2b55bdbbacdef650c6107d72450abb18702d8c8e/claude-browser-900.png)

**Vorhaben:** Mehrere Konten je Projekt

## Tickets

- `.scratch/mehrere-konten/issues/25-clickdummy-anmeldekarte.md` · gebaut, wartet auf die Sichtung
- `.scratch/mehrere-konten/issues/26-anmeldekarte-am-rechner.md` · offen
- `.scratch/mehrere-konten/issues/27-codex-terminal-mit-code.md` · offen, Ausgabe der Codex-CLI fehlt
- `.scratch/mehrere-konten/issues/28-anmelden-vom-handy.md` · offen, braucht eine echte Anmeldung
- `.scratch/mehrere-konten/issues/29-chat-nach-abgelaufener-anmeldung.md` · offen
- `.scratch/mehrere-konten/issues/30-gemini-und-ollama-anmeldung.md` · offen
- `.scratch/mehrere-konten/issues/16-codex-chat-mit-anmeldung-der-cli.md` · entfällt, der Chat behält seine Anmeldung
- `.scratch/mehrere-konten/issues/07-…`, `12-…`, `13-…` · an die neuen Entscheidungen angepasst

## Von Hand prüfen

- Clickdummy ansehen: `npm run clickdummy -- mehrere-konten/anmeldekarte`, dann `#einstellungen`, `#chat-abgelaufen` und `#handy`.
- Die Vorschläge D34 bis D36 im Entwurf bestätigen oder ändern.

## Offen

- Ob die Claude-Anmeldung vom Handy durchläuft, ist nicht mit einem echten Konto geprüft. Der Befehl nennt einen Link und nimmt einen Code an.
- Ob Minimap Link und Code in der Karte zeigen darf, ist nach den Bedingungen von Anthropic ungeklärt.
- Die Anmeldung mit Code ist bei Codex Beta und muss im ChatGPT-Konto erlaubt sein.
- Ein kostenpflichtiges oder gehostetes Angebot braucht eine eigene Klärung mit beiden Anbietern.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Entwurf `specs/konten.md`: D31 bis D33 beschlossen, D34 bis D36 Vorschläge. D33 ersetzt D28.
- ADR 0037: Die eigene Anmeldung des Codex-Chats ist eine dauerhafte Ausnahme.
- Recherche: Nachtrag mit den aktuellen Regeln von OpenAI und Anthropic.
- Clickdummy `prototype/anmeldekarte/`: zwölf Zustände, zwei Randfälle. Nichts unter `src/` ist geändert.
</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
