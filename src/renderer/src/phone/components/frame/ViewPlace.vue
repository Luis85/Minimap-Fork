<script setup lang="ts">
/** Eine geöffnete Ansicht an ihrer Stelle im Verlauf: Was in ihr rollt, steht beim Wiederkommen, wo es stand. */
import { provideScrollPlace, type AtEnd, type ScrollPlace } from '../../composables/use-kept-scroll'

const props = defineProps<{ place: ScrollPlace; atEnd: AtEnd }>()
defineSlots<{ default(): unknown }>()
provideScrollPlace(props.place, props.atEnd)
</script>

<template><slot /></template>
