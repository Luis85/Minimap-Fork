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
