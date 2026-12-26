# Plan

## Goal and rules

Improve both games, Put It Back and Paper Fleet, on branch `swarm`, for the phone first and the laptop second. There is no build step and no packages: plain HTML, CSS and JavaScript. Old saves (the `pib-*` keys) must keep working. `main` is the live site and isn't touched. Many settings are deliberate, so read the git log and the comments before changing a number.

## Ranked findings

Ranked by effect on the player divided by effort. Everything was measured in an emulated browser, not on a real iPhone. Bot results compare ponds or settings with each other. They do not predict how a person will do.

| ID | What's wrong | Owner | Verdict | Fix | Status |
|---|---|---|---|---|---|
| S1 | Every visit to the Lake wipes the boat picked in Paper Fleet. Both save to `pib-boat`: the Lake a number, Fleet a name. | shared | confirmed | Give the Lake its own key in `js/boats.js`. Leave `pib-boat` to Fleet. An old number already falls back to the paper boat. | done |
| F4 | On ponds 6, 12, 15 and 24 the first self-aimed throw sinks you if you stand still. 60 of 60 tries on each, and seen in the browser. With no enemy in view, about 1 blind throw in 7 comes back at you. | Paper Fleet | confirmed | With no clear view, look for a bounce that hits. If there is none, use an angle that doesn't come back. See trap 1. | to do |
| H5 | Stars set themselves before you touch anything: 8 of 30 skies at 375x553, 13 of 30 sideways, none at other sizes. | Put It Back | confirmed | Only pull stars that were thrown, or knocked by a thrown one. See trap 2. | to do |
| H7 | The Tarn caption stays at "That's one. 4 gaps left." until the end. | Put It Back | confirmed | Update it for each star, or drop the number. | to do |
| H3 | The card covers the picture you just finished: all of it at 375x553 and sideways, about two thirds at 402x874, most of it on a laptop. | Put It Back | confirmed | On the Tarn, use a low card with no picture. | to do |
| F1 | Phones can't open Paper Fleet. This was deliberate, but phone play is now the goal. | Paper Fleet | confirmed | Open three gates together: `js/fleet.js` start, `css/site.css` (`#paper`, `#note`) and `scenery` in `js/home.js`. The home page note says "Click it!", so it needs touch wording. The boat found room to sail on the home page, clear of the buttons, at all four phone sizes tried. | to do |
| F2 | The pond is tiny on a phone. The boat is 15 to 16 px across upright. | Paper Fleet | confirmed | Turn the map a quarter turn when upright: 20 px at 375x553, 25 at 390x664, 27 at 402x874. Turn the current arrows too. The rules and art need no change. See traps 3 and 4. | to do |
| F3 | There are no touch controls. | Paper Fleet | confirmed | Stick for the left thumb. Right thumb taps to throw (the boat aims) or drags to aim. Urchin and pause buttons. See traps 5 to 8. | to do |
| F10 | Cards don't fit small phones. At 375x553 the "Meet the" card cuts off its main button. Sideways, the second button is hidden. Words and pictures talk about clicks and keys. | Paper Fleet | confirmed | Smaller picture on short screens, touch wording, touch versions of the How to play pictures. | to do |
| F6 | After a pause the battle moves again at once. | Paper Fleet | confirmed | Use the `ready` state for about 0.8 s. Set the mode and the wait directly. Don't call `ready()`, which starts the whole introduction again. | to do |
| F9 | The pick screen never shows which ponds are won, or their stars. | Paper Fleet | confirmed | Show a tick and the saved stars. A saved 0 means won with no bank shots, so test for `undefined`. | to do |
| S3 | Turning the phone while reeling loses the fish, and the caption still says "Keep holding." | Put It Back | confirmed | Say the line slipped, but only if a line was out, because every resize runs this code. Keeping the fight going is better but bigger. | to do |
| F5 | A mouse left still for 2 seconds is ignored when you press Space. The dots show one line and the shot takes another. | Paper Fleet | confirmed, but the suggested fix is wrong | See trap 9. | to do |
| H9 | Finished star pictures are very faint in the Book by day (contrast 1.4 to 1). They are clear at night. | Put It Back | confirmed | Draw them on a small night-blue panel, in the grid and on the card that opens. | to do |
| S2 | Each Book visit keeps its 64 pictures in memory for good: 64 after one visit, 320 after five. Any crash is a guess. | shared | confirmed | When the page ends, stop the observer, set each canvas width to 0 and empty the list. | to do |
| H1 | On small phones the Tarn needs no aim. At 375x553 about 80 to 85% of careless throws land. | Put It Back | partly: aim does matter on bigger screens (402x874: about 55 to 60% careless, 86 to 89% aimed. Laptop: 37% and 100%) | A slightly weaker pull on small screens only. A pull of 60 instead of 95 also stops H5 at 375, but aimed throws fall from 89% to 74% there and 89% to 78% at 402. That may be too harsh for a calm game. | to do |
| H2 | The Tarn has only 10 pictures and nothing to earn, so it is used up in one short sitting. | Put It Back | confirmed (the five minutes is bot time) | More to do there. This belongs under "Two additions". | to do |
| H8 | The golden fish needs at least 150 s in one stay. Changing page or pressing New day starts its wait again. | Put It Back | confirmed | Keep the time left in sessionStorage. Memory isn't enough, because each visit runs the script afresh. This makes the fish a little more common. | to do |
| H6 | The aim dots miss by about 25 to 50 px in the middle case, and by over 130 px in one throw in ten, because gaps bend the path. | Put It Back | confirmed, but the error usually helps the player | Ring the gap that will catch the star, or run the real step forward. | to do |
| F7 | Leapfrog (pond 20) is a spike for beginners: 8 to 11% against 39% and 26% next door. Able play wins 52 to 57%, much like other hard ponds. | Paper Fleet | confirmed, but most suggested fixes don't work | See trap 10. | to do |
| H4 | At 375x553 the pond can sit right by the gate. None at bigger sizes. | Put It Back | partly: only very close ponds look harmful | See trap 11. | to do |
| S4 | The Book runs under the notch when sideways. | shared | confirmed with simulated insets | Add the safe area to the side padding, both sides. | done |
| S5 | Keyboard focus is lost after a page change. | shared | confirmed, but no effect on touch play | Focus `#play`, or the heading in the Book. | done |
| S6 | The home page draws 81 outlined letters each frame. | shared | partly: the count is right, the cost on a phone is unknown | Measure on a phone first. Then draw each letter once and copy it. Letters squash and tilt, so copy them at full pixel density. | to do |
| S9 | Page tabs are 40 px tall sideways. | shared | confirmed by reading | 44 px for touch. | done |
| H11 | The title tucks under the top bar at 375x553. | Put It Back | confirmed, looks only | Start it lower or make it smaller on short phones. | to do |
| H10 | Sideways, stars can stop under the bars. | Put It Back | plausible, read only | Let touches through `#weather`, and keep stars off the edges. | to do |
| H13 | Late on, herds are mostly repeats. | Put It Back | confirmed by reading | Put one unmet animal in each herd, but keep the same day giving the same herd. | to do |
| S7 | Cards still move with reduced motion on. | shared | confirmed by reading | Paint a fixed time in `js/card.js`. Use a late one, because the gold effect fades in from nothing. | done |
| S10 | Pebble and urchin counts are pale (2.7 to 1). | Paper Fleet | confirmed | Use the darker coral. | done |
| S11 | With storage blocked, the paper boat leads back to the home page. | shared | confirmed | Also remember it in memory. | to do |
| S12 | Fleet sounds could drop out after the sound restarts. | Paper Fleet | plausible, read only. Matters more once phones can play | Compare with `Math.abs`. | to do |
| F12 | Losing doesn't say who sank you. | Paper Fleet | confirmed by reading | Pass on who threw the shot. | to do |

