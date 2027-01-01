/** Ob ein Gerät einen Auftrag jetzt noch geben darf: unmittelbar bevor er etwas ändert. */
interface DeviceCall {
  signal: AbortSignal
  device?: { recheck(): unknown; current?: (() => boolean) | undefined } | undefined
}

export const stillAllowed = ({ signal, device }: DeviceCall): boolean =>
  !signal.aborted && !!device && !device.recheck() && device.current?.() !== false
