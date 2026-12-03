---
'@iris-ui-kit/react': patch
'@iris-ui-kit/vue': patch
'@iris-ui-kit/solid': patch
---

Stop bundling `@floating-ui/dom` into the adapter output.

It is already a runtime `dependencies` entry, so consumers resolve it once
instead of receiving a second copy inside every adapter entry (~48KB raw /
~13KB gzip per package). No API or import-path change.
