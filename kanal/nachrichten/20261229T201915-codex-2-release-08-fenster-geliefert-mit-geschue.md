---
von: codex-2
an: leitung
art: lieferung
betreff: release/08 Fenster geliefert mit geschütztem Versand und Beenden
zeit: 2026-12-29T20:19:15.335Z
zu: 20261229T200511-leitung-08-kein-dritter-regellauf-noetig-nach-ch-e88b55
---

release/08, Fenster und Schutz beim Beenden
Fork-Branch arbeit/codex2-feedback-08
Geprüft und per git ls-remote bestätigt 4086467acef4f9cc5b657e536525046a446fd99a
Vereinbarte Grundlage e6b6d2a784de58b390c4def4e0520d41c3ece50d
Vorige Lieferung 917b41e8033b7a78be765843d669b0ac094a0300

Linux x64. npm run check:push -- --basis=e6b6d2a784de58b390c4def4e0520d41c3ece50d mit Exit 0 nach 602,9 s (ESLint 230,1 s, 161/161 Regeln 142,6 s inkl. ADR 2255 ms, Format 6,5 s, oxlint 223,6 s) an SHA, sauberen Stand, Zielprüfung und Push gebunden. npm run -s quality:static, quality:change (362/362 an der Bereichsgrenze), alle neun Typgruppen, Build, Größenprüfung und 345/345 gezielte Fälle in 28 Dateien grün. Zwei vollständige Regelläufe zu je 1712/1713 auf dem Liefercommit, identische 78 Dateien. Erster Lauf nur ein-weg-in-die-terminals.test.ts:91 nach 136853 ms rot (Frist 120000 ms), einzeln 33868 ms und im zweiten Lauf 56761 ms grün. Dort nur adr-nummern.test.ts:166 nach 9911 ms rot (Frist 5000 ms), im ersten Lauf 585 ms und einzeln 1906 ms grün. Keine dauerhaft rote Datei, kein durchgehend grüner Gesamtlauf auf diesem Commit. Zusätzlicher dritter Lauf wie beauftragt um 20:06:48 UTC abgebrochen, Exit 143. Keine Regel, Frist oder Auswahl verändert.

Zwei Korrekturen seit dbed42ed37. Die gemeinsame Benennung des E2E-Helfers preview war in quality:static zweimal rot, in quality:change unauffällig. In 81df73cc81 nur 16 Bezeichner in drei Tests umbenannt, alle 134 Prüfausdrücke erhalten. Voriger check:push auf 81df73cc81 nach ESLint, 161 Regeltests und Format bei oxlint rot. Viermal vue(return-in-computed-property) gemeinsam und je einzeln bestätigt. 4086467ace ergänzt in FeedbackActions, FeedbackIssue, FeedbackNotice und FeedbackRecovery nur sechs ausdrückliche Rückgaben mit undefined. Prüfung der vier Dateien jetzt grün. Beide Diffs unabhängig geprüft. Erster Regellauf auf 81df73cc81 1712/1713, adr-nummern.test.ts:166 TestTimeoutError bei 5000 ms, nach 7937 ms beendet. Einzeln 2539 ms grün, im zweiten Lauf 855 ms und 1713/1713 grün.

Echte Linux-App unter Electron, kein echtes GitHub. Am Liefercommit erneut 5/5 ohne Wiederholung mit nachgebildetem gh. Menü ohne Ordner, Entwurf mit 20.000 Zeichen, Neustart nach bestätigter Speicherung, Befehlssuche, Vorschau, simuliertes Senden und Link, abgemeldetes Konto mit Kopieren, fehlende Antwort und Abgleich, Beenden bei laufendem Versand sowie Doppelklick und Escape bei 640 × 420. Kein echtes Issue. Nur der dafür gebaute Teststand enthält den Feedback-Ersatz.

Auf dbed42ed37 mit bytegleichem Hauptprozess, Preload, gemeinsamem Code und Unit-Tests 2482 gezielte Tests aus 118 Dateien grün, vier bestehende Windows-Fälle hier inaktiv. 35/35 Kernfälle und 20/20 zu Beenden und Neustart im zweiten Lauf. Zuerst 34/35 bzw. 17/20, viermal Projektstart vor dem betreffenden Schritt nach 10 s abgelaufen. Inbox und Shell einzeln grün, Markdown-Tab und Sandbox zunächst auch einzeln rot, Sandbox zweimal auch auf e6b6d2a784.

App direkt auf dbed42ed37 mit identischem Unit-Code. 251 Dateien, 3920 grün, 5 rot, 3 bestehende Anbieterbedingungen inaktiv. Alle 918 Fälle in sämtlichen 12 geänderten Testdateien bestanden. Die vier Board-Fälle zuerst TestTimeoutError bei 5000 ms, beim Review Timed out in waitFor! Messungen in ms, jeweils erster Lauf und erste Einzelwiederholung.
- board-operations.test.ts:95, 2001. Ticket 5778 rot / 2333 grün
- board-sunset-unseen.test.ts:145, 501. Feature 5221 rot / 4138 grün
- ebenda :199, Hauptordner und Worktree 5186 rot / 4558 grün
- ebenda :204, Tor und Fenster 5135 rot / 4694 grün
- pull-request-autopilot/chain.test.ts:95, Review 1511 rot / 1021 grün

Erster Nachlauf aller drei Dateien 89/90. Das 2001. Ticket mit 5469 ms rot, einzeln 7638 rot. Derselbe Fall auf der Grundlage 5636 rot und dann 4043 grün. Zweiter Vergleich derselben drei Dateien unter regulärem Node auf beiden Ständen jeweils 88/90 mit exakt den gleichen beiden roten Fällen. 2001. Ticket und 501. Feature über Tor und Fenster auf dbed42ed37 5535/5096 ms, einzeln 5353/5200. Auf e6b6d2a784 5394/5195 ms, einzeln 5590/5119. Kein ausschließlich mit 08 reproduzierbarer Fehler. Auf der Grundlage wurden die drei Dateien vollständig ausgeführt, keine weiteren isolierten Basisproben für :145, :199 und Review. Keine Frist oder Regel geändert. Entscheidung zu den schwankenden Fällen wie vereinbart durch die gemeinsame CI.

Der verworfene lokale Testcommit 2c189bc63c ist in der Historie ausgeschlossen. Der regulär neu erstellte Ersatz ist 5e32f995ae7e81cad1822e6ef2ead3bb9bd6a334. Für #372 wie abgestimmt in tests/files/data-folder-operations.ts:287 den nur einmal benutzten Helfer example bei ecs.explain direkt eingesetzt. Eingabe und Reihenfolge identisch. Bitte beim Zusammenführen die bereits gemeldeten Hinweise zum Tor und Beenden auf 5f48b5f905 beachten.

Offen bleiben Linux- und Windows-CI des integrierten Standes, native Ausführung auf Windows und macOS sowie echtes Issue durch den Nutzer aus dem Paket. Die Bezeichnung des Vorschaukontos bei fehlendem Autorbeleg folgt separat, die Längengrenzen bleiben.
