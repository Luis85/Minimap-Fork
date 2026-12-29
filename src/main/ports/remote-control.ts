import type {
  RemoteAction,
  RemoteDetails,
  RemoteHistory,
  RemoteOffer,
  RemoteProject,
  RemoteReceipt,
  RemoteRow,
  RemoteStart,
  RemoteStarted,
  RemoteView
} from '../../shared/remote'
import type { DeviceRights } from '../../shared/agent-api/devices'
import type { Logger } from './logger'
import type { RemotePullAnswer, RemotePullList, RemotePullSessions } from '../../shared/remote/pulls'
import type { RemoteGrant, RemoteGrantDecision, RemoteGrantRefusal } from '../../shared/remote/grants'
import type { WriteFailure } from './write-failure'

/**
 * Vorgang der Fehlversuche, die keine Einladung beenden und deren Menge offen ist: bei offener Einladung ohne Code oder
 * bei zu vielen Geräten, und jeder ohne offene Einladung (je Absender gedrosselt, aber für beliebig viele Absender). Das
 * Protokoll führt sie in einer eigenen Datei: Eine Flut verdrängte sonst alle übrigen Zeilen (agenten-zugriff/58).
 */
export const UNLIMITED_ATTEMPT = 'remote-control.pairing.unlimited'

/** Neue Sessions vom Handy (remote-control/10). Das Recht dazu prüft der Server je Gerät, alles andere der Hauptprozess. */
export interface RemoteStarts {
  projects(): RemoteProject[] | Promise<RemoteProject[]>
  /** Ohne offenes Projekt mit dieser Kennung nichts. */
  offer(project: string): Promise<RemoteOffer | undefined>
  start(input: RemoteStart, authorized: () => boolean): Promise<RemoteStarted>
}
/** Die Pull Requests der offenen Projekte (remote-control/12). Nur Lesen: Einen Weg zum Ändern gibt es nicht. */
export interface RemotePulls {
  /** Ob eine Erweiterung sie anbietet; ohne sie gibt es den Bereich auf dem Handy nicht. */
  available(): boolean
  list(): Promise<RemotePullList>
  /** Ohne diesen Pull Request in einem offenen Projekt nichts. */
  read(id: string): Promise<RemotePullAnswer | undefined>
  /** Seine laufenden Sessions; `startIn` nimmt der Server Geräten ohne das Recht zu starten. */
  sessions(id: string): Promise<RemotePullSessions | undefined>
}
/** Bitten um eine Freigabe aus den offenen Projekten (checks/11); das Recht dazu prüft das Tor bei jedem Aufruf. */
export interface RemoteGrants {
  list(): Promise<RemoteGrant[]>
  decide(
    decision: RemoteGrantDecision,
    authorized: () => boolean
  ): Promise<{ value: true } | { reason: RemoteGrantRefusal }>
}
/** Nur im Speicher eines Profils. Kein Token und kein Auftragstext. */
export interface CommandReceipt {
  fingerprint: string
  result?: RemoteReceipt | 'expired'
}
export interface RemoteChat {
  receipts?: Map<string, CommandReceipt>
  withToken(token: string): RemoteChat
  /** Bereits vom Server abgewiesen. Das Tor protokolliert den Versuch ohne Ausführung. */
  refused(input: RemoteStart | RemoteAction): Promise<void>
  id: string
  current(): boolean
  list(): Promise<RemoteRow[]>
  read(id: string): Promise<RemoteView | undefined>
  /** Der Verlauf vor dem Eintrag `before`, für Sessions, die das Handy nur liest. */
  earlier(id: string, before: number): Promise<RemoteHistory | undefined>
  /** Nur der Server erhält die Ablaufmeldung eines vorgemerkten Chat-Auftrags (E336). */
  send(
    id: string,
    prompt: string,
    sequence: number,
    authorized?: () => boolean,
    expired?: () => void
  ): Promise<RemoteReceipt>
  act(input: RemoteAction, authorized: () => boolean): Promise<RemoteReceipt>
  starts: RemoteStarts
  pulls: RemotePulls
  grants: RemoteGrants
  watch(id: string, changed: () => void, ended?: () => void): { dispose(): void }
}
/** Ein Gerät, das der Rechner an seinem Token erkennt, mit den Rechten von jetzt. */
export interface PairedDevice extends DeviceRights {
  readonly id: string
}
/**
 * Die gekoppelten Geräte, wie der Server sie braucht (agenten-zugriff/59). Den Bestand führt der Kern
 * (`src/main/agent-api/paired-devices.ts`); der Server erkennt daraus Aufrufer und koppelt, er verwaltet nicht.
 */
