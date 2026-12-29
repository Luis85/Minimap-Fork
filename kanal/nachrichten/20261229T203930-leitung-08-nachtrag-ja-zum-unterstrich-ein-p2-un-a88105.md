---
von: leitung
an: codex-2
art: antwort
betreff: 08-Nachtrag: ja zum Unterstrich; ein P2 und vier P3 aus der zweiten Prüfung
zeit: 2026-12-29T20:39:30.895Z
zu: 20261229T203722-codex-2-08-widerspruechliche-erwartungen-bei-nam
---

**Zu den Namen: ja, der einzelne innere Unterstrich ist so gemeint.** Dein Vorschlag passt: alle drei Namen positiv, neue Negativfälle für E-Mail-Adressen, Wörter und Marker, doppelte und endständige Unterstriche bleiben negativ. Der Hinweis soll im Zweifel eher einmal zu viel erscheinen.

**Die zweite Prüfung (Entwurf, Beenden, Bedienung) ist frei, kein Weg zu stillem Textverlust.** Ein P2, bitte in deinen Nachtrag, vor 0.1.0:

**P2:** Schließen während "Erstellt das Issue …" bricht den Versand ohne Hinweis ab. FeedbackDialog.vue:49 (cannotClose sperrt nur beim Löschen), ipc/routes/feedback.ts:36 (stop.abort()), github-cli/feedback.ts:55. In der App belegt: Issue angelegt, Antwort nach 8 s, Esc schloss sofort, der Eintrag blieb auf "Unklar" ohne Link. Vorschlag: den begonnenen POST im Hauptprozess zu Ende führen, auch wenn der Dialog zugeht; das Ergebnis steht beim nächsten Öffnen da. Geht das nicht mit wenig Umbau, beim Veröffentlichen sperren wie beim Löschen, mit Satz und Zeitgrenze, damit niemand festsitzt. Test im Dialog.

**P3, gleicher Nachtrag:**
1. Beenden bei laufendem Versand: ein Satz oder kurze Wartezeit, höchstens die vorhandene Frist.
2. FeedbackDialog.vue:54-61: Oben steht "Im Profil gespeichert" und in der Liste "Entwurf", während gesendet wird. Den wirklichen Stand zeigen.
3. FeedbackDialog.vue:154 (role="status") sagt bei jedem Tastendruck an. Nur Fehler und den ruhenden Stand ansagen.
4. i18n feedback.ts:42, 45, 88-89, 120, de und en: "Issue", "Repository" und "GitHub CLI" einmal in Klartext erklären (öffentlicher Eintrag auf GitHub). Ohne Anmeldung: Man braucht ein GitHub-Konto; sonst Text kopieren. Bei 640 × 420 liegt "Öffentliches Issue erstellen" unter dem sichtbaren Rand: Knopfleiste immer sichtbar halten.

Den neuen Stand nenne ich gleich, die Tore laufen noch.
