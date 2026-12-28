# 337: Das Abgleichzeichen zeigt laufende Hintergrundvorgänge und öffnet ihre Übersicht

**What to build:** Das Abgleichzeichen im Kopf dreht sich, solange am Rechner Hintergrundvorgänge laufen. Ein Tipp öffnet eine Übersicht: was gerade läuft, was zuletzt lief und wie lange es gedauert hat.

**Type:** task

**Blocked by:** 297, 336

**Status:** needs-triage

Meldung: FB-124 · Verwandt: 272 (Eventlog), 280 (Abgleich klein im Kopf), 296 (Start mit Arbeitsordner), 297 (gemeinsames System für lange Vorgänge)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „der sync indikator soll immer dann aktiv sein/ sich drehen wenn hintergrundprozesse laufen. klick auf den sync indikator öffnet eine übersicht der sync events und metriken.“

**Nutzen:** Man sieht auf jeder Hauptseite, ob der Rechner noch arbeitet, und findet mit einem Tipp heraus, woran und was bremst.

## Befund

**Belegt** (nur gelesen):

- Das Zeichen dreht sich heute nur, während das Handy selbst den Abgleich der Pull Requests angestoßen hat (`PullList.vue`). Ein Tipp löst ihn sofort aus (280).
- Eine gemeinsame Auskunft „was läuft gerade“ gibt es am Rechner nicht; Start, Projekt öffnen und Abrufe melden sich je auf eigene Weise. Genau das löst 297, samt Dauer je Schritt.
- Das Eventlog (272) zeigt den Strom aller Ereignisse von Minimap, nicht Vorgänge mit Anfang, Ende und Dauer.

## Vorschlag

Ein Blatt von unten mit drei Teilen:

1. **Läuft gerade:** Vorgang, Projekt, aktueller Schritt, seit wann.
2. **Zuletzt:** die letzten Vorgänge mit Ausgang, Zeitpunkt und Dauer, das Neueste oben.
3. **Abgleich:** letzter Abgleich je Projekt, übliche Dauer, Fehler, dazu der Knopf „Jetzt abgleichen“.

## Abnahmekriterien

- [ ] Das Zeichen dreht sich, solange mindestens ein Vorgang nach 297 läuft, gleich ob vom Handy, vom Rechner oder von selbst begonnen. Danach steht es still.
  - Prüfung: critical · Test am Hauptprozess, Komponententest
- [ ] Sehr kurze Vorgänge lassen es nicht flackern. Es dreht sich nie endlos: Bei verlorener Verbindung steht es still und zeigt das an.
  - Prüfung: standard · Komponententest mit gestellter Uhr
- [ ] Ist zuletzt ein Vorgang gescheitert, ist das am Zeichen auch ohne Farbe zu erkennen, bis die Übersicht geöffnet wurde.
  - Prüfung: review · Komponententest, Bilder hell und dunkel
- [ ] Mit „Bewegung reduzieren“ zeigt das Zeichen den laufenden Zustand ohne Drehung. Vorleser hören, ob etwas läuft.
  - Prüfung: standard · Komponententest
- [ ] Ein Tipp öffnet auf jeder Hauptseite dieselbe Übersicht mit laufenden und letzten Vorgängen, Ausgang und Dauer. Sie läuft live mit.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] „Jetzt abgleichen“ steht in der Übersicht und ist mit höchstens zwei Tipps erreichbar. Ein zweiter Tipp während des Abgleichs startet keinen weiteren.
  - Prüfung: standard · Komponententest
- [ ] Ein gescheiterter Vorgang nennt den Grund in Worten.
  - Prüfung: standard · Komponententest
- [ ] Das Gerät sieht nur Vorgänge aus Projekten, die es sehen darf; keine Pfade, Befehlsausgaben oder Inhalte.
  - Prüfung: critical · Vertragstest
- [ ] Die Anzeige fragt den Rechner nicht im Takt ab, sondern nutzt die bestehende Verbindung.
  - Prüfung: critical · review

## Comments

- 28.12.2026, Feedback: Annahmen: „Hintergrundprozesse“ sind die Vorgänge aus 297. Läufe von Agenten und Workflows zählen nicht, sonst drehte sich das Zeichen fast immer. Weil der Tipp künftig die Übersicht öffnet, wandert das direkte Abgleichen aus 280 dort hinein.
- 28.12.2026, Feedback: Braucht das Warten auf 297 zu lange, wäre eine erste Stufe nur mit dem Abgleich der Pull Requests möglich. Sie darf keinen zweiten Weg neben 297 schaffen.
- 28.12.2026, Projektleitung: Angenommen, nach 297. Keine Zwischenstufe nur für den Abgleich, damit kein zweiter Weg neben 297 entsteht. Bis dahin behält das Zeichen sein Verhalten aus 280.
