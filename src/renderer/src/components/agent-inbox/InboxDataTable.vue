<template>
  <table class="inbox-table">
    <slot />
  </table>
</template>
<style scoped>
.inbox-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-m);
}
.inbox-table :deep(:is(td, th)) {
  padding: 12px 8px;
  text-align: left;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
  max-width: 320px;
}
.inbox-table :deep(:is(th, small)) {
  font-size: var(--text-s);
  font-weight: 400;
  color: var(--muted);
}
.inbox-table :deep(small) {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.inbox-table :deep(button) {
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  font: inherit;
  padding: 6px 0;
  text-align: left;
}
.inbox-table :deep(tbody tr) {
  position: relative;
}
.inbox-table :deep(tbody button::after) {
  content: '';
  position: absolute;
  inset: 0;
}
.inbox-table :deep(tbody button:focus-visible) {
  outline: none;
}
.inbox-table :deep(tbody tr:hover),
.inbox-table :deep(tbody tr:has(:focus-visible)) {
  background: var(--hover);
}
.inbox-table :deep(tbody tr:has(:focus-visible)) {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
@container inbox (max-width:799px) {
  .inbox-table :deep(:is(td, th):nth-child(2)) {
    display: none;
  }
}
@container inbox (max-width:560px) {
  .inbox-table {
    table-layout: fixed;
  }
  .inbox-table :deep(:is(td, th):nth-child(3)) {
    display: none;
  }
}
</style>
