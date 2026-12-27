---
stage: refine
---

# 117: Ein übernommener Entwurf mit einem schon angelegten Eintrag lässt sich bestätigen

**What to build:** Legt ein Entwurf einen Eintrag an, den ein anderes Fenster inzwischen mit anderem Text bestätigt hat, führt das Bestätigen zu einem Konflikt, den der Nutzer entscheidet. Heute wird der Entwurf jedes Mal abgewiesen.

**Type:** bug

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9

Gefunden bei der Prüfung von 105. Ablauf ohne Störung: Fenster 1 legt einen Eintrag an, Fenster 2 übernimmt den gesicherten Entwurf beim Öffnen. Fenster 1 bestätigt. Fenster 2 ändert den Text dieses Eintrags und bestätigt: `add` in `src/shared/work-contexts/merge.ts` antwortet `invalid`, auch bei jedem weiteren Klick. Der Text bleibt nur im Entwurf.

## Abnahmekriterien

- [ ] Ein Anlegen mit abweichendem Text für einen vorhandenen Eintrag wird ein Konflikt mit beiden Fassungen; nichts überschreibt die bestätigte.
  - Prüfung: critical · Test der Zusammenführung und mit zwei Fenstern über den echten Bestand · manual
- [ ] Ein wiederholtes Anlegen mit gleichem Inhalt bleibt ohne Wirkung, und ein Anlegen in einem anderen Abschnitt bleibt abgewiesen.
  - Prüfung: standard · Test · manual
- [ ] Der Nutzer kann den Konflikt im Fenster entscheiden wie jeden anderen.
  - Prüfung: standard · Komponententest · manual

## Comments

- 2026-12-27: Angelegt aus der Gegenprüfung zu 105, dort nicht gebaut, weil es die Zusammenführung ändert.