### Traps

1. **Self-aim (F4).** `aim()` runs on every step, and the dots show its answer. Testing 48 angles took about 1 ms on a computer and 180 took about 5 ms, so don't do it every step. Look a few times a second and keep the answer until it goes stale, or the dots will flicker. A bounce that hits was found from only 16% of blind spots with 48 angles, and 25% with 180. The safe angle is therefore the usual case. One always existed.
2. **Stars (H5).** If only the thrown star is pulled, one knocked onto a gap by another would sit there and never set. Mark both.
3. **Upright pond (F2).** Keeping 110 px free at the bottom shrinks the boat to 16 px at 375x553, which loses most of the gain. At 390x664 it is 21 px, and at 402x874 it costs nothing. A stick that can start anywhere is safer on small phones. Upright, the start tip lies on top of your boat for 1.8 s, so move it. `W` and `H` in `js/fleet.js` are fixed and are used for effects too. Settle what happens if the phone turns mid-battle.
4. **Sideways pond (F2).** Filling the height puts the counter over the pond. Side margins are 114 px, but a notch takes about 59, so 56 px buttons barely fit and "All ponds" would cover the pond.
5. **Two thumbs (F3).** With `touch-action: pinch-zoom`, two fingers moving apart zoomed the page and cancelled both touches. With `none` both kept working. But a page that is already zoomed in then can't be zoomed out, which is why pinch is allowed now. Block it only during a battle, on the pond and its controls, and only while the page isn't zoomed. Leave cards and the pond list alone.
6. **Pointers (F3).** `js/fleet.js` has one shared mouse for every finger. Any finger moves the aim, and lifting any finger stops the throwing. Track each `pointerId`.
7. **Touch counts as a mouse (F3).** Any touch sets `mouse.on`, which turns self-aim off. Touch must not set it.
8. **iPhone layer (F3).** On an iPhone a `.pad` with a hidden switch covers the canvas and follows only the first finger. Put controls above it. A 44 px pause button just fits the top bar at 375 px, with about 7 px between items.
9. **Still mouse (F5).** Self-aim comes back after 2 seconds on purpose, for people who play with keys only. Turning it off for the whole battle after any mouse use would leave them aiming at a forgotten pointer after one nudge. Instead, clear the mouse as each battle starts and let it take over only after a real move. The throw should always follow the dots.
10. **Leapfrog (F7).** Moving the crocodile, swapping it for a duck, or giving frogs 1.5 s more before the first throw changed nothing beyond noise. Removing one frog gave 29% and 73%. Swapping one for a duck gave 21% and 55%. Both need a new tip, because it says "Two frogs". Changing the frog itself would also change ponds 13 and 23.
11. **Hill pond (H4).** Skipping ponds within 130 units of the gate would remove about 95% of ponds at 375x553. Use about 60, and move or shrink the pond. Day 22 (53 units) beat the bot six times out of six. Days at 71 to 95 units were no slower than with no pond. Don't change how many random numbers are used, or every day's layout changes.
12. **New script files.** The import map in each page is written by `stamp.mjs` through the commit hook. Turn the hook on first (see the README), or a new file won't get a version.
13. **Page changes.** Pages swap without reloading, so old listeners must use the page's `signal`, and values kept at the top of a page script are lost on the next visit.

