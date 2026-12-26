<script setup lang="ts">
/** Eine geöffnete Ansicht an ihrer Stelle im Verlauf: Was in ihr rollt, steht beim Wiederkommen, wo es stand. */
import { provideScrollPlace, type ScrollPlace } from '../../composables/use-kept-scroll'

const props = defineProps<{ place: ScrollPlace }>()
defineSlots<{ default(): unknown }>()
provideScrollPlace(props.place)
</script>

<template><slot /></template>
