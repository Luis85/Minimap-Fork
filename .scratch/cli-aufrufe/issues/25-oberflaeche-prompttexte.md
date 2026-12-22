# 25: Prompttexte bearbeiten und zurücksetzen in den Einstellungen

**What to build:** Der abgenommene Clickdummy als Reiter „Prompt-Texte“ in Einstellungen › Workflow › Vorlagen: jeder Prompttext je Sprache sichtbar, überschreibbar und zurücksetzbar, mit Gründen als Wort.

**Type:** task

**Blocked by:** 15, 24

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte der Oberfläche nur aus `src/shared/i18n/de/` und `en/`.
  - Prüfung: review · Vergleich mit dem Clickdummy in der App · studio
- [ ] Speichern, Zurücksetzen je Text und je Sprache; der nächste Prompt nimmt den gespeicherten Text.
  - Prüfung: standard · Komponententest mit der Fake-API und E2E-Journey mit Fake-CLI: geänderter Text erscheint im stdin · manual
- [ ] Jeder Grund steht als Wort am Text.
  - Prüfung: standard · Komponententest je Grund · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio
- [ ] Gesperrte Teile und Platzhalter stehen als Marken unter dem Feld und zeigen beim Tippen „fehlt“ oder „unbekannt“; „Speichern“ weist mit dem Grund ab; `block.untrusted` ist ganz schreibgeschützt (Q34).
  - Prüfung: standard · Komponententest je Grund und für `block.untrusted` · manual
- [ ] Übrige Entscheidungen aus Q39: ausdrückliches „Speichern“ je Text und Sprache, Kennungen statt Namen, `ollama.result.*` als eigene Gruppe „Ollama: Werkzeugergebnisse“, Geltung „Dieser Rechner“, Sprache nicht merken.
  - Prüfung: review · Vergleich mit dem Clickdummy · studio
- [ ] Der Reiter „Prompt-Texte“ bleibt in der Reiterleiste versteckt, bis dieses Ticket ihn füllt; die Leiste baut 38 (Q38, Q39).
  - Prüfung: standard · Komponententest der Leiste · manual

## Comments
- 2026-12-22 (Abnahme Clickdummy, Orchestrator): Clickdummy 24 abgenommen (Q33); Baureihenfolge: 25 jetzt, zusammen mit 38 (Q38). Kriterium „sichtbar, aber nicht bearbeitbar“ aus 24 gilt als Marken mit Abweisung beim Speichern (Q34); neue Kriterien oben ergänzt.
- 2026-12-22 (Umsetzung, Writer): Reiter gebaut als `src/renderer/src/components/workflow/PromptTextsTab.vue` (mit `PromptTextList`, `PromptTextEditor`, `PromptTextLocks`), reine Logik `src/renderer/src/workflow/prompt-texts.ts`, Wörter unter `workflow.promptTexts` und `settingsPage.machineScope` (de, en). Vertrag und Dienst reichten (`texts`, `override.set`, `override.reset`, `changed`; `checkOverride` im Dienst), nichts neu; der Reiter liest über den Store `prompt-texts` (neu `allViews`). Q34 und Q39 wie im Clickdummy, `ollama.result.*` als Gruppe „Ollama: Werkzeugergebnisse“. Tests: `tests/unit/renderer/src/workflow/prompt-texts.node.test.ts` (13), `tests/unit/renderer/src/components/workflow/PromptTextsTab.test.ts` (18, je Grund einer, `block.untrusted`). Offen: Einbinden in die Reiterleiste von 38 (`SettingsTemplates.vue`), „Dieser Rechner“ im Kopf der Seite je Reiter, E2E mit Fake-CLI (geänderter Text im stdin), Live-Prüfung bei 1280 und 1030 px. Der Clickdummy importiert den Reiter aus `src/`.
- 2026-12-22 (Einbindung, Writer): „Prompt-Texte“ steht fest in der Reiterleiste von 38 (`SettingsTemplates.vue` lädt `PromptTextsTab.vue` mit `defineAsyncComponent` beim ersten Wählen; `TEMPLATES_TABS` in `workflow/templates-tabs.ts`). Das Eintragsmodul `settings-templates-panels.ts` ist weg: ESLint verbietet `vue` in reinen Modulen unter `components/`, fallow einen Import von Komponenten aus `composables/`. Damit ist das Kriterium „bleibt versteckt, bis dieses Ticket ihn füllt“ erfüllt; der Komponententest prüft die volle Leiste. Speichern und Zurücksetzen gehen über den Store `prompt-texts` (`save`, `reset`, architecture/77), nicht mehr direkt aus der Komponente. Im Kopf der Seite steht bei „Prompt-Texte“ „Dieser Rechner“, sonst „Dieser Ordner · <Umgebung>“ (`SettingsPage.vue`, Test in `SettingsTemplates.test.ts`). E2E: `tests/e2e/jobs/16-minimap-einstellen/prompttext-anpassen.e2e.mjs`, Use Case 11 in `job.md`. Sie ändert `inbox.section.role` (de) auf „Rolle (INBOX_REPLY):“, speichert und schickt eine Nachricht ohne Marke. Die Ersatz-CLI antwortet nur, wenn `INBOX_REPLY` im stdin steht, und die Antwort kommt. Nach „Zurücksetzen“ ist die nächste Zustellung „erledigt“, ohne Antwort. `afterEach` setzt den Text über die App zurück. Ersatzteile unverändert. Rot gesehen: Mit Abweichungen im Hauptprozess ausgeschaltet scheitert der Schritt „Der nächste Turn nimmt den gespeicherten Text“. `node tests/e2e/run.mjs --files=jobs/16-minimap-einstellen/prompttext-anpassen`: 1 bestanden; ganzer Job 16: 12 bestanden. Live geprüft bei 1280 und 1030 px, alle drei Reiter, ohne Überlauf; der Kopf zeigt die Geltung je Reiter, Liste und Entwurf wie im Clickdummy. Bilder: `.scratch/cli-aufrufe/prototype/prompttexte/shots/live-{templates,prompts,variables}-{1280,1030}.png`. `npm run check:fast -- be431eb9e` grün (534 Dateien, 4006 Tests), `npm run quality:change -- --base be431eb9e` ohne Befund.