## Dropped, and why

- **S8, Forget keeps unlocks.** Looks intended: the Book and the unlock counts are saved apart. Losing friends would be harsher. A word on the button is enough, if anything.
- **F8, steps at ponds 5, 9 and 11.** The numbers hold up for 9 and 11, but the difficulty was tuned by hand. Play them before changing anything.
- **F11, the pufferfish barely matters.** Partly the bot being careful. No clear harm to a player.
- **H12, the Lake is used up after a while.** Opinion about content, not a fault. The early pace is good.
- **H4's slowest days as proof.** Another bot finished day 12 in 48 s and day 107 in about a minute. Some days with no pond also beat it.

## Two additions

To be chosen.

## Checks

See `tests/`.

## Needs the player

Decisions for the owner:

- Whether Paper Fleet opens on phones on the live site.
- Whether the Tarn should ask for more aim, or stay forgiving.
- Whether Leapfrog should lose a frog.
- Which two additions to make.

To try on a real iPhone:

- Paper Fleet upright and sideways: is the boat big enough, do thumbs hide it, and does the stick feel right?
- Two thumbs at once: no zoom, no lost touches, and no swipe back from the screen edge.
- Safari's bars and the notch, in both directions.
- Turning the phone in the middle of a battle, and while reeling a fish.
- Many Book visits in one session: no blank pictures and no reload.
- Whether the home page runs smoothly.

Sound:

- With the silent switch on.
- After a call or Siri in the middle of a tune.
- After locking and unlocking.
- When Bluetooth connects.
- With a podcast already playing. The first touch will probably stop it. Is that all right?

Vibration:

- The bite on the Lake is strong and easy to feel, on iOS 26.5 or later too.
- Reeling and star pulling tick under a moving finger.
- Buttons tick when pressed.
- In Paper Fleet, ticks follow only the first thumb. Is that good enough?
