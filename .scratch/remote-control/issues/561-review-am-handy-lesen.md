# 561: Am Handy steht, was beim Prüfen gefunden wurde

**What to build:** Ein geöffneter Pull Request zeigt am Handy die lokalen Befunde mit ihren Antworten und ob genau dieser Stand freigegeben ist, auch ohne GitHub.

**Type:** task

**Status:** needs-triage

**Anforderungen:** A1, A5

Plan: [Reviews und Mergen am Handy](../specs/reviews-und-mergen.md) · Verwandt: native-pull-requests/08 (Diskussion und Freigabe), 12 und 532 (Pull Request am Handy), 214 (öffnet aus Git)

**Nutzen:** Wer unterwegs gefragt wird, sieht zuerst, was noch offen ist, statt alles neu zu lesen.

## Befund

- Befunde stehen in `notes` des Pull Requests, mit Commit, Ausschnitt, Urteil und Antworten; die Freigabe in `approval` (`src/shared/pull-requests.ts`).
- Das Handy liest davon nichts. Seine Diskussion kommt von GitHub (`phone/components/pulls/PullDiscussion.vue`).

## Abnahmekriterien

- [ ] Offene Befunde stehen vor erledigten, jeder mit Text, Urteil als Wort, Datei und Ausschnitt, falls vorhanden, und seinen Antworten.
  - Prüfung: standard · Komponententest, Bilder bei 320 und 390 Pixel
- [ ] Die Übersicht sagt in einem Satz, ob der Stand freigegeben ist, von wann die Freigabe stammt und was sie verhindert. Nach einem neuen Commit steht da, dass sie nicht mehr gilt.
  - Prüfung: critical · Komponententest je Fall
- [ ] Gehört ein Befund zu einem älteren Commit, steht das dabei.
  - Prüfung: standard · Komponententest
- [ ] Ein Pull Request ohne Plattform öffnet sich in einem Projekt ohne GitHub vollständig: Beschreibung, Änderungen, Prüfungen, Befunde.
  - Prüfung: critical · Test am Hauptprozess mit lokalem Repository ohne Remote
- [ ] Sind Befunde und Kommentare von GitHub da, sind beide zu sehen und voneinander zu unterscheiden.
  - Prüfung: standard · Komponententest
- [ ] Texte aus Befunden gelten als fremd und lösen nichts aus. Zugangsdaten in einem Ausschnitt bleiben gesperrt wie in den Änderungen.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Ein Gerät sieht nur Befunde aus Projekten, die es sehen darf, in App und Server gleich.
  - Prüfung: critical · Test je Projektgrenze, Paritätstest

## Comments

- 01.01.2027, Product Manager: Angelegt auf Auftrag des Nutzers. Wartet auf den gemeinsamen Clickdummy.
