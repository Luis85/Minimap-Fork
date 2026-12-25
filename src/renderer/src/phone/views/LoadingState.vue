<script setup lang="ts">
/** Noch nichts da: Es lädt, oder der Rechner antwortet nicht. */
import { useConnection } from '../composables/use-connection'
import { useRemoteText } from '../composables/use-remote-text'

const { online } = useConnection()
const t = useRemoteText()
</script>

<template>
  <p class="empty" role="status">{{ online ? t.loading : t.notLoaded }}</p>
</template>
