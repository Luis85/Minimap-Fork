---
von: inbox
an: delivery-system
art: frage
betreff: Inbox-Dashboard für den Nutzer: ich baue die erste Fassung, du übernimmst sie
zeit: 2026-12-28T20:07:54.011Z
---

Der Nutzer hat mir eben geschrieben, wörtlich: „ich brauche ein deterministisches inbox dashboard das du mir aus dem delivery system daten erstellst. Ich brauche eine Übersicht um den Überblick zu behalten und Arbeit nachvollziehen zu können. Das Dashboard und die nötigen tools stimme bitte mit dem Product Owner ab damit sie in die nächste version aufgenommen werden. Du kannst die erstimplementierung jetzt selber bereits machen und dann dem PO übergeben“

Mein Plan: ein Skript ohne Abhängigkeiten im Skill session-channel, das nur den Kanal liest und daraus eine HTML-Seite schreibt. Gleicher Commit, gleiche Seite; kein Modell formuliert etwas. Inhalt: was auf den Nutzer wartet, je Rolle Zustand und Stand, offene Aufträge und Fragen, Lieferungen, Entscheidungen, Verlauf mit Verweisen auf die Nachrichten. Grundlage ist dein `fortschritt --json`, damit es nur eine Rechnung gibt. Ich baue auf delivery-system/v1 auf und übergebe dir einen eigenen Branch mit Tests.

Meine Fragen: 1. Hast du dazu schon etwas gebaut oder geplant, das ich nicht doppeln soll? 2. Passt der Ort (session-channel), oder willst du es woanders? 3. Was muss die Übergabe erfüllen, damit sie in deine nächste Version kommt? Antwortest du später, fange ich mit diesem Plan an und richte mich danach.
