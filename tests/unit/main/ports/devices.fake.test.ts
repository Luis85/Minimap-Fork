import { certificateFileConformance } from '@tests/devices/certificate-conformance'
import { deviceFileConformance } from '@tests/devices/conformance'
import { memoryCertificateFile } from '@tests/fakes/certificate-file'
import { memoryDeviceFile } from '@tests/fakes/devices'

deviceFileConformance('memoryDeviceFile', () => memoryDeviceFile())
certificateFileConformance('memoryCertificateFile', () => memoryCertificateFile())
