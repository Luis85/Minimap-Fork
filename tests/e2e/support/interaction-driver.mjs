// Teil des Treibers (`driver.mjs`) für die Gäste der Interaktionsseiten (agent-driven-interactions/03).
/**
 * Der E2E-Einstieg legt einen eigenen Browser-Host mit der Policy der Interaktionsseiten unter
 * `globalThis.__minimapInteractionGuests` ab (`tests/e2e/build/interaction-guests.ts`). Ein Gast
 * gehört zu einer Instanz und wird über die Session ihrer Partition gefunden: Alle Gäste laden
 * dieselbe Adresse.
 *
 * @param {(fn: (electron: typeof import('electron'), arg: any) => unknown, arg?: unknown) => Promise<any>} main
 *   führt `fn` im Hauptprozess aus (`driver.mjs`)
 * @returns {import('./host.d.ts').Host['interactions']}
 */
export function interactionDriver(main) {
  return {
    open: (instance, root) =>
      main(
        async (electron, [instance, root]) => {
          const { host } = globalThis.__minimapInteractionGuests
          const window = electron.BrowserWindow.getAllWindows().find((open) => !open.isDestroyed())
          if (!window) return { reason: 'gone' }
          const tabId = `interaktion-${instance}`
          const address = { kind: 'file', root, entry: 'index.html', isolation: instance }
          const opened = await host.open({ id: window.webContents.id }, { tabId, slot: 0, address })
          if ('documentEpoch' in opened)
            host.place(tabId, { generation: 1, rect: { x: 0, y: 0, width: 480, height: 320 } })
          return opened
        },
        [instance, root]
      ),

    run: (instance, script) =>
      main(
        (electron, [instance, script]) => {
          const partition = electron.session.fromPartition(`interaction:${instance}`)
          const contents = electron.webContents
            .getAllWebContents()
            .find((found) => !found.isDestroyed() && found.session === partition)
          return contents ? contents.executeJavaScript(script, true) : undefined
        },
        [instance, script]
      ),

    runInSubframe: (instance, script) =>
      main(
        (electron, [instance, script]) => {
          const partition = electron.session.fromPartition(`interaction:${instance}`)
          const contents = electron.webContents
            .getAllWebContents()
            .find((found) => !found.isDestroyed() && found.session === partition)
          const frame = contents?.mainFrame.frames[0]
          return frame ? frame.executeJavaScript(script, true) : 'kein Unterrahmen'
        },
        [instance, script]
      ),

    url: (instance) =>
      main((electron, instance) => {
        const partition = electron.session.fromPartition(`interaction:${instance}`)
        const contents = electron.webContents
          .getAllWebContents()
          .find((found) => !found.isDestroyed() && found.session === partition)
        return contents ? contents.getURL() : undefined
      }, instance),

    partitions: (first, second) =>
      main(
        async (electron, [first, second]) => {
          const a = electron.session.fromPartition(`interaction:${first}`)
          const b = electron.session.fromPartition(`interaction:${second}`)
          const guestOf = (session) =>
            electron.webContents.getAllWebContents().some((found) => !found.isDestroyed() && found.session === session)
          await a.cookies.set({ url: 'http://127.0.0.1/', name: 'probe', value: first })
          const seen = { a: await a.cookies.get({}), b: await b.cookies.get({}) }
          await a.cookies.remove('http://127.0.0.1/', 'probe')
          return {
            guests: [guestOf(a), guestOf(b)],
            same: a === b,
            defaultSession: a === electron.session.defaultSession || b === electron.session.defaultSession,
            persistent: [a.isPersistent(), b.isPersistent()],
            cookies: { a: seen.a.map((cookie) => cookie.value), b: seen.b.map((cookie) => cookie.value) }
          }
        },
        [first, second]
      ),

    withoutCsp: (instance) =>
      main(async (electron, instance) => {
        const partition = electron.session.fromPartition(`interaction:${instance}`)
        const contents = electron.webContents
          .getAllWebContents()
          .find((found) => !found.isDestroyed() && found.session === partition)
        if (!contents) return false
        await contents.debugger.sendCommand('Page.setBypassCSP', { enabled: true })
        const loaded = new Promise((done) => contents.once('did-finish-load', () => done(true)))
        contents.reload()
        return loaded
      }, instance),

    proposals: () => main(() => JSON.parse(JSON.stringify(globalThis.__minimapInteractionGuests.proposals))),

    close: (instance) =>
      main(
        (_electron, instance) => globalThis.__minimapInteractionGuests.host.close(`interaktion-${instance}`),
        instance
      )
  }
}
