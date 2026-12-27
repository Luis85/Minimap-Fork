# 276: Weblinks im Chat öffnen, mit Blick auf das Ziel

**What to build:** Ein Tipp auf eine Webadresse im Chat am Handy zeigt ihr vollständiges Ziel und öffnet es erst nach der Bestätigung im Browser.

**Type:** task

**Blocked by:** 275

**Status:** ready-for-agent

Meldung: FB-084 · Verwandt: 275 (Verweise in Minimap), 143 (Verweise in Berichten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „links und referenzen im chat müssen klickbar sein“

**Nutzen:** Eine genannte Seite ist mit zwei Tipps offen, statt die Adresse abzuschreiben.

## Befund

**Belegt** (nur gelesen): Links sind im Chat absichtlich abgeschaltet. `inertHtml` (`native-block-view.ts`) nimmt jedem Verweis sein Ziel, `MessageText.vue` nutzt es. Eigene Nachrichten stehen als reiner Text da.

**Risiko:** Was ein Agent schreibt, kann aus fremden Quellen stammen. Ein Link kann ein anderes Ziel haben, als sein Text sagt, und Daten in der Adresse mitnehmen. Deshalb darf nie etwas von selbst laden, und das wahre Ziel muss vor dem Öffnen zu sehen sein.

## Abnahmekriterien

- [ ] Vor dem Bau, Probe am iPhone des Nutzers: Ein Weblink aus der App vom Homescreen öffnet den Browser, und danach steht der Chat an derselben Stelle, ohne neue Kopplung.
  - Prüfung: review · am iPhone · Nutzer
- [ ] Adressen mit `https://` oder `http://` und benannte Links sind in Antworten und eigenen Nachrichten antippbar. In Codeblöcken bleibt alles Text.
  - Prüfung: standard · Komponententest je Form
- [ ] Ein Tipp zeigt zuerst das vollständige Ziel mit hervorgehobenem Namen der Seite; erst „Öffnen“ öffnet es, „Kopieren“ kopiert es.
  - Prüfung: critical · Komponententest, auch wenn Text und Ziel verschieden sind
- [ ] Nur `https` und `http` lassen sich öffnen. Andere Arten, etwa `javascript:`, `data:`, `file:` und eigene Schemas, bleiben Text.
  - Prüfung: critical · Unit-Test je Art
- [ ] Nichts lädt vor dem Tipp aus dem Netz, auch keine Vorschau. Die geöffnete Seite erfährt weder die Adresse des Rechners noch den Zugang des Handys.
  - Prüfung: critical · Test: keine Anfrage beim Anzeigen, kein Referrer, kein Zugriff auf das öffnende Fenster
- [ ] Die Fläche ist fingerbreit, und Vorleser erkennen den Link.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Auf Bitte der Projektleitung aus 275 herausgelöst. Die GitHub-Adresse eines Pull Requests des Projekts öffnet nach 275 direkt in Minimap.
- 27.12.2026, Projektleitung: Freigegeben, nach 275 und 272. Die Probe am iPhone kommt vor dem Bau; die Umsetzung meldet sie in `umsetzung.md`, ich zeige sie dem Nutzer.
