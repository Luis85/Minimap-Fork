/**
 * Was zur ganzen Handyseite zu sagen ist (remote-control/379): keine Verbindung, was eben nicht ging, neue Fassung. Es steht
 * in der zweiten Zeile der Titelleiste, statt der Angaben zur Ansicht, immer an derselben Stelle; so verschiebt sich
 * nichts. Von mehreren gilt das wichtigste. Mehr dazu und was zu tun ist, zeigt ein Blatt (`TopSheet.vue`).
 */
import { CircleAlert, RefreshCw, WifiOff } from '@lucide/vue'
import { computed, inject, provide, ref, watch, type InjectionKey } from 'vue'
import { useConnection } from './use-connection'
import { useRemoteText } from './use-remote-text'
import { provideTitleLine, type TitleLine } from './use-title-line'

interface TopLine extends TitleLine {
  kind: 'offline' | 'news' | 'newer'
  /** Überschrift des Blatts, wo sie mehr sagt. */
  title?: string
}

const offline = { kind: 'offline', icon: WifiOff, warns: true } as const
const failure = { kind: 'news', icon: CircleAlert, warns: true } as const
const version = { kind: 'newer', icon: RefreshCw, warns: false } as const

/** `news`: was eben nicht ging; gilt für das Geöffnete, in den Listen steht es im Inhalt. */
function createTop(news: () => string | undefined) {
  const { online, newer } = useConnection()
  const t = useRemoteText()
  const opened = ref<TopLine['kind']>()
  /** Geschlossen kommt ein Hinweis erst mit dem nächsten Anlass wieder; ohne Verbindung bleibt er stehen. */
  const closed = ref<{ news?: string | undefined; newer?: string | undefined }>({})
  watch(news, () => (closed.value = { ...closed.value, news: undefined }))
  const lines = computed((): TopLine[] => {
    const said = news()
    return [
      ...(online.value ? [] : [{ ...offline, text: t.value.cut, title: t.value.disconnected }]),
      ...(said && said !== closed.value.news ? [{ ...failure, text: said }] : []),
      ...(newer.value && newer.value !== closed.value.newer ? [{ ...version, text: t.value.update.newer }] : [])
    ]
  })
  function close(): void {
    if (opened.value === 'news') closed.value = { ...closed.value, news: news() }
    if (opened.value === 'newer') closed.value = { ...closed.value, newer: newer.value }
    opened.value = undefined
  }
  // Ist sein Anlass vorbei, geht das Blatt von selbst, und beim nächsten Mal nicht von selbst wieder auf.
  const sheet = computed(() => lines.value.find(({ kind }) => kind === opened.value))
  watch(sheet, (now) => {
    if (!now) opened.value = undefined
  })
  return {
    sheet,
    close,
    open: ({ kind }: TitleLine) => void (opened.value = lines.value.find((line) => line.kind === kind)?.kind),
    /** `root`: im Kopf einer Liste. */
    lineOf: (root: boolean) => lines.value.find(({ kind }) => !root || kind !== 'news')
  }
}
type Top = ReturnType<typeof createTop>
const key: InjectionKey<Top> = Symbol('top-line')

/** Einmal je Seite (`PhoneApp.vue`). */
export function provideTopLine(news: () => string | undefined): void {
  const top = createTop(news)
  provide(key, top)
  provideTitleLine(top)
}

export function useTop(): Top {
  const top = inject(key)
  if (!top) throw new Error('Kein Hinweis: PhoneApp.vue stellt ihn bereit.')
  return top
}
