# Hold Line: art direction

**Name:** Hold Line. **Line:** The freeze that knows who to ask.

**Idea:** the runway "hold short" marking. Two solid lines on the side that must stop, two dashed lines on the side that may cross. A change waits at the solid lines until someone with authority clears it across. The logo is that marking with one clearance ring on the line.

**Palette:** near-black `#0B0B0C`, panel black `#111113`, amber `#FFB000`, bone `#F5F0E6` for type, grey `#3A3A3D` for rules.
**Type:** system sans, bold, wide letter-spacing in caps for the three state words. Short sentences.
**Voice:** air-traffic clerk. Calm, exact. "HOLD SHORT", "CLEARANCE REQUESTED", "CLEARED TO CROSS". Errors are plain and say "Nothing was changed."
**Motion (demo video, not in app):** amber lines draw in, a ring slides along the line when cleared, the dashed lines fill solid after use ("one time").

**In-app constraint (honest):** Forge UI Kit only accepts Atlassian design tokens, so in-app amber is carried by the warning tokens and the near-black by Jira dark mode. The full near-black + amber look lives in the logo, listing banners, the hosted pages and the demo video. If time allows (post-spike), a Custom UI global page can carry the full palette.

**Assets:** `static/assets/logo.svg`, `logo-wordmark.svg` (PNG renders are generated, not committed); `resource/agent/icons/hold-line.svg` (agent avatar); `src/theme/logo-data.js` (generated data URI for UI Kit).
**Copy:** `src/theme/copy.js`.
