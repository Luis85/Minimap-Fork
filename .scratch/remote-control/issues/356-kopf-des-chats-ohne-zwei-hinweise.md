# 356: Im Kopf des Chats steht statt zweier Hinweise nur ein Zeichen für Ereignisse

**What to build:** „Wird geweckt“ (englisch „Wakes on its own“) und „Alles erlauben“ (englisch „Allow everything“) verschwinden aus dem Kopf des Chats. Hört der Chat auf Ereignisse, steht hinter seinem Status nur ein kleines Zeichen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-136 · Verwandt: 138 (Ereignisse abonnieren), 124 und 139 (Datei, täglich), 27 („Alles erlauben“), 283 (Berechtigung im Eingabefeld), 351 (aktives Eingabefeld mit drei Zeilen), 221 („Mehr zum Chat“)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Die beiden labels Wakes on … und Allow every… brauchen wir so nicht. Die permission wird im komposer bereits angezeigt. Wenn die app auf Events hört dann bekommt sie nur ein event/alarm icon hinter dem status“

**Nutzen:** Der Kopf ist ruhig und lesbar. Heute sind beide Texte auf dem Handy abgeschnitten und sagen darum wenig.

## Befund

**Belegt** (nur gelesen):

- Beide Texte stehen in `SessionHeader.vue` hinter dem Status und werden bei wenig Platz gekürzt. Sie verdrängen den Namen des Projekts, der sonst dort steht.
- „Wird geweckt“ gilt für drei Dinge: Änderungen an einer Datei, eine tägliche Zeit und abonnierte Ereignisse. Ist eines davon angehalten, steht dort stattdessen dieser Hinweis.
- Beides steht auch unter „Mehr zum Chat“.
- Im Eingabefeld steht die Berechtigung nur, solange es aktiv ist; inaktiv ist sie dort nicht zu sehen.

## Abnahmekriterien

- [ ] Im Kopf des Chats stehen weder „Wird geweckt“ noch „Alles erlauben“, auf Deutsch und Englisch.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Wird der Chat durch ein Ereignis, eine Datei oder zu einer Zeit geweckt, steht direkt hinter dem Status ein kleines Zeichen, sonst nichts und ohne Lücke.
  - Prüfung: standard · Komponententest je Fall, Bilder hell und dunkel · Nutzer
- [ ] Ist das Wecken angehalten, ist das am Zeichen zu erkennen, nicht nur an der Farbe.
  - Prüfung: review · Komponententest, Bilder
- [ ] Vorleser hören, dass der Chat geweckt wird oder das Wecken angehalten ist.
  - Prüfung: standard · Komponententest
- [ ] Hinter dem Zeichen steht das Projekt wie bei jedem anderen Chat. Bei 320 Pixel wird nur sein Name gekürzt, Status und Zeichen bleiben ganz.
  - Prüfung: standard · Test im Browser bei 320 und 390 Pixel
- [ ] Was den Chat weckt und welche Berechtigung er hat, steht weiter unter „Mehr zum Chat“; die Berechtigung ist im aktiven Eingabefeld zu sehen und zu ändern.
  - Prüfung: critical · vorhandene Tests
- [ ] Die Höhe des Kopfs ändert sich nicht, auch wenn das Zeichen kommt oder geht.
  - Prüfung: standard · Test im Browser

## Comments

- 28.12.2026, Feedback: Annahme: „App“ meint den Chat, und das Zeichen gilt für alle drei Arten zu wecken, weil der heutige Hinweis sie ebenso zusammenfasst.
- 28.12.2026, Feedback: Bitte beachten: 283 hatte „Alles erlauben“ bewusst im Kopf gelassen, weil das ruhende Eingabefeld es nicht zeigt. Danach ist es beim Lesen nur noch unter „Mehr zum Chat“ zu sehen. Der Nutzer will den Text weg; das ruhende Feld bekommt dafür ein Zeichen (351).
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau; gemeinsame Planung mit 268, zuerst Clickdummy.
- 28.12.2026, Feedback: Der Nutzer: „kein clickdummy, mach die änderungen vor release“.
- 28.12.2026, Projektleitung: Freigegeben, ohne Clickdummy, vor dem Release 0.1.0. Eigener Pull Request nach #372; Reihenfolge 356 mit 351, 353, 352.
