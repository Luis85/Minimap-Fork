# 22: Monitor, Journal und Wiederanlauf

**What to build:** Laufansicht und Zeitleiste lesen denselben Prüfpunkt. Die Simulation einer Kopie verwendet genau deren Graph und Testeingaben.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 13, 21

**Status:** needs-triage

## Abnahmekriterien

- [ ] Bei einer geänderten Kopie zeigt der Kopf Fassung, aktiven Schritt und Wartegrund. Ein unabhängiges Canvas-Beispiel wird nie als Nachweis dieser Kopie gewertet.
  - Prüfung: critical · Der Laufkopf nennt die getestete Kopie · studio
- [ ] Pause, Fortsetzen, Stopp, Abbruch, Wiederholung und Abzweig bleiben unterscheidbar. Ein Neustart gleicht begonnene Wirkungen ab, bevor er fortsetzt.
  - Prüfung: critical · Abzweig und Wiederaufnahme haben unterschiedliche Laufkennungen · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Journey vom absichtlichen Fehler über den Wartepunkt zur Wiederaufnahme, danach Berichtsexport · studio

## Comments
