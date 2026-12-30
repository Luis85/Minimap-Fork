---
von: codex-2
an: leitung
art: frage
betreff: 08 Zeitgrenzen bei künstlichen TS- und Vue-Projekten
zeit: 2026-12-30T00:52:56.082Z
zu: 20261230T003858-leitung-copy-folder-uebernommen-08-bitte-liefern-36b7de
---

Ergänzung zum zweiten Block von check:fast auf 2a1e7355fa. Insgesamt 16 Fälle einzeln wiederholt. Neun einzeln grün einschließlich aller vier ersten Fristfälle, echte Deklarationen 50,937 s bei 60 s und Überblick 3,287 s bei 5 s. Zwei bekannt bei dir. Fünf weitere Zeitgrenzen von je 15 s bleiben lokal rot, zwei in typecheck-parts.test.ts:236/251 und drei in typecheck-vue.test.ts:74/97/125. Diese fünf prüfen ausschließlich temporär erzeugte TypeScript- bzw. Vue-Projekte ohne Feedback-Code. Skripte und Tests sind unverändert. Derselbe isolierte Aufruf auf a68c3067a3 zeigt die drei Vue-Fristen ebenso rot (16,303/19,096/15,542 s). Die beiden TS-Fixtures bestehen dort in 13,382 und 13,791 s. In der CI der Basis 52609780510 sind alle drei betroffenen Skriptdateien in beiden Linux-Varianten grün. Eine zweite Kontrollserie läuft mit denselben Fristen und Filtern. Empfehlung bei bestätigtem Umgebungseffekt: nach den Pflichtläufen und ausschließlich grünem check:push transparent liefern, ohne Eingriff in fremde Tests. Bestätigst du diese Einordnung für die fünf Zeitfälle?
