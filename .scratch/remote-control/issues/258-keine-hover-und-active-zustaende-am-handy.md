---
stage: verify
---

# 258: Titel und Fußbereich wirken nach einem Wechsel hervorgehoben

**What to build:** Wechselt am Handy die Ansicht oder erscheint eine Rückfrage, bekommen Titel und Fußbereich keinen Rahmen mehr. Vorleser und Tastatur finden sich weiter zurecht.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-061 · Verwandt: 259 (Regel gegen Hover- und Druckzustände), 59 (Politur der Handyseite), 231, 232 (ruhigeres Eingabefeld, Navigation), 134 bis 137 (Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „wenn ich einen neuen chat starte ist der session titel im active state. Wenn ich die Berechtigungsstufe ändere ist der footer im active state. Ich möchte im Remote Control keine active states oder hover states. Nur wenn zum Beispiel ein menü offen ist. Das sind für mobile sehr bewusst einzusetzende gestaltungselemente“

## Was passieren sollte

Titel und Fußbereich sehen immer gleich aus, egal wie der Nutzer dorthin kam.

## Schritte zum Nachstellen

1. Am iPhone einen neuen Chat beginnen: Der Titel im Kopf ist hervorgehoben.
2. Die Berechtigungsstufe ändern: Der untere Bereich mit der Rückfrage ist hervorgehoben.

## Ursache

**Belegt** (nur gelesen):

- Beim Öffnen einer Ansicht setzt die Seite den Fokus auf die Überschrift (`ScreenTop.vue`), bei einer Rückfrage auf den ganzen unteren Bereich (`ConfirmDock.vue`, ebenso `WakeDock.vue`). Das hilft Vorlesern und Tastaturen.
- An beiden Stellen nimmt keine Regel den Rahmen weg, den der Browser um das fokussierte Element zeichnet. In `ScreenView.vue` und `BottomSheet.vue` steht dafür `outline: none`.
- Eigene Hover- und Druckzustände der Handyseite behandelt 259.

**Vermutet:** Was der Nutzer „active state“ nennt, ist an den beiden genannten Stellen dieser Fokusrahmen. Safari zeigt ihn offenbar vor allem, wenn vorher ein Textfeld den Fokus hatte.

## Abnahmekriterien

- [ ] Nach dem Beginn eines Chats, dem Ändern der Berechtigungsstufe und jedem anderen Wechsel der Ansicht ist weder eine Überschrift noch ein Bereich umrandet oder eingefärbt.
  - Prüfung: standard · Test im Browser über alle Ansichten, Rückfragen und Blätter · Nutzer
- [x] Vorleser springen weiter an dieselben Stellen wie heute. Wer eine Tastatur anschließt und mit Tab wandert, sieht an Knöpfen und Feldern weiter, wo er ist.
  - Prüfung: critical · Komponententest, Test im Browser mit Tastatur

## Comments

- 27.12.2026, Feedback: Annahme: Der sichtbare Fokus bei angeschlossener Tastatur bleibt an Knöpfen und Feldern, weil die Seite sonst ohne Finger nicht bedienbar ist.
- 27.12.2026, Projektleitung: angenommen, bitte teilen. **258** behält nur den Rahmen an Titel und Fußbereich samt Vorlesern und Tastatur. **259** bekommt die Regel gegen Hover- und Druckzustände, die Liste der erlaubten Hervorhebungen und die Prüfung. Das Bild ist kein Tor mehr vor dem Bau von 258: Ein Rahmen um etwas, das nur die Seite selbst fokussiert, ist in jedem Fall falsch. Ob es das Gemeinte war, sagt der Nutzer bei der Abnahme.
- 27.12.2026, Feedback: Geteilt, der zweite Teil steht in 259. Den Status habe ich nicht geändert: Freigeben soll nach der Vorgabe des Nutzers nur die Projektleitung.
- 27.12.2026, Umsetzung: Gebaut, kommt mit Schritt C. **Die Vermutung stimmt:** Im Browser hatten Titel und Rückfrage nach dem Tippen in ein Feld genau dort einen Rahmen von 2 px. Eine Regel in `phone.css` nimmt ihn überall weg, wohin nur die Seite selbst den Fokus setzt, statt nur an den drei genannten Stellen. Gemessen vorher und nachher: Der Fokus springt an dieselben Stellen (Titel, Rückfrage, Blatt), und mit Tab behalten die Knöpfe ihren Rahmen. Auf Dauer prüft es `session-vom-handy-starten.e2e.mjs`. Offen: Safari auf dem iPhone, prüft der Nutzer.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 2 belegt. Offen: 1: Nutzer.
