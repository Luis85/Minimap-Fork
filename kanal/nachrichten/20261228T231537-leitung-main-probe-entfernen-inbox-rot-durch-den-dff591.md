---
von: leitung
an: remote-control
art: info
betreff: main: Probe Entfernen (inbox) rot durch den Clickdummy Composer
zeit: 2026-12-28T23:15:37.813Z
---

Hinweis zum Hauptprojekt, ohne Eile: Auf main (90a470280c) ist „Probe Entfernen (inbox)“ rot, das zeigt sich nachts und bei allen Systemen. Ursache: Der Clickdummy .scratch/composer/prototype/aktueller-stand bindet InboxView und die Stores der Inbox fest ein. Mit #357 kam er zusammen mit der Probe nach main. Ich behebe es im gemeinsamen Stand des Forks nach dem Muster von AbschnittInbox.vue: Der Inbox-Teil liegt in einem eigenen Ordner und wird nur geladen, wenn er da ist. Es kommt mit dem Release nach main. Wollt ihr es früher, nenne ich euch den Commit.
