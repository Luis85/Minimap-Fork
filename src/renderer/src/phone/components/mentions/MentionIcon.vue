<script setup lang="ts">
/** Das Zeichen eines Eintrags aus Minimap, dasselbe wie in der Suche am Rechner, oder der eigenen Ansicht. */
import type { MentionKind } from '../../../../../shared/remote/mentions'
import { Eye } from '@lucide/vue'
import AppIcon from '../../../components/ui/AppIcon.vue'

defineProps<{ kind: MentionKind }>()
const ICONS = { session: 'app', ticket: 'ticket', feature: 'board', epic: 'layers', file: 'file' } as const
</script>

<template><Eye v-if="kind === 'view'" aria-hidden="true" /><AppIcon v-else :name="ICONS[kind]" /></template>
