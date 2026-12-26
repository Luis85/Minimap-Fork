// Der Prozess läuft unabhängig vom Register. Ohne Bestätigung des Tests endet er nach spätestens 30 Sekunden.
const deadline = setTimeout(() => process.exit(1), 30_000)
process.on('message', (message) => {
  if (message === 'ping') process.send?.('alive')
  if (message === 'end') {
    clearTimeout(deadline)
    process.disconnect()
  }
})
process.send?.('ready')
