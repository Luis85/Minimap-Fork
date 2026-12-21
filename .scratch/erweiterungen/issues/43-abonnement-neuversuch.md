---
stage: build
---

# 43: Abonnement nach einem Transportfehler erneut anmelden

**What to build:** Nach einem fehlgeschlagenen Abo verhindert der Host die nächste Anfrage für denselben Namen und Filter.

**Type:** bug

**Plan:** [Umsetzungsplan · A](../../architecture/specs/plugin-app-core.md#a-ereignisse-und-workflows) · [Review · A2](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 42

**Status:** ready-for-agent

## Was passiert

Nach einem fehlgeschlagenen Abo verhindert der Host die nächste Anfrage für denselben Namen und Filter.

## Erwartet

Ein Test lehnt die erste Transportanfrage ab und meldet anschließend denselben Filter erneut an.

## Umfang

PR #288, zuletzt 11c648cd7. In src/extension-host/events.ts und src/shared/contract/events/subscribe.ts die Verantwortung für erneutes Anmelden auf eine Stelle begrenzen. Die lokale Verteilung und die Vertragsantwort not-running getrennt betrachten. Keine Wiederholungsschleife einführen.

## Abnahmekriterien

- [ ] Ein Test lehnt die erste Transportanfrage ab und meldet anschließend denselben Filter erneut an.
  - Prüfung: review · Genau zwei Anfragen erreichen den Vertrag. Nach Erfolg kommt ein neues Ereignis an. · manual
- [ ] Parallele identische Anmeldungen im Erfolgsfall erzeugen keine unnötigen Abos. Unterschiedliche Filter bleiben unabhängig.
  - Prüfung: review · Ein Transportabo bedient zwei Empfänger desselben Filters. Nach deren Abmeldung bleibt kein lokaler Handler aktiv. · manual
- [ ] Ungültige Filter sowie vorübergehend inaktive Erweiterungen behalten die dokumentierten Fehler- und Wiederanlaufregeln.
  - Prüfung: review · Ein ungültiger Filter ergibt keinen Treffer. Nach Aktivierung empfängt ein gültiges bestehendes Abo wieder Ereignisse. · manual

## Comments

21.12.2026 · 5d1a13036, 91c87a40d und e2ee50911 · Eine zweite Anmeldung erreicht den Transport nach einem Fehler erneut. Die alte Abmeldung entfernt keinen neuen Empfänger. Freigabe zur Umsetzung nach dem [Abgleich des Zielstands](../../architecture/research/plugin-app-core/ausgangsstand.md). Persönliche Abnahme von Prozesse und Zusammenbau 13 bleibt offen.

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
