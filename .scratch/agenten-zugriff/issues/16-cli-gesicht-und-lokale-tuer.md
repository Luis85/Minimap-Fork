# 16: Agenten-API: CLI-Gesicht und lokale Tür

**What to build:** Das eigene schlanke Programm `minimap` (Node SEA, Q5) leitet `minimap <bereich> <verb>` aus dem Katalog ab und spricht mit der laufenden App über eine versionierte lokale Tür (Q4); Operationen mit `needsApp: false` laufen ohne App.

**Type:** task

**Blocked by:** 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Befehle, Flags und Hilfe kommen aus dem Katalog; keine Operation ist von Hand in der CLI gepflegt.
  - Prüfung: standard · Test: jede Operation hat einen Befehl, keiner mehr · manual
- [ ] `--json` gibt eine Zeile `{ apiVersion, ok, result | reason }` auf stdout (mit `--out -` auf stderr, denn stdout trägt dann das Bild); ohne `--json` die Textfassung, Gründe als Wort aus dem i18n-Katalog.
  - Prüfung: standard · Schnappschusstest beider Formen · manual
- [ ] Exitcodes je Klasse der Gründe: 0 Erfolg, 1 sonst, 2 Eingabe, 3 Zugriff, 4 nicht da, 5 App, 6 Konflikt (Nachtrag zu ADR 0024).
  - Prüfung: standard · Test je Klasse · manual
- [ ] Die lokale Tür spricht nur den Katalog mit `AGENT_API_VERSION`, nicht den internen Vertrag; Socket oder Named Pipe nur für den Nutzer (ADR 0024 „Auth“); eine andere Hauptnummer ergibt `api-version-mismatch`.
  - Prüfung: review · Konformitätstest der Tür, Nachtrag zu ADR 0024 · manual
- [ ] Ohne laufende App antwortet eine Operation mit `needsApp: true` sofort `app-not-running` (Exitcode 5), ohne die App zu starten.
  - Prüfung: standard · Test · manual
- [ ] `the-minimap-cli/spec.md` verweist auf den Entwurf und die Entscheidungen.
  - Prüfung: standard · Verweis vorhanden · manual

## Comments

- 2026-12-20 (Prüfung, Integrationsreview P2-8): Offen: Die Adresse der Tür kann Sessions fehlen, die früh starten. `MINIMAP_AGENT_DOOR` kommt aus `door.variables()`, und die Tür öffnet asynchron; eine Session, deren Prozess vor dem Öffnen startet, bekommt die Variable nicht, und ihr Server `minimap` (stdio) sowie die CLI antworten dann `app-not-running`, bis die Session neu startet. Nicht in diesem Ticket behoben.
- 2026-12-20 (Prüfung: Spec-Review, Kriterium 2): Mit `--out -` geht die Hülle auf stderr, weil stdout die Bytes des Bildes trägt. So gewollt; der Text des Kriteriums nennt es jetzt.
- 2026-12-20 (Prüfung: Spec-Review, Kriterium 3): Die Exitcodes reichen jetzt von 0 bis 6, 6 heißt Konflikt (Nachtrag zu ADR 0024, `REASON_EXIT_CODES`); der Text des Kriteriums ist angepasst.
- 2026-12-20 (Prüfung: Spec-Review, Kriterium 4): Offen: Unter Windows hat die benannte Pipe die Vorgabe-DACL von Windows (Everyone darf lesen), ohne `PIPE_REJECT_REMOTE_CLIENTS`; `net` von Node lässt die Zugriffsliste nicht setzen. Ein Handle nur zum Lesen kann keine Anfrage senden (ADR 0024, Nachtrag zur lokalen Tür). „Nur für den Nutzer“ gilt damit unter Windows nur über den zufälligen Namen in `%APPDATA%`.
