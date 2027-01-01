# 564: Am Handy übernehmen, wenn GitHub oder Azure DevOps verbunden ist

**What to build:** Gehört der Pull Request zu einer Plattform, übernimmt Minimap ihn vom Handy aus dort und gleicht danach ab.

**Type:** task

**Blocked by:** 322

**Status:** needs-triage

**Anforderungen:** A7, A6

Plan: [Reviews und Mergen am Handy](../specs/reviews-und-mergen.md) · Verwandt: native-pull-requests/17 und 18 (verbinden, abgleichen), 312 (veralteter lokaler Stand), ADR 0058

**Nutzen:** Auch Projekte mit GitHub brauchen für den letzten Schritt keine andere Seite.

## Befund

- Der Hauptprozess kann auf GitHub und Azure DevOps mergen und nennt dabei Repository und Konto (`source-platform.ts`). Ein unklarer Ausgang wird erneut gelesen, nie blind wiederholt.
- Ein Entwurf lässt sich auf GitHub nicht mergen.

## Abnahmekriterien

- [ ] Vor dem Bau hat der Nutzer entschieden, wie es bei einem Entwurf weitergeht (F1 im Plan).
  - Prüfung: critical · Nutzer
- [ ] Vor der Bestätigung stehen Plattform, Repository, Konto, Ziel-Branch und Art des Merges da.
  - Prüfung: critical · Komponententest je Plattform
- [ ] Es gelten die Regeln der Plattform: Verlangt sie Reviews oder Prüfungen, die fehlen, übernimmt Minimap nicht und nennt den Grund. Umgehen lässt es sich am Handy nicht.
  - Prüfung: critical · Test am Hauptprozess je Ablehnung
- [ ] Ohne Internet, ohne Anmeldung oder am Limit der Plattform steht da, was fehlt. Nichts wird vorgemerkt und später von selbst ausgeführt.
  - Prüfung: critical · Test je Fall
- [ ] Bleibt der Ausgang unklar, sagt das Handy das, und der Rechner liest nach, bevor ein zweiter Versuch möglich ist.
  - Prüfung: critical · Test am Hauptprozess mit verlorener Antwort
- [ ] Danach zeigen Handy, Rechner und Plattform denselben Stand. Hat jemand dort inzwischen selbst gemergt, erkennt Minimap das und mergt nicht noch einmal.
  - Prüfung: critical · Test am Hauptprozess
- [ ] GitHub und Azure DevOps verhalten sich gleich, wo beide es können; Unterschiede nennt das Handy vorher.
  - Prüfung: standard · Vertragstest je Plattform

## Comments

- 01.01.2027, Product Manager: Angelegt auf Auftrag des Nutzers. Der Teil aus 322, der eine Plattform braucht, steht jetzt hier.
