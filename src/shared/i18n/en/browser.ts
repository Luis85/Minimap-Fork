import type { BrowserMessages } from '../de/browser'

/** Texts: see ../index.ts. Section `browser`: the Studio browser view (design-studio/09). */
export const browser: BrowserMessages = {
  heading: 'Studio',
  tabs: 'Tabs',
  newTab: 'New tab',
  closeTab: 'Close tab',
  limit: 'At most 8 tabs',
  untitled: 'New tab',
  back: 'Back',
  forward: 'Forward',
  reload: 'Reload',
  stop: 'Stop',
  address: 'Address',
  origin: {
    file: 'Local file',
    'local-server': 'Local server',
    external: 'External'
  },
  modes: 'Mode',
  mode: {
    browse: 'Browse',
    elements: 'Mark elements',
    area: 'Mark area'
  },
  leaveMode: 'Stop marking',
  loading: 'Loading',
  empty: {
    title: 'No tab open',
    open: 'Open prototype'
  },
  problem: {
    unreachable: 'Dev server not reachable',
    blocked: 'Address blocked',
    crashed: 'Browser tab was terminated',
    unavailable: 'Browser not available',
    failed: 'Page not loaded',
    retry: 'Try again',
    changeAddress: 'Change address'
  },
  frozen: 'Frozen page',
  newVersion: 'New version available',
  viewport: {
    label: 'Viewport',
    fit: 'Fit to area',
    desktop: 'Desktop',
    tablet: 'Tablet',
    mobile: 'Mobile',
    custom: 'Custom size',
    customEdit: 'Custom size …',
    size: (width: number, height: number) => `${width} × ${height}`,
    scaled: (percent: number) => `${percent} %`,
    fitted: 'fitted',
    dialog: {
      title: 'Custom size',
      unit: 'CSS pixels',
      width: 'Width (320–1920)',
      height: 'Height (320–1440)',
      outOfRange: 'Width 320–1920, height 320–1440',
      cancel: 'Cancel',
      apply: 'Apply'
    }
  }
}
