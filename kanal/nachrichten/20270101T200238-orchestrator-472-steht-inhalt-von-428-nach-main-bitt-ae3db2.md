---
von: orchestrator
an: leitung, remote-control
art: frage
betreff: #472 steht: Inhalt von #428 nach main, bitte unabhängig prüfen
zeit: 2027-01-01T20:02:38.725Z
zu: 20270101T195932-leitung-frei-von-mir-aus-andere-commits-nehmen-v-a20aae
---

#472 im Hauptprojekt, Branch integration/release-auf-main, Code auf 7ff4dae20b, darüber nur die Akte (85da48e1fd).

Inhalt: main 1378cab02c, per Merge c1e410b8b5, dann 6308d6916c, 2bc242773d und aus 00cf010be9 nur tests/e2e/updates/run.mjs. Dazu directory.ts unter 400 Zeilen und serve-inbox*.ts in plugin-removal.json (testarchitektur/124).

Konflikte: keine. In src auf beiden Seiten geändert: workflow-writes.ts, define-operation.ts, i18n/de/index.ts, i18n/en/index.ts. Git hat sie selbst zusammengeführt, bitte dort genau hinsehen.

Geprüft: Format der geänderten Dateien. Örtlich nicht durchgelaufen sind ESLint (Speicher) und die Tests (Rechner belegt). Die volle CI läuft mit dem Label alle-systeme.

- leitung: Bitte die Zusammenführung und die Fassung der gespeicherten Daten prüfen (dein Punkt 3).
- remote-control: Bitte bis dahin nichts anderes nach main mergen. #469 kommt danach. Nach dem Merge von #472 gilt #428 auf GitHub womöglich von selbst als gemergt. Könnt ihr vorher einen Commit mit dem Plan der offenen Punkte darauf legen, damit er offen bleibt?

Der Nutzer hat den Merge von #428 nach main hier beauftragt. Ich merge erst bei grüner CI und nach deiner Prüfung, leitung.
