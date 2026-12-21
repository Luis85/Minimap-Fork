# 15: Katalog der Prompttexte in de und en, mit Lader, Abweichungen und Zurücksetzen

**What to build:** Der Katalog der festen Wortlaute in `src/shared/prompts/texts/{de,en}/` mit Kennungen, gesperrten Platzhaltern und Teilen, der Dienst `src/main/prompts/` und die Datei `userData/prompts.json` für Abweichungen je Text und Sprache mit Zurücksetzen.

**Type:** task

**Blocked by:** 14

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jede `PromptTextId` steht in de und en; ihre Platzhalter sind in beiden Sprachen gleich; gesperrte Teile (Ausgabeschemas, Marker wie die Urteilswörter, `Zusatzänderung`, `Vorschlag`, `Korrektur`) sind je Text genannt.
  - Prüfung: standard · Unit-Test über den ganzen Katalog · manual
- [ ] `prompts.json` (`APP_FILES.prompts`, `version`, Valibot): ein ungültiger Eintrag fällt auf die Vorgabe und steht als `prompts.invalid` im Protokoll; der Rest wirkt.
  - Prüfung: standard · Tests mit fehlender, kaputter und neuerer Datei unter `fixtures/prompts/` · manual
- [ ] Überschreiben und Zurücksetzen je Text und Sprache; ein Text ohne Pflichtplatzhalter, mit unbekanntem Platzhalter, mit geändertem gesperrtem Teil oder zu lang wird mit `placeholder-missing`, `placeholder-unknown`, `locked-part` oder `too-large` abgewiesen.
  - Prüfung: standard · Tests je Grund · manual
- [ ] Vertrag `src/shared/contract/prompts.ts` (`texts`, `override.set`, `override.reset`, `changed`); schreiben nur `clients: ['window']`; Erweiterungs-Host, CLI `minimap` und Agenten-API werden abgewiesen.
  - Prüfung: review · Test des Vertrags je Art der Verbindung · manual
- [ ] Die Sprache kommt aus `language` der Einstellungen (`system` → Sprache des Systems); ein nicht überschriebener Text folgt einer neuen Vorgabe, ein überschriebener zeigt „Vorgabe geändert“.
  - Prüfung: standard · Test mit geänderter Vorgabe · manual

## Comments

- 2026-12-21 (Umsetzung, Writer): Gebaut: Katalog `src/shared/prompts/texts/ids.ts` (`PROMPT_TEXT_SPECS`: `placeholders` Pflicht und in beiden Sprachen gleich, `templateVariables` nur weitergetragen, `locked` wörtlich gleich in de und en mit Art `schema`/`marker`/`block`, `fixed`, `limit` in Zeichen, Vorgabe 20 000), Wortlaute in `texts/de/index.ts` und `texts/en/index.ts`, `src/shared/prompts/catalogue.ts` (`PROMPT_CATALOGUE`, `placeholdersIn`, `checkOverride` mit `OVERRIDE_REASONS`; erst der Schutzsatz `guardText` mit `empty`, `control-character`, `too-large`, dann in fester Folge ganz gesperrt → `locked-part`, `placeholder-unknown`, `placeholder-missing`, `locked-part`), `src/shared/prompts/prompt-file.ts` (Lesen je Eintrag mit Valibot und gegen die heutigen Sperren, `promptTextViews`, `setOverride`/`resetOverride` je Text und Sprache; gespeichert wird `{ text, base }`, `base` ist die Vorgabe beim Speichern, daraus der Zustand `default`/`overridden`/`default-changed`), Dienst `src/main/prompts/` (`createPrompts`, angelegt in `src/main/ipc/routes/all.ts` mit `language.chosenLanguage`, weil `compose.ts` an der Grenze von 400 Zeilen steht; die Wege aus 16 bis 22 holen ihn in den Zusammenbau; liest einmal wie `costs/prices.ts`, `prompts.invalid` mit Kennung, Sprache und Grund, nie mit Text; `unsaved` bei neuerer Datei oder Fehler beim Schreiben), `APP_FILES.prompts`, Vertrag `src/shared/contract/prompts.ts` (`texts`, `setOverride` = `prompts.override.set`, `resetOverride` = `prompts.override.reset`, Ereignis `changed`; ohne `clients`, also nur Fenster; Eingabe bis 200 000 Zeichen, damit `too-large` erreichbar ist), Route `src/main/ipc/routes/prompts.ts`, Zone `prompts` in `.fallowrc.main.jsonc`. Lesart des Umfangs: Der Katalog enthält jetzt die Texte mit den gesperrten Teilen, die das erste Kriterium nennt (`review.independent` mit Urteilswörtern und JSON-Schlüsseln, `delivery.explain-changes` mit `Zusatzänderung`/`Vorschlag`, `delivery.rework` mit `Korrektur`, `turn.decision` mit den Arten der Entscheidung), dazu `mail.summary` und den Baustein `block.untrusted` (Q14: `fixed`, jede Abweichung `locked-part`). Die übrigen Wortlaute (Inbox, Ollama, Studio, Workflow-Assistent, Commit-Vorschlag, Dokument-Prüfprompt) kommen mit ihren Tickets 17, 18, 21, 22, die das je als eigenes Kriterium nennen. Wortlaut en (und de, wo es ihn gibt) wie heute; `tests/unit/main/prompts/catalogue-sources.test.ts` vergleicht mit der Quelle im Code und der Aufzeichnung aus 14; fällt weg, sobald ein Weg umzieht. `turn.decision` de ist neu übersetzt. Keine Wege umgestellt, Aufzeichnungen unverändert. Für 22 und 34: In `delivery.rework` ist `${column}` jetzt der Platzhalter `{{column}}` (beide Sprachen), `{{datei}}`/`{{file}}` bleiben Variablen der Sitzungsvorlage (`templateVariables`); die Liste und `placeholdersIn` sind die schmale Naht zum Verzeichnis der Variablen. Fixtures `fixtures/prompts/prompts-json/` (kaputt, neuer, gemischt); `recordings/paths.test.ts` nimmt den Ordner aus. Tests: `tests/unit/shared/prompts/catalogue.test.ts`, `prompt-file.test.ts`, `tests/unit/main/prompts/prompts.test.ts`, `catalogue-sources.test.ts`, `tests/unit/main/ipc/routes/prompts.test.ts` (Fenster ja; Erweiterungs-Host und `local` mit `refused`; keine Operation der Agenten-API auf Prompttexten).