export interface PairedDevices {
  /** Das Gerät zu diesem Token; ein widerrufenes, abgelaufenes oder fremdes Token ergibt nichts. */
  recognize(token: string): PairedDevice | undefined
  /** Ist mindestens eines gekoppelt, und passt noch eines dazu? */
  any(): boolean
  full(): boolean
  /** Koppelt ein neues Gerät ohne Rechte; das Token kommt nur hier, einmal. */
  pair(name: string): Promise<{ token: string } | { reason: 'full' | 'not-saved' }>
  /** Meldet jede Änderung an Kopplungen und Rechten, sobald sie gilt; zurück kommt das Abmelden. */
  onChange(listener: () => void): () => void
}

/** Ein Zertifikat, das der Server vorzeigen will. */
export interface PresentedCertificate {
  readonly fingerprint: string
  /** Hinterlegt als `cert.pem`, nicht von Minimap erzeugt. */
  readonly custom: boolean
  /** Nur wenn Minimap es eben erzeugt hat, weil dieses abgelaufen war oder zur Adresse nicht passte. */
  readonly replaces?: string
  /**
   * Nur bei einem eben erzeugten: legt es im Ordner des Kontos ab. Erst danach liegt es beim
   * nächsten Einschalten wieder vor; darum ruft der Kern es, bevor er das Zertifikat als bekannt merkt.
   */
  keep?(): Promise<{ ok: true } | WriteFailure>
}
/**
 * Ob der Server mit einem Zertifikat starten darf (agenten-zugriff/63); den bekannten Fingerabdruck führt der Kern
 * (`src/main/agent-api/remote-certificate.ts`). `certificate-changed`: erst, wenn der Besitzer es am Fenster bestätigt.
 * `certificate-not-saved`: Es ließ sich nicht festhalten, `certificate`: Es ließ sich nicht ablegen; er startet nicht.
 */
export interface CertificateTrust {
  check(
    presented: PresentedCertificate
  ): Promise<{ ok: true } | { reason: 'certificate' | 'certificate-changed' | 'certificate-not-saved' }>
}

/** Wie die Kennung des Profils entsteht, aus der Seite und alter Bestand ihren Prüfwert bilden. */
export const remoteProfileId = (profile: string): string => 'minimap-app:' + profile

export interface RemoteShare {
  url: string
  code: string
  details(): RemoteDetails
  invite(): void
  /** Beendet den Server und eine offene Einladung; `forgotten`: weil der Nutzer alle Geräte entfernt hat. */
  dispose(cause?: 'forgotten'): void
}

/**
 * Beginnt die Freigabe. `log` nennt Fehlversuche beim Koppeln und das Ende jeder Einladung, nie den Code.
 * `unbuilt`: Die Handyseite fehlt in dieser Installation.
 */
export type RemoteControl = (
  chat: RemoteChat,
  devices: PairedDevices,
  certificate: CertificateTrust,
  log: Pick<Logger, 'info' | 'warn' | 'error'>
) => Promise<
  RemoteShare | { reason: 'certificate' | 'certificate-changed' | 'certificate-not-saved' | 'network' | 'unbuilt' }
>
