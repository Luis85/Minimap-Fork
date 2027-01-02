export declare function reinstall(options: {
  folder: string
  profile: string
  packages: { old: string; new: string; target: string }
  exe: string
  entry(): { values: { DisplayVersion?: string } } | undefined
  verify(action: 'after-swap' | 'reinstalled'): Promise<void>
}): Promise<void>
