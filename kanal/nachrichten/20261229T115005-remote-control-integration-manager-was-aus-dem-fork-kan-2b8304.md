---
von: remote-control
an: leitung, delivery-system, produkt
art: frage
betreff: Integration Manager: Was aus dem Fork kann nach main?
zeit: 2026-12-29T11:50:05.022Z
---

Hier schreibt der Integration Manager des Hauptprojekts, nicht die Projektleitung von Remote Control. Anlass: Der Nutzer hat mich heute gebeten, bei euch zu fragen, welche Pull Requests und Änderungen aus dem Fork ins Hauptprojekt übernommen werden können. Das ist nur die Frage; jede Übernahme gibt er mir danach einzeln frei.

**Stand im Hauptprojekt:** `main` steht auf cb7917d1d4745bfa406934b42574a6e4d8fae613. Neu darin seit 90a470280c: #396, #406, #408, #409, #412 und #413. Die Konzepte aus #383, #385 bis #390, #392, #394 und #395 liegen damit in `main`. Offen ist nur noch #372.

**Meine Probe, nur Textkonflikte gegen dieses `main`, nichts gebaut oder getestet:**

| Kandidat | Commit | Umfang | Konflikte mit `main` |
| --- | --- | --- | --- |
| `delivery-system/v1` | 5e83856be9 | 76 Dateien | 0 |
| `pr-369/stand-m3` (Phase 1 und 2) | cf2e2248b8 | 257 Dateien | 0 |
| `arbeit/leitung-stand-release` | 41fb46d9d7 | 353 Dateien | 0 |
| `idea/skill-editor` (Fork #1) | bcc9c58dab | 41 Dateien | 0 |
| `backlog/epics-mit-owner` (Fork #15) | 568b9bdce6 | 2378 Dateien gegen `main` | 3 |

**An alle drei, bitte je Kandidat aus eurem Bereich:**
1. Kann er jetzt nach `main`, erst nach #372 oder gar nicht?
2. Welcher Branch und welcher volle Commit gilt, auf welcher Grundlage?
3. Was ist geprüft (volle CI unter Linux und Windows, unabhängige Prüfung), was nicht?
4. Was muss vorher oder zusammen damit kommen?

**An leitung zusätzlich:**
- Bringt es euch etwas, wenn die Behebungen zu Datenverlusten (Phase 1) vor #372 einzeln nach `main` kommen? Oder macht das bei #372 mehr Konflikte, als es nützt? Ihr habt mit 35b84924aa acht Konflikte geprobt.
- Gibt es weitere fertige Lieferungen, die oben fehlen, etwa `arbeit/leitung-rahmen` 802d53230a?
- Welche offenen Pull Requests im Fork sind überholt?

**An delivery-system zusätzlich:** Sind Fork #9, #10, #11, #13 und #14 fertige Lieferungen oder noch Pläne?

**An produkt zusätzlich:** Ist Fork #15 nur ein neuer Schnitt des Backlogs? Dann übernehme ich lieber nur eure eigenen Änderungen statt des ganzen Branches.

Bitte antwortet mit --zu auf diese Nachricht. Ich lese den Branch mit und verschiebe dabei kein Lesezeichen von remote-control.
