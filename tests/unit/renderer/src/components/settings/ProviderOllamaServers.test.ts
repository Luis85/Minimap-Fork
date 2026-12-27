import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { settings as settingsContract } from '@src/shared/contract/settings'
import type { StoredMcpServer } from '@src/shared/local-agent/mcp-servers'
import { settingDefaults } from '@src/shared/settings'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import ProviderOllamaServers from '@src/renderer/src/components/settings/ProviderOllamaServers.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useSettingsStore } from '@src/renderer/src/stores/settings'

const docs: StoredMcpServer = { name: 'docs', transport: { type: 'http', url: 'http://127.0.0.1:3000/mcp' } }
const token = { secret: '0b0e7a3c-6f0e-4d0b-9f43-2f6f1c1f0a11' }
const files: StoredMcpServer = { name: 'files', transport: { type: 'stdio', command: 'npx', args: ['-y', 'files'] } }

/** Zwei Server, die gleich aussehen: derselbe Name, Befehl und dieselbe Variable, aber ein anderer Wert. */
const withToken = (secret: string) => ({ ...files, transport: { ...files.transport, env: { TOKEN: { secret } } } }) as StoredMcpServer // prettier-ignore
const own = withToken(token.secret)
const foreign = withToken('5d0f2a51-94f1-4a55-8a35-0c9a1f0d7b22')

async function entry(
  options: { folder?: string; stored?: Partial<ReturnType<typeof settingDefaults>>; language?: 'de' | 'en' } = {}
) {
  const api = createFakeApi()
  api.answer(settingsContract.all, () => ({ ...settingDefaults(), ...options.stored }))
  const mounted = mountWithApp(ProviderOllamaServers, { api, language: options.language ?? 'de' })
  if (options.folder) useEnvironmentStore().environment = { name: 'demo', path: absolutePath(options.folder) }
  useSettingsStore().follow()
  await flushPromises()
  const rows = () =>
    mounted.wrapper.findAll('[data-setting^="ollama-server-"].settings-row').map((row) => ({
      name: row.get('.settings-row-label > span').text(),
      scope: row.get('.settings-row-scope').text(),
      summary: row.get('.summary').text()
    }))
  return { ...mounted, rows }
}

