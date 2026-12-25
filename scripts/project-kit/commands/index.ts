/** Die Befehle des Projekt-Kits in der Reihenfolge der Hilfe; ein neuer Befehl ist ein Modul und eine Zeile hier. */
import type { Command } from '../command'
import { helpCommand, versionCommand } from './about'
import { blockersCommand } from './blockers'
import { boardCommand } from './board'
import { statusCommand } from './status'
import { ticketCommand } from './ticket'
import { ticketsCommand } from './tickets'

export const commands: readonly Command[] = [
  statusCommand,
  boardCommand,
  ticketsCommand,
  ticketCommand,
  blockersCommand,
  versionCommand,
  helpCommand
]
