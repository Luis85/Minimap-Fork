# 17: Oberfläche des Zugriffs: Anfrage, Statusleiste, Liste

**What to build:** Die leise Anfrage im Fenster, die Anzeige als Wort in der Statusleiste, die Liste mit „Beenden“ und die Vorab-Freigabe in den Einstellungen nach dem abgenommenen Clickdummy aus 04, auf dem Register aus 07 (Q9, Q10).

**Type:** task

**Blocked by:** 04, 07

**Status:** ready-for-agent

## Abnahmekriterien

- [x] Eine offene Anfrage erscheint leise im Fenster der Umgebung mit Name des Aufrufers, Ordner, Zeit, Stufe und wählbarer Frist (Vorgabe 15 Minuten); kein Systemdialog, kein Ton, kein Blinken.
  - Prüfung: standard · Komponententest · manual
- [x] Die Statusleiste nennt als Wort, wer sieht oder steuert; ein Klick zeigt die Liste mit „Beenden“ je Eintrag; dieselbe Liste steht in der Gruppe „MCP-Server“ der Einstellungen.
  - Prüfung: standard · E2E-Journey: anfragen, erteilen, sehen, beenden · manual
- [x] Vorab-Freigaben je Agent oder Client in den Einstellungen.
  - Prüfung: standard · Komponententest · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `en/`, kein erklärender Hinweistext.
  - Prüfung: review · Impeccable-Kritik ohne Befund · studio

## Comments

- 2026-12-20 (Prüfung: Spec-Review): Verhalten: „Beenden“ auf einem vorab erteilten Eintrag nimmt ihn aus der Einstellung (Widerruf bleibt bestehen, Entscheidung im Grilling).
- 2026-12-20 (Prüfung: live, Orchestrator): `npm run live` mit einem leeren Ordner und einem fremden Client (Client-Token, `view_show`, dann `view_capture`), bei 1280 und 1030 px. Die Karte steht leise unten rechts mit Aufrufer, Ordner, Zeit und Stufe; bei „Ansicht“ ohne Frist, bei „Sehen“ mit Stufenwahl und Frist (Vorgabe 15 Min.). Statusleiste „fragt an“ / „liest mit“, Liste mit „Alle beenden“, „Beenden“, „Einstellungen“; dieselbe Liste unter *Zugriff* der Einstellungen, darunter „Vorab erteilt“ je Client. Entspricht dem Clickdummy 04. Offen (P2): Bei 1030 px kürzt die Statusleiste beide Wörter („Codex Desktop fragt…“, „…liest …“), während der Pfad seinen Platz behält; „Beenden“ ist in den Einstellungen ein kleiner Knopf, „Widerrufen“ der Client-Tokens darunter ein normaler. 17.2 belegt die Journey `ansicht-an-einen-fremden-agenten-geben` (Statusleiste, dann „Einstellungen“ und „Beenden“ dort), lokal grün.
- 2026-12-21 (Prüfung: Übergabe, Orchestrator): CI grün auf 2f6a7c3f5 ([Lauf 50675038144](https://github.com/MichaelKayos/Minimap/actions/runs/50675038144): Format, Typen, oxlint, ESLint, Unit-Tests mit Coverage, fallow, Build, E2E der betroffenen Specs unter Linux; HEAD b1a039ea1 ändert danach nur die Notiz in Ticket 17); lokal `node tests/e2e/run.mjs --affected=7918934d2` 190/190 bestanden, `npm run quality:change -- --base origin/main` ohne neue Befunde; die Journey `tests/e2e/jobs/05-agenten-kontext-geben/ansicht-an-einen-fremden-agenten-geben.e2e.mjs` lokal allein grün nach dem Schritt in den Einstellungen. 17.1 `tests/unit/renderer/src/components/agent-access/AccessRequest.test.ts` und Live-Prüfung (Kommentar oben). 17.2 die Journey oben (anfragen, erteilen, sehen, beenden; Statusleiste und dieselbe Liste in den Einstellungen), `tests/unit/renderer/src/components/agent-access/AccessStatus.test.ts`, `tests/unit/main/app/access-parts.test.ts`. 17.3 `tests/unit/renderer/src/components/agent-access/AccessSettings.test.ts`, `access-parts.test.ts`. Offen: 17.4, die Texte kommen aus dem Katalog, aber eine Impeccable-Kritik hat niemand gemacht. Darum kein `stage`. Weiter offen aus der Live-Prüfung (P2): bei 1030 px kürzt die Statusleiste beide Wörter, „Beenden“ in den Einstellungen ist kleiner als „Widerrufen“. Von Hand: Impeccable-Kritik der Karte, der Statusleiste und des Abschnitts *Zugriff*.
