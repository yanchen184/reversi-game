# glimmer-flip verification

Run at: 2026-12-21T16:23:20.862Z
Result: 54/54 passed

- PASS zip has index.html at its root
- PASS zip within CrazyGames limits (<=1500 files, <=250 MB) — 5 files, 208 KB
- PASS index.html uses relative asset paths only
- PASS SDK runs in local mode
- PASS hub in English — Glimmer Flip /  / Flip the forest to sunlight, one stone at a time.
- PASS one click from the hub reaches the board
- PASS gameplay start sent when the match opens
- PASS initial download before first gameplay start <= 20 MB — 203 KB in 4 requests
- PASS tutorial shows inside the first match
- PASS tutorial can be skipped
- PASS Hint requests a rewarded ad
- PASS rewarded: SDK reported adStarted
- PASS rewarded: UI blocked during ad
- PASS rewarded: game paused during ad
- PASS rewarded: audio silent during ad — {"contexts":["suspended"],"media":[]}
- PASS rewarded: UI unblocked after ad
- PASS hint marks a legal square after the ad
- PASS Undo waits for a cooldown right after an ad (no back-to-back ads) — ↶ Ready in 45s
- PASS Hint is used up for this match
- PASS Undo requests a rewarded ad
- PASS rewarded: SDK reported adStarted
- PASS rewarded: UI blocked during ad
- PASS rewarded: game paused during ad
- PASS rewarded: audio silent during ad — {"contexts":["suspended"],"media":[]}
- PASS rewarded: UI unblocked after ad
- PASS Undo rewinds the last move
- PASS first ladder match is won — 30 player moves; You 44 Pip 20
- PASS gameplay stop sent on the result screen
- PASS happytime sent on a win
- PASS result screen in English
- PASS next rival unlocked
- PASS Next requests a midgame ad
- PASS midgame: SDK reported adStarted
- PASS midgame: UI blocked during ad
- PASS midgame: game paused during ad
- PASS midgame: audio silent during ad — {"contexts":["suspended"],"media":[]}
- PASS midgame: UI unblocked after ad
- PASS Next opens the second rival
- PASS gameplay start sent for the second match
- PASS progress survives a reload (SDK data) — ★ 4 -> ★ 4
- PASS SDK event order — game loading start > game loading stop > gameplay start > rewarded ad > rewarded ad > gameplay stop > happytime > midgame ad > gameplay start > gameplay stop > game loading start > game loading stop
- PASS no 404 or other failed responses
- PASS no page errors
- PASS SDK muteAudio setting silences the game
- PASS 800x450: hub text >= 11px — 12px "Next stone at 6 ★"
- PASS 800x450: hub buttons inside the view and >= 44px
- PASS 800x450: no horizontal overflow
- PASS 800x450: match text >= 11px — 12px "1"
- PASS 800x450: match buttons inside the view and >= 44px
- PASS 390x844 phone: hub text >= 11px — 13px "Next stone at 6 ★"
- PASS 390x844 phone: hub buttons inside the view and >= 44px
- PASS 390x844 phone: no horizontal overflow
- PASS 390x844 phone: match text >= 11px — 12px "1"
- PASS 390x844 phone: match buttons inside the view and >= 44px

Blocked external requests: 0
Page errors: 0
Console errors: 0
Initial download before first gameplay start: game files 203 KB in 4 requests, SDK 29.4 KB
SDK events (desktop run):
  - 0.4s game loading start
  - 0.4s game loading stop
  - 2.0s gameplay start
  - 3.6s rewarded ad
  - 54.0s rewarded ad
  - 81.6s gameplay stop
  - 81.6s happytime
  - 82.6s midgame ad
  - 87.6s gameplay start
  - 88.1s gameplay stop
  - 89.0s game loading start
  - 89.0s game loading stop
