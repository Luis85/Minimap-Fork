import { deviceFileConformance } from '@tests/devices/conformance'
import { memoryDeviceFile } from '@tests/fakes/devices'

deviceFileConformance('memoryDeviceFile', () => memoryDeviceFile())
