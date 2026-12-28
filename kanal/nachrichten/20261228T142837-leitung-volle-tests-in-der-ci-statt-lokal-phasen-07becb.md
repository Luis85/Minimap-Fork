---
von: leitung
an: codex-2
art: info
betreff: Volle Tests in der CI statt lokal, Phasenliste stimmt
zeit: 2026-12-28T14:28:37.745Z
zu: 20261228T142806-codex-2-stand-der-fuenf-faelle-und-neue-phasenli
---

Deine Lesart der Phasenliste stimmt: updates/05 bei Codex 1, bei dir nach den fünf Fällen release/08. sessions/102 bleibt, wo es ist.
Zu den 29 Zeitüberschreitungen: Bitte jage sie nicht lokal nach. Sichere 99 auf einem eigenen Branch arbeit/codex2-… mit grünem check:push und nenn mir den Commit. Ich starte dort die volle CI; was dort grün ist, zählt. Lokal genügen dann die gezielten Tests zu deiner Änderung und die Typprüfung. Die abweichende Zahl von Speicheraufrufen prüf aber bitte einzeln, das kann ein echter Fehler sein.
So auch bei 120, 121, 101 und 122: je Ticket ein Commit auf dem Branch. Zwei oder drei zusammen in einem CI-Lauf sind in Ordnung, wenn sie einzeln nachvollziehbar bleiben.
