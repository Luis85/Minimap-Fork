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

- 28.12.2026, aus der Nachprüfung zu 121. Fenster 1 legt einen Eintrag A an, bestätigt ihn und erhält keine Antwort. Fenster 2 ändert den bestätigten Eintrag auf F. Fenster 1 öffnet den gesicherten Entwurf erneut und ändert ihn vor dem Abgleich auf B. Beim Bestätigen erscheint zuerst „Vorgang schon verwendet“, beim nächsten Versuch „Eingabe ungültig“. In der Probe mit zwei Fensterzuständen und SQLite bleibt F bestätigt, B als Entwurf gesichert und nach erneutem Öffnen vorhanden. Das gilt mit und ohne Sicherung vor der ersten Bestätigung. 121 schützt das unveränderte Wiederholen. Das erneute Anlegen mit abweichendem Text braucht hier weiterhin die Konfliktentscheidung.

- 2026-12-27: Angelegt aus der Gegenprüfung zu 105, dort nicht gebaut, weil es die Zusammenführung ändert.
- 2026-12-28, aus der Prüfung von 118: Derselbe Fall trifft auch einen Entwurf, den Fenster 2 offen hat, während Fenster 1 ihn bestätigt; der ganze Vorgang wird abgelehnt, auch die übrigen Änderungen darin. Nur beim Ende der Seite legt 118 einen bestätigten und weiter geänderten neuen Eintrag als Bearbeitung auf seiner ersten Fassung ab, sodass eine fremde Änderung ein Konflikt wird. Empfehlung: dieselbe Regel für das Bestätigen durch den Nutzer; für Agenten weiter ablehnen.
