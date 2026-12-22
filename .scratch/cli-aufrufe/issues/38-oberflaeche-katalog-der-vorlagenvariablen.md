# 38: Katalog der Vorlagenvariablen in den Einstellungen

**What to build:** Der abgenommene Clickdummy als Reiter „Variablen“ in Einstellungen › Workflow › Vorlagen: der Katalog liest das Verzeichnis, Beispielwerte kommen aus der aktuellen Umgebung über den Vertrag.

**Type:** task

**Blocked by:** 34, 36, 37

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte nur aus `src/shared/i18n/de/` und `en/`; eine neue Variable im Verzeichnis erscheint ohne Änderung der Oberfläche.
  - Prüfung: standard · Komponententest mit einer Test-Variable · manual
- [ ] Beispielwerte aus der aktuellen Umgebung, nur lesend; ohne Kontext leer.
  - Prüfung: standard · Komponententest mit der Fake-API · manual
- [ ] Der Entwurf einer Vorlage markiert unbekannte Variablen als Wort „unbekannt“ (geändert nach Q35, 2026-12-22: nur Namen, die das Verzeichnis nicht kennt; bekannte, hier ungültige zeigen „gilt hier nicht“).
  - Prüfung: standard · Komponententest · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio
- [ ] Eine bekannte Variable, die in der gewählten Vorlage nicht gilt, zeigt das Wort „gilt hier nicht“ mit Verweis auf ihren Katalogeintrag; „unbekannt“ nur für Namen, die das Verzeichnis nicht kennt (Q35).
  - Prüfung: standard · Komponententest · manual
- [ ] Dieses Ticket baut die gemeinsame Reiterleiste (Vorlagen · Prompt-Texte · Variablen, `.segmented` mit `role="tablist"`) in `SettingsTemplates` mit `KeepAlive`, damit Auswahl und Entwurf beim Wechsel bleiben; „Prompt-Texte“ ist bis Ticket 25 ausgeblendet (Q38, Q40).
  - Prüfung: standard · Komponententest der Leiste · manual
- [ ] Anker `variable-<id>` je Katalogeintrag, erreichbar über `page.open('workflow-templates','variable-<id>')`; Tafel Einstieg → Ort neben `templateEntries` in `src/shared/workflow/templates.ts` mit Test; Beispielwerte je Variable am ersten Ort ihrer `uses` aufgelöst (Q40).
  - Prüfung: standard · Komponententest · manual

## Comments
- 2026-12-22 (Interview, Orchestrator): Entscheidung Q27 in der Spec: der Einrichtungstext des Issue-Trackers (39) verweist auf den Variablenkatalog erst zusammen mit dem Reiter „Variablen“ aus diesem Ticket, mit einer Erhöhung der Vorlagenversion; der Text ändert sich also mit 38. Entscheidungen Q23 (Verweise aus „Aufruf“ auf Vorlagen › Variablen) betreffen diesen Reiter als Ziel.
- 2026-12-22 (Abnahme Clickdummy, Orchestrator): Clickdummy 37 abgenommen (Q33); Bau jetzt, zusammen mit 25 (Q38). Kriterium „unbekannt als Wort“ gilt nach Q35 nur für Namen, die das Verzeichnis nicht kennt; „gilt hier nicht“ für bekannte, hier ungültige Variablen; neue Kriterien oben ergänzt.
