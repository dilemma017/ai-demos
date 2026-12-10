Fix round 1 for storm-at-sea.html. Edit ONLY the parts below; keep everything else unchanged.

BUG (must fix first): rain and spray positions are computed as `vel * uTime` in RAIN_VS and MIST_VS, while `vel` changes with storm intensity and gust. The error grows with elapsed time, so rain/spray visibly swim and slide, especially while time is accelerated or the storm ramps up.

- Integrate on the CPU instead: keep `rainOffset` and `sprayOffset` (vec3), update every frame with `offset += vel * dt` (dt = scaled sim dt, clamped), and pass the offset as a uniform. Shaders use `aSeed*box + uOffset`, never `vel*uTime`.
- Low-pass the wind/gust speed used for vel (time constant ~1.5 s) so it cannot jump when the storm value changes quickly.
- Use ONE sim clock for waves, rain, spray and ship; no mixing of real and scaled time.
- Spray must be anchored to the local wave surface (sample gDisp at its own xz) and move at most at wave-crest speed + wind drift, not at raw wind speed.

WATER LOOK (second priority, after verifying the fix above):

- Calm state: add visible detail (two scrolling normal layers at different scales, slight roughness), and clamp the lantern reflection so it does not blow out to pure white (soft, elongated, wavy glitter instead).
- Storm: keep current waves; add foam streaks that follow crest height/Jacobian, no uniform white wash.
- Rain: thinner, shorter, lower alpha, per-drop speed/length variation; fewer drops close to the camera.

VERIFY: render stills at demo t=3, 14, 27 and at an accelerated time, using #dbg; report a contact sheet. Confirm that rain and spray do not drift when time is accelerated. Report build time and cost block as before.
