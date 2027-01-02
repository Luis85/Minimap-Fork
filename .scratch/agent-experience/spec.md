---
title: "Agent Experience"
description: "Wie verständlich und sparsam Agenten über MCP und CLI mit Minimap arbeiten."
epic: "experiences"
---

# Agent Experience

Für Menschen ist das Eingabefeld die wichtigste Oberfläche, für Agenten sind es CLI und MCP. Agenten sollen sich dort ohne Vorwissen und ohne großen Tokenverbrauch zurechtfinden.

Dieser Bereich bleibt dauerhaft offen: Er endet nicht mit dem letzten Ticket. Jede Verbesserung ist ein eigenes, abschließbares Ticket.

## Abgrenzung

- [Rechte und Werkzeuge der Agenten](../agentenrechte/spec.md) entscheidet, was ein Agent darf und welche Werkzeuge er hat.
- [Agenten-Zugriff](../agenten-zugriff/spec.md) besitzt Katalog, MCP und CLI als Schnittstelle.
- Hier geht es darum, wie gut und sparsam Agenten damit zurechtkommen.

## Woran man eine Verbesserung erkennt

An den Zahlen aus [01](issues/01-bedienbarkeit-fuer-agenten-messen.md): gelöste Aufgaben, Tokens, Zahl der Aufrufe, Fehlgriffe und Dauer. Bis es sie gibt, zählen die Größen von Werkzeugliste, Beschreibungen und Antworten.

## Reihenfolge

Zuerst [03](issues/03-katalogsuche-antwortet-knapp.md), vorgezogen und für 0.1.2 vorgesehen. Dann [01](issues/01-bedienbarkeit-fuer-agenten-messen.md) nach 0.1.0, zusammen mit agentenrechte/01. Danach [02](issues/02-werkzeuge-fuer-agenten-verstaendlich-und-sparsam.md), nach der Messung in kleinere Tickets geteilt. Läufe mit einem Modell brauchen ein eigenes Ja des Nutzers.

## Tickets

Umgezogen am 01.01.2027: 01 war remote-control/457, 02 war remote-control/458, 03 war remote-control/460.