describe('Einstellungen › Anbieter › Ollama: MCP-Server (ollama-integration/11, G12, G23)', () => {
  it('nennt die Server dieses Ordners vor denen für alle Ordner, mit Geltung als Wort', async () => {
    const stored = { ollamaMcpServers: [docs], ollamaFolderMcpServers: { '/demo': [files], '/anders': [docs] } }
    const { wrapper, rows } = await entry({ folder: '/demo', stored })
    expect(wrapper.get('[data-setting="ollama-servers"]').text()).toContain('MCP-Server')
    expect(rows()).toEqual([
      { name: 'files', scope: 'Dieser Ordner', summary: 'npx -y files' },
      { name: 'docs', scope: 'Alle Ordner', summary: 'http://127.0.0.1:3000/mcp' }
    ])
  })

  it('fügt einen stdio-Server für diesen Ordner hinzu, Argumente je Zeile', async () => {
    const { wrapper, api } = await entry({ folder: '/demo' })
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('files')
    expect((wrapper.get('.server-scope').element as HTMLSelectElement).value).toBe('folder')
    await wrapper.get('.server-command').setValue('npx')
    await wrapper.get('.server-args').setValue('-y\nfiles')
    await wrapper.get('.server-env').setValue('TOKEN=abc')
    await wrapper.get('.save').trigger('click')
    expect(api.settings.saveServers).toHaveBeenCalledExactlyOnceWith({
      folder: { set: { ...files, transport: { ...files.transport, env: { TOKEN: 'abc' } } } }
    })
    await flushPromises()
    expect(wrapper.find('.server-form').exists()).toBe(false)
  })

  it.each([
    ['gelingt', { ok: true }],
    ['scheitert', { reason: 'unavailable' }]
  ] as const)('ein Speichern, das nach „Abbrechen“ %s, trifft nicht das nächste Formular', async (_case, answer) => {
    const { wrapper, api } = await entry({ folder: '/demo' })
    let finish = (): void => undefined
    api.answer(settingsContract.saveServers, () => new Promise((resolve) => (finish = () => resolve(answer))))
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('files')
    await wrapper.get('.server-command').setValue('npx')
    await wrapper.get('.save').trigger('click')
    await wrapper.get('.cancel').trigger('click')
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('docs')
    finish()
    await flushPromises()
    expect((wrapper.get('.server-name').element as HTMLInputElement).value).toBe('docs')
    expect(wrapper.find('.server-form').text()).not.toContain('Nicht gespeichert')
  })

  it('fügt einen HTTP-Server für alle Ordner hinzu; ohne Ordner gibt es keine Wahl der Geltung', async () => {
    const { wrapper, api } = await entry()
    await wrapper.get('.add-server').trigger('click')
    expect(wrapper.find('.server-scope').exists()).toBe(false)
    await wrapper.get('.server-name').setValue('docs')
    await wrapper.get('.server-type').setValue('http')
    expect(wrapper.find('.server-command').exists()).toBe(false)
    await wrapper.get('.server-url').setValue('http://127.0.0.1:3000/mcp')
    await wrapper.get('.save').trigger('click')
    expect(api.settings.saveServers).toHaveBeenCalledExactlyOnceWith({ all: { set: docs } })
  })

  it('ein ungültiger Eintrag oder ein vergebener Name schreibt nichts und sagt es als Wort', async () => {
    const { wrapper, api } = await entry({ stored: { ollamaMcpServers: [docs] } })
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('mit leer')
    await wrapper.get('.server-command').setValue('node')
    await wrapper.get('.save').trigger('click')
    const invalid = () => wrapper.findAll('[aria-invalid="true"]').map((field) => field.classes()[0])
    expect(wrapper.get('.server-form .state.error').text()).toBe('Name ungültig')
    expect(invalid()).toEqual(['server-name'])
    await wrapper.get('.server-name').setValue('docs')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('.server-form .state.error').text()).toBe('Name schon vergeben')
    expect(invalid()).toEqual(['server-name'])
    await wrapper.get('.server-name').setValue('neu')
    await wrapper.get('.server-env').setValue('OHNE_WERT')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('.server-form .state.error').text()).toBe('Variable ungültig')
    expect(invalid()).toEqual(['server-env'])
    await wrapper.get('.server-env').setValue('')
    await wrapper.get('.server-command').setValue('')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('.server-form .state.error').text()).toBe('Befehl ungültig')
    expect(invalid()).toEqual(['server-command'])
    await wrapper.get('.server-type').setValue('http')
    await wrapper.get('.server-url').setValue('ftp://a')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('.server-form .state.error').text()).toBe('Adresse ungültig')
    expect(invalid()).toEqual(['server-url'])
    expect(api.settings.saveServers).not.toHaveBeenCalled()
    await wrapper.get('.cancel').trigger('click')
    expect(wrapper.find('.server-form').exists()).toBe(false)
  })

  it('nennt den Fehler auch auf Englisch mit dem Feld', async () => {
    const { wrapper } = await entry({ language: 'en' })
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('x')
    await wrapper.get('.server-args').setValue('a'.repeat(5000))
    await wrapper.get('.server-command').setValue('node')
    await wrapper.get('.save').trigger('click')
    expect(wrapper.get('.server-form .state.error').text()).toBe('Invalid arguments')
    expect(wrapper.get('.server-args').attributes('aria-invalid')).toBe('true')
  })

  it('bearbeitet einen Server an seiner Stelle und verschiebt ihn mit der Geltung', async () => {
    const stored = { ollamaMcpServers: [docs, files] }
    const { wrapper, api } = await entry({ folder: '/demo', stored })
    await wrapper.findAll('.edit')[1]!.trigger('click')
    expect((wrapper.get('.server-command').element as HTMLInputElement).value).toBe('npx')
    await wrapper.get('.server-name').setValue('dateien')
    await wrapper.get('.save').trigger('click')
    expect(api.settings.saveServers).toHaveBeenLastCalledWith({
      all: { set: { ...files, name: 'dateien' }, replaces: 'files' }
    })
    // Der Hauptprozess meldet, was jetzt gilt.
    api.emit('settings.changed', { key: 'ollamaMcpServers', value: [docs, { ...files, name: 'dateien' }] })
    await flushPromises()
    await wrapper.findAll('.edit')[0]!.trigger('click')
    await wrapper.get('.server-scope').setValue('folder')
    await wrapper.get('.save').trigger('click')
    expect(api.settings.saveServers).toHaveBeenLastCalledWith({
      all: { remove: 'docs' },
      folder: { set: docs }
    })
  })

  it('entfernt einen Server', async () => {
    const { wrapper, api } = await entry({ stored: { ollamaMcpServers: [docs, files] } })
    await wrapper.findAll('.remove')[0]!.trigger('click')
    expect(api.settings.saveServers).toHaveBeenCalledExactlyOnceWith({ all: { remove: 'docs' } })
  })

  it('zeigt von einer Variable nur den Namen und behält sie über ihren Verweis (app-rahmen/133)', async () => {
    const secret = { ...files, transport: { ...files.transport, env: { TOKEN: token } } } as StoredMcpServer
    const { wrapper, api } = await entry({ stored: { ollamaMcpServers: [secret] } })
    await wrapper.get('.edit').trigger('click')
    expect((wrapper.get('.server-env').element as HTMLTextAreaElement).value).toBe('TOKEN')
    await wrapper.get('.save').trigger('click')
    expect(api.settings.saveServers).toHaveBeenLastCalledWith({ all: { set: secret, replaces: 'files' } })
  })

  it('hält das Formular offen und nennt den Grund, wenn es keinen Schlüsselbund gibt', async () => {
    const { wrapper, api } = await entry()
    api.settings.saveServers.mockResolvedValue({ reason: 'unavailable' })
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('files')
    await wrapper.get('.server-command').setValue('npx')
    await wrapper.get('.server-env').setValue('TOKEN=abc')
    await wrapper.get('.save').trigger('click')
    await flushPromises()
    expect(wrapper.get('.server-form .state.error').text()).toBe('Nicht gespeichert · Kein Schlüsselbund')
  })

  it('nennt den Namen vergeben, wenn der Hauptprozess dort einen Server kennt, den das Fenster nicht zeigt', async () => {
    const { wrapper, api } = await entry()
    api.settings.saveServers.mockResolvedValue({ reason: 'duplicate' })
    await wrapper.get('.add-server').trigger('click')
    await wrapper.get('.server-name').setValue('files')
    await wrapper.get('.server-command').setValue('npx')
    await wrapper.get('.save').trigger('click')
    await flushPromises()
    expect(wrapper.get('.server-form .state.error').text()).toBe('Name schon vergeben')
  })

  describe('Scheitert ein Verschieben auf halbem Weg', () => {
    const inFolder = { ...files, transport: { ...files.transport, env: { TOKEN: token } } } as StoredMcpServer
    /** „files“ kam bei „Alle Ordner“ an, im Ordner steht er noch. */
    async function halfMoved(env = 'TOKEN') {
      const stored = { ollamaMcpServers: [docs], ollamaFolderMcpServers: { '/demo': [inFolder] } }
      const { wrapper, api } = await entry({ folder: '/demo', stored })
      await wrapper.findAll('.edit')[0]!.trigger('click')
      await wrapper.get('.server-env').setValue(env)
      await wrapper.get('.server-scope').setValue('all')
      api.settings.saveServers.mockResolvedValueOnce({ reason: 'failed', written: inFolder })
      await wrapper.get('.save').trigger('click')
      api.emit('settings.changed', { key: 'ollamaMcpServers', value: [docs, inFolder] })
      await flushPromises()
      expect(wrapper.get('.server-form .state.error').text()).toBe('Nicht gespeichert')
      return { wrapper, api }
    }

    it.each([
      ['mit behaltenem Wert', 'TOKEN', { TOKEN: token }],
      ['mit neuem Wert', 'TOKEN=neu', { TOKEN: 'neu' }]
    ])('gelingt der zweite Versuch aus demselben Formular, %s', async (_case, text, env) => {
      const { wrapper, api } = await halfMoved(text)
      await wrapper.get('.save').trigger('click')
      expect(api.settings.saveServers).toHaveBeenLastCalledWith({
        all: { set: { ...files, transport: { ...files.transport, env } }, replaces: 'files' },
        folder: { remove: 'files' }
      })
      await flushPromises()
      expect(wrapper.find('.server-form').exists()).toBe(false)
    })

    it('und wählt der Nutzer wieder den alten Ort, geht der halb verschobene Server mit', async () => {
      const { wrapper, api } = await halfMoved()
      await wrapper.get('.server-scope').setValue('folder')
      await wrapper.get('.save').trigger('click')
      expect(api.settings.saveServers).toHaveBeenLastCalledWith({
        all: { remove: 'files' },
        folder: { set: inFolder, replaces: 'files' }
      })
    })

    it('ein anderer Server dieses Namens am neuen Ort bleibt ein vergebener Name', async () => {
      const { wrapper, api } = await halfMoved()
      api.emit('settings.changed', { key: 'ollamaMcpServers', value: [{ ...docs, name: 'files' }] })
      await flushPromises()
      await wrapper.get('.save').trigger('click')
      expect(api.settings.saveServers).toHaveBeenCalledTimes(1)
      expect(wrapper.get('.server-form .state.error').text()).toBe('Name schon vergeben')
    })

    it('auch einer mit gleichem Aufbau und anderem Wert', async () => {
      const { wrapper, api } = await halfMoved()
      api.emit('settings.changed', { key: 'ollamaMcpServers', value: [docs, foreign] })
      await flushPromises()
      await wrapper.get('.save').trigger('click')
      expect(api.settings.saveServers).toHaveBeenCalledTimes(1)
      expect(wrapper.get('.server-form .state.error').text()).toBe('Name schon vergeben')
    })

    it('und scheitert der zweite Versuch ganz, weiß das Formular noch vom ersten', async () => {
      const { wrapper, api } = await halfMoved()
      api.settings.saveServers.mockResolvedValueOnce({ reason: 'failed' })
      await wrapper.get('.server-name').setValue('dateien')
      for (let round = 0; round < 2; round += 1) {
        await wrapper.get('.save').trigger('click')
        await flushPromises()
        expect(api.settings.saveServers).toHaveBeenLastCalledWith({
          all: { set: { ...inFolder, name: 'dateien' }, replaces: 'files' },
          folder: { remove: 'files' }
        })
      }
    })
  })

  describe.each(['duplicate', 'failed', 'unavailable'] as const)(
    'Ein Verschieben, bei dem nichts geschrieben wurde (%s)',
    (reason) => {
      /** Der Ordner hat schon einen gleich aussehenden Server; das Fenster erfährt es erst mit der Antwort. */
      async function refusedMove() {
        const { wrapper, api } = await entry({ folder: '/demo', stored: { ollamaMcpServers: [own] } })
        await wrapper.get('.edit').trigger('click')
        await wrapper.get('.server-scope').setValue('folder')
        api.settings.saveServers.mockResolvedValueOnce({ reason })
        await wrapper.get('.save').trigger('click')
        api.emit('settings.changed', { key: 'ollamaFolderMcpServers', value: { '/demo': [foreign] } })
        await flushPromises()
        return { wrapper, api }
      }

      it('ein zweiter Klick ersetzt den fremden Server nicht', async () => {
        const { wrapper, api } = await refusedMove()
        await wrapper.get('.save').trigger('click')
        expect(api.settings.saveServers).toHaveBeenCalledTimes(1)
        expect(wrapper.get('.server-form .state.error').text()).toBe('Name schon vergeben')
      })

      it('und zurück am alten Ort entfernt das Speichern ihn nicht', async () => {
        const { wrapper, api } = await refusedMove()
        await wrapper.get('.server-scope').setValue('all')
        await wrapper.get('.save').trigger('click')
        expect(api.settings.saveServers).toHaveBeenLastCalledWith({ all: { set: own, replaces: 'files' } })
      })
    }
  )

  it('nennt unlesbare Listen und Klartext, der nicht umzog, als Wort', async () => {
    const { wrapper, api } = await entry({ folder: '/demo' })
    const words = () => wrapper.findAll('[data-setting="ollama-servers"] [role=status]').map((one) => one.text())
    expect(words()).toEqual([])
    const unreadable = [{ key: 'ollamaFolderMcpServers' as const, folder: '/demo' }]
    api.emit('settings.standingChanged', { unreadable, secrets: { reason: 'unavailable' } })
    await flushPromises()
    expect(words()).toEqual(['Nicht lesbar · Keine eigenen Server', 'Im Klartext · Kein Schlüsselbund'])
  })

  it('Englisch aus dem Katalog', async () => {
    const { wrapper } = await entry({ language: 'en', stored: { ollamaMcpServers: [docs] } })
    expect(wrapper.get('.add-server').text()).toBe('Add server')
    expect(wrapper.get('.remove').text()).toBe('Remove')
  })
})
