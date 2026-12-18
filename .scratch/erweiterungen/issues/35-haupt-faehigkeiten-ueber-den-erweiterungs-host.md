---
stage: backlog
---
# 35: Fähigkeiten im Hauptprozess für Nutzer-Erweiterungen über den Erweiterungs-Host

**What to build:** Eine Nutzer-Erweiterung bietet Fähigkeiten an, die der Kern im Hauptprozess nutzt (etwa `message-delivery`, später `review-threads`). Ihr Haupt-Teil läuft im Erweiterungs-Host (Q12), darum gehen Aufruf und Antwort über den MessagePort, geprüft mit den Schemas der Fähigkeit. Folgeticket zu [26](26-faehigkeiten-statt-einzel-haken.md), Entscheidung 6 (b). Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 4).

**Type:** task

**Blocked by:** 26

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q8, Q12, Q20, Q23), [Architektur](../specs/architektur.md) §1 und §4, Ticket [12](12-erweiterungs-host-prozess.md), `src/shared/extension-api/own-contract.ts`, `src/shared/capabilities/`.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen.

1. Der Weg ist derselbe wie für den eigenen Vertrag `ext.<id>.*` (erweiterungen/12): Der Kern ruft, der Host leitet an den Haupt-Teil, beide Seiten prüfen mit denselben Schemas.
2. Was gilt, wenn der Anbieter im Host nicht rechtzeitig antwortet oder der Host abstürzt? **Entschieden (Nutzer, 2026-12-18):** (a) ein Ergebnis mit Grund aus der geschlossenen Menge der Fähigkeit (`unavailable`), mit derselben Frist wie `activate`; der Kern verhält sich wie ohne Anbieter. Verworfen: (b) Warten bis zum Neustart des Hosts.

## Abnahmekriterien

- [ ] Das Manifest nimmt Haupt-Fähigkeiten unter `capabilities` an (bis hier `invalid-manifest`, [26](26-faehigkeiten-statt-einzel-haken.md)). Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts`.
- [ ] Eine Probe-Nutzer-Erweiterung bietet `message-delivery` aus ihrem Haupt-Teil an, und der Workflow stellt darüber zu. Prüfweg: Unit-Test mit Fake-Host unter `tests/unit/main/ipc/plugins/`.
- [ ] Eingabe und Antwort werden auf beiden Seiten mit den Schemas der Fähigkeit geprüft; eine ungültige Antwort ist ein Ergebnis mit Grund, kein Wurf. Prüfweg: Unit-Test.
- [ ] Absturz oder Zeitüberschreitung liefern `unavailable` mit der Frist von `activate`, und der Kern verhält sich wie ohne Anbieter (Entscheidung 2). Prüfweg: Unit-Test mit einem Host, der nicht antwortet.
- [ ] `docs/erweiterungs-api.md` und `docs/breaking-changes.md` nennen den Weg. Prüfweg: Grep nach „Fähigkeit“ in beiden.

## Comments
