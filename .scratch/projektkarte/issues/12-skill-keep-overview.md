# 12: Skill `keep-overview`

**What to build:** Ein Skill legt die Dokumente des Überblicks an, hält sie aktuell und beantwortet „Ich habe den Überblick verloren“ mit einer Kurzfassung, einem Bild und höchstens drei Fragen, deren Antworten in der Roadmap landen.

**Type:** task

**Status:** claimed

**Blocked by:** 10, 11

**Anforderungen:** A6, A7

Plan: [Überblick behalten](../specs/ueberblick-behalten.md)

## Abnahmekriterien

- [ ] Auf „Ich habe den Überblick verloren“ antwortet er mit Stand, Bild und höchstens drei Fragen; jede Antwort steht danach mit Datum in der Roadmap.
- [ ] Er schreibt ein Thema mit Quellen und Bild und bringt ein veraltetes wieder in Einklang mit dem Code.
- [ ] Er setzt nie von sich aus das Datum einer Entscheidung.
- [ ] Ein Agent ohne Vorwissen beantwortet die Frage des Nutzers aus Roadmap und Kommando, ohne ein Ticket zu öffnen.

## Comments

- 2026-12-24: gebaut in [PR 359](https://github.com/MichaelKayos/Minimap/pull/359). `CI grün` auf d37aa5df6 ([Lauf](https://github.com/MichaelKayos/Minimap/actions/runs/51575920859)). Bleibt in Arbeit, weil die Belege fehlen:
  - Antworten des Nutzers sind noch nicht in der Roadmap gelandet.
  - Ein Thema ist geschrieben, ein veraltetes aber noch nicht nachgezogen.
  - In der Erprobung öffnete der Agent zwei Tickets, um ihre Rückfragen zu formulieren. Der Skill erlaubt das jetzt; das vierte Kriterium schließt es aus. Der Nutzer entscheidet, was gilt.
  - Die nach der Erprobung geänderte Fassung hat noch kein Agent benutzt.
