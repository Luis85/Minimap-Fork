# 06: FreeHand als Anbieter über ACP

**What to build:** Lohnt es sich, FreeHand über `freehand acp` als weiteren Anbieter anzubinden, sobald es nativ unter Windows läuft?

**Type:** research

**Status:** needs-triage

[B14 der Recherche](../research/freehand/uebernahme.md#übernahme-je-baustein) · [agent-providers/32](../../agent-providers/issues/32-dritter-anbieter.md) · [native-agent-sessions/14](../../native-agent-sessions/issues/14-antigravity-acp-qualifizieren.md)

## Abnahmekriterien

- [ ] Plattformen, Reife und ACP-Umfang sind mit Datum festgehalten: Windows nativ, Freigabeanfragen, Dateisystemdelegation, `session/load`.
  - Prüfung: standard · Quellen mit Abrufdatum · manual
- [ ] Die Empfehlung ist zurückstellen, prüfen oder verwerfen. Sie nennt einen Auslöser für die nächste Prüfung.
  - Prüfung: standard · Auslöser ist beobachtbar, etwa ein Release mit Windows-Unterstützung · manual

## Comments

18.12.2026 · Stand der Recherche: Alpha, Windows nur über WSL, ACP ohne Freigabeanfragen. Vorerst zurückgestellt.

18.12.2026 · Recherche ITER-01: nicht im Umfang des Epics. FreeHand ist Alpha, läuft unter Windows nur über WSL, und sein ACP-Adapter kennt keine Freigabeanfragen. Wiedervorlage, wenn ein Release Windows nativ unterstützt. Schließen entscheidet der Nutzer.
