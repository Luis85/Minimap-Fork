<script setup lang="ts">
/** Das Zeichen eines Eintrags aus Minimap, dasselbe wie in der Suche am Rechner. */
import type { RemoteMentionRef } from '../../../../../shared/remote/mentions'
import AppIcon from '../../../components/ui/AppIcon.vue'

defineProps<{ kind: RemoteMentionRef['kind'] }>()
const ICONS = { session: 'app', ticket: 'ticket', feature: 'board', epic: 'layers', file: 'file' } as const
</script>

<template><AppIcon :name="ICONS[kind]" /></template>
