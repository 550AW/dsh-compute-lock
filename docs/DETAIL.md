# dsh-compute-lock

Repository: https://github.com/550AW/dsh-compute-lock · Version: 1.0.1

![The compute load lock covering the whole workspace](preview.svg)

## Releasing the lock

The overlay intercepts pointer events and active keyboard input until it is
released. Three ways out, none of them shown on screen:

- **Hotkey** — `Ctrl+Alt+B` toggles the lock, also while it is up.
- **Passphrase** — type `letmeout`; the characters are swallowed, so nothing appears anywhere.
- **Reload** — `F5`, or `Ctrl+R` / `Cmd+R` (or reloading from the browser) releases it, because the lock is deliberately not persisted. `Ctrl+Alt+R` is swallowed like any other combination with Alt held.

`Esc` is **not** one of them: while the lock is up, every other key is
consumed. The sidebar footer button toggles the same state, but while the lock
is up the scrim covers it — during the lock, the only way out is the hotkey,
the passphrase, or a reload.

## Localisation

The two surfaces are localised through the Client locale service. The
dictionaries in `client.js` cover English (`en`), Simplified Chinese (`zh`) and
Traditional Chinese (`zh-Hant`); the plugin also mirrors every locale id in the
running Client snapshot — currently nine: `en`, `zh`, `zh-Hant`, `ja`, `es`,
`fr`, `de`, `ru`, `pt`. Lookup order is exact locale → base language
(`zh-Hant` → `zh`) → `en`, then the built-in fallback dictionary (a `zh-Hant`
variant such as `zh-TW` / `zh-HK` reads the Traditional Chinese copy, any other
`zh-*` reads Simplified Chinese, everything else reads English). The
`locale/*.json` files only hold plugin-page copy for English and Simplified
Chinese.

## Known limitations

- **ETA freeze** — the lock is a display-only simulation. After roughly 702
  seconds it sits at step 12/12, the remaining time stays at `00:06` and the
  progress bar stays at `99%`, while the elapsed clock keeps counting.
- **Fallback runtime version** — the runtime version in the ID strip reads
  `window.__DSH_BOOT__.release.version`; if a host provides neither that nor
  `DSH_CLIENT_VERSION`, the display falls back to the hardcoded string `0.2.2`.
  It is a display fallback only and does not affect behaviour.
- **No Esc** — `Esc` does not release the lock.
- **No telemetry** — gauges and log lines are deterministic filler driven by
  elapsed time; nothing about the machine is read.
- **Not persisted** — a reload always releases the lock; the state never leaves
  the page.
- **Accessibility** — the dialog is marked `aria-modal`, but focus is not
  trapped, and it is not restored beyond focusing the overlay root when it
  opens.

## Validation

This revision was exercised with 70 adversarial cases (10 static and 60
runtime) against a mock React/DOM compatibility layer, fully offline: 61/70
before the 1.0.1 localisation fix, 70/70 after. The harness is internal and is
not shipped with the bundle.
