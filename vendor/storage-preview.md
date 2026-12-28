# Experimental all-backend storage preview

This version connects to AtomicServer with an app key, which the person makes in
the widget and approves in Atomic. It also returns folder listings from
AtomicServer, OneDrive and NextGraph in the shape Sync expects, so a fresh
browser downloads what was saved before.

The widget shows provider icons. The NextGraph wallet server defaults to
https://nextgraph.net. The same selected origin receives wallet consent and SDK
requests. The choice survives the iframe handoff and the guest-export flow.

- core: `remotestoragejs-2.0.0-beta.10-pondersource.12.tgz`; SHA-256
  `393d6c9d05e578fbb1061d2c36abcb7c3a74a72432a97161c902861c30bbd91c`; source
  `4c1bd158596751ce2335316b345a992761a80cbe`
  (Ponder Source's `distribution` branch).
- widget: `remotestorage-widget-1.8.2-pondersource.6-atomic.1.tgz`; SHA-256
  `b2ce6dcd8c7a6df99ea455c4a58a084df7de228d4900085f67188b4dc1ae7289`; source
  `e3df8921fb560a9855b9f72fc51ece9eede51825`.

Archives include source and artifact provenance. Existing document formats,
licenses, scope modules and durable recovery are retained. Real wallet/broker,
two-device/offline and signed-in OneDrive acceptance remain separate.
These are experimental fork builds and are not published to npm.

The wallet form remains visible after the mobile provider list collapses.
