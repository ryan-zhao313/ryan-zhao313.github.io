# Plan

## Goal and rules

Improve both games, Put It Back and Paper Fleet, on branch `swarm`, for the phone first and the laptop second. Paper Fleet is for laptops only. There is no build step and no packages: plain HTML, CSS and JavaScript. Old saves (the `pib-*` keys) must keep working. `main` is the live site and isn't touched. Many settings are deliberate, so read the git log and the comments before changing a number.

## Where it stands

Everything below marked done is on `swarm`, checked and pushed. Nothing is on `main`: the owner decides when it goes live. A fresh tester then played it all. What that turned up is fixed too: small knocks of the mouse no longer take the aim, self-aim leaves bank shots to the player, and the Tarn's sky fits a small phone held sideways.

The owner also asked for the ponds that could be won by sitting still (1, 3, 5, 13 and 15) to be slightly harder. There, a boat that stays put for 2 seconds is thrown at more often, and straighter: up to twice as often, and only a little on pond 5, where the crocodile's double shots made it too harsh (`KEEN` in `js/fleet-maps.js`). Simulated players who keep moving win exactly as often as before.

Partly done: **H1**, as fast stars are pulled a little less, at the owner's request. Still open: **S11**, the paper boat with storage blocked (rare).

## Ranked findings

Ranked by effect on the player divided by effort. Everything was measured in an emulated browser, not on a real iPhone. Bot results compare ponds or settings with each other. They do not predict how a person will do.

| ID | What's wrong | Owner | Verdict | Fix | Status |
|---|---|---|---|---|---|
| S1 | Every visit to the Lake wipes the boat picked in Paper Fleet. Both save to `pib-boat`: the Lake a number, Fleet a name. | shared | confirmed | Give the Lake its own key in `js/boats.js`. Leave `pib-boat` to Fleet. An old number already falls back to the paper boat. | done |
| F4 | On ponds 6, 12, 15 and 24 the first self-aimed throw sinks you if you stand still. 60 of 60 tries on each, and seen in the browser. With no enemy in view, about 1 blind throw in 7 comes back at you. | Paper Fleet | confirmed | With no clear view, look for a bounce that hits. If there is none, use an angle that doesn't come back. See trap 1. | done |
| H5 | Stars set themselves before you touch anything: 8 of 30 skies at 375x553, 13 of 30 sideways, none at other sizes. | Put It Back | confirmed | Only pull stars that were thrown, or knocked by a thrown one. See trap 2. | done |
| H7 | The Tarn caption stays at "That's one. 4 gaps left." until the end. | Put It Back | confirmed | Update it for each star, or drop the number. | done |
| H3 | The card covers the picture you just finished: all of it at 375x553 and sideways, about two thirds at 402x874, most of it on a laptop. | Put It Back | confirmed | On the Tarn, use a low card with no picture. | done |
| F6 | After a pause the battle moves again at once. | Paper Fleet | confirmed | Use the `ready` state for about 0.8 s. Set the mode and the wait directly. Don't call `ready()`, which starts the whole introduction again. | done |
| F9 | The pick screen never shows which ponds are won, or their stars. | Paper Fleet | confirmed | Show a tick and the saved stars. A saved 0 means won with no bank shots, so test for `undefined`. | done |
| S3 | Turning the phone while reeling loses the fish, and the caption still says "Keep holding." | Put It Back | confirmed | Say the line slipped, but only if a line was out, because every resize runs this code. Keeping the fight going is better but bigger. | done |
| F5 | A mouse left still for 2 seconds is ignored when you press Space. The dots show one line and the shot takes another. | Paper Fleet | confirmed, but the suggested fix is wrong | See trap 9. | done |
| H9 | Finished star pictures are very faint in the Book by day (contrast 1.4 to 1). They are clear at night. | Put It Back | confirmed | Draw them on a small night-blue panel, in the grid and on the card that opens. | done |
| S2 | Each Book visit keeps its 64 pictures in memory for good: 64 after one visit, 320 after five. Any crash is a guess. | shared | confirmed | When the page ends, stop the observer, set each canvas width to 0 and empty the list. | done |
| H1 | On small phones the Tarn needs no aim. At 375x553 about 80 to 85% of careless throws land. | Put It Back | partly: aim does matter on bigger screens (402x874: about 55 to 60% careless, 86 to 89% aimed. Laptop: 37% and 100%) | A slightly weaker pull on small screens only. A pull of 60 instead of 95 also stops H5 at 375, but aimed throws fall from 89% to 74% there and 89% to 78% at 402. That may be too harsh for a calm game. | to do |
| H2 | The Tarn has only 10 pictures and nothing to earn, so it is used up in one short sitting. | Put It Back | confirmed (the five minutes is bot time) | More to do there. This belongs under "Two additions". | done |
| H8 | The golden fish needs at least 150 s in one stay. Changing page or pressing New day starts its wait again. | Put It Back | confirmed | Keep the time left in sessionStorage. Memory isn't enough, because each visit runs the script afresh. This makes the fish a little more common. | done |
| F7 | Leapfrog (pond 20) is a spike for beginners: 8 to 11% against 39% and 26% next door. Able play wins 52 to 57%, much like other hard ponds. | Paper Fleet | confirmed, but most suggested fixes don't work | See trap 10. | done |
| H4 | At 375x553 the pond can sit right by the gate. None at bigger sizes. | Put It Back | partly: only very close ponds look harmful | See trap 11. | done |
| S4 | The Book runs under the notch when sideways. | shared | confirmed with simulated insets | Add the safe area to the side padding, both sides. | done |
| S5 | Keyboard focus is lost after a page change. | shared | confirmed, but no effect on touch play | Focus `#play`, or the heading in the Book. | done |
| S6 | The home page draws 81 outlined letters each frame. | shared | partly: the count is right, the cost on a phone is unknown | Measure on a phone first. Then draw each letter once and copy it. Letters squash and tilt, so copy them at full pixel density. | done |
| S9 | Page tabs are 40 px tall sideways. | shared | confirmed by reading | 44 px for touch. | done |
| H11 | The title tucks under the top bar at 375x553. | Put It Back | confirmed, looks only | Start it lower or make it smaller on short phones. | done |
| H10 | Sideways, stars can stop under the bars. | Put It Back | plausible, read only | Let touches through `#weather`, and keep stars off the edges. | done |
| H13 | Late on, herds are mostly repeats. | Put It Back | confirmed by reading | Put one unmet animal in each herd, but keep the same day giving the same herd. | done |
| S7 | Cards still move with reduced motion on. | shared | confirmed by reading | Paint a fixed time in `js/card.js`. Use a late one, because the gold effect fades in from nothing. | done |
| S10 | Pebble and urchin counts are pale (2.7 to 1). | Paper Fleet | confirmed | Use the darker coral. | done |
| S11 | With storage blocked, the paper boat leads back to the home page. | shared | confirmed | Also remember it in memory. | to do |
| S12 | Fleet sounds could drop out after the sound restarts. | Paper Fleet | plausible, read only. | Compare with `Math.abs`. | done |
| F12 | Losing doesn't say who sank you. | Paper Fleet | confirmed by reading | Pass on who threw the shot. | done |

### Traps

1. **Self-aim (F4).** `aim()` runs on every step, and the dots show its answer. Testing 48 angles took about 1 ms on a computer and 180 took about 5 ms, so don't do it every step. Look a few times a second and keep the answer until it goes stale, or the dots will flicker. A bounce that hits was found from only 16% of blind spots with 48 angles, and 25% with 180. The safe angle is therefore the usual case. One always existed.
2. **Stars (H5).** If only the thrown star is pulled, one knocked onto a gap by another would sit there and never set. Mark both.
9. **Still mouse (F5).** Self-aim comes back after 2 seconds on purpose, for people who play with keys only. Turning it off for the whole battle after any mouse use would leave them aiming at a forgotten pointer after one nudge. Instead, clear the mouse as each battle starts and let it take over only after a real move. The throw should always follow the dots.
10. **Leapfrog (F7).** Moving the crocodile, swapping it for a duck, or giving frogs 1.5 s more before the first throw changed nothing beyond noise. Removing one frog gave 29% and 73%. Swapping one for a duck gave 21% and 55%. Both need a new tip, because it says "Two frogs". Changing the frog itself would also change ponds 13 and 23.
11. **Hill pond (H4).** Skipping ponds within 130 units of the gate would remove about 95% of ponds at 375x553. Use about 60, and move or shrink the pond. Day 22 (53 units) beat the bot six times out of six. Days at 71 to 95 units were no slower than with no pond. Don't change how many random numbers are used, or every day's layout changes.
12. **New script files.** The import map in each page is written by `stamp.mjs` through the commit hook. Turn the hook on first (see the README), or a new file won't get a version.
13. **Page changes.** Pages swap without reloading, so old listeners must use the page's `signal`, and values kept at the top of a page script are lost on the next visit.

## Dropped, and why

- **H6, aiming dots that bend towards the gap, and a glowing gap.** Built, but the owner didn't like it. The dots are straight again, as before. Instead, gaps pull a fast star about a third less, and fully once it slows down (`drift` in `js/stars.js`).
- **F1, F2, F3 and F10, Paper Fleet on a phone.** The owner decided: Paper Fleet is made for keys and a mouse and stays closed on phones. Don't open it, and don't add touch controls or turned ponds. `tests/saves.mjs` checks that a phone is sent back to the home page.
- **A fold-flat dodge for Paper Fleet.** The owner turned it down: it makes the game too complicated. Keep Paper Fleet's controls as they are.
- **S8, Forget keeps unlocks.** Looks intended: the Book and the unlock counts are saved apart. Losing friends would be harsher. A word on the button is enough, if anything.
- **F8, steps at ponds 5, 9 and 11.** The numbers hold up for 9 and 11, but the difficulty was tuned by hand. Play them before changing anything.
- **F11, the pufferfish barely matters.** Partly the bot being careful. No clear harm to a player.
- **H12, the Lake is used up after a while.** Opinion about content, not a fault. The early pace is good.
- **H4's slowest days as proof.** Another bot finished day 12 in 48 s and day 107 in about a minute. Some days with no pond also beat it.

## Two additions

**Put It Back: a night sky that keeps your pictures.** The Tarn had only 10 pictures and nothing to keep, so it ran out in minutes while the Lake and the Hill had much more. Finished pictures now rise into a sky drawn from the book (`js/sky.js`), 14 more pictures join the 10 (`js/shapes.js`), and animals already walked home come to watch.

**Paper Fleet: nothing new to learn.** The owner wants it kept simple, so it gets fixes only.

## Checks

Playwright has to be installed globally. Nothing is added to the repo.

- `node tests/pages.mjs [index lake hill stars book]`: opens each page at five sizes, plays its main action, and reloads to see that the book is kept.
- `node tests/fleet.mjs`: plays Paper Fleet with keys at two laptop sizes until it wins, and checks that the win is kept.
- `node tests/saves.mjs`: older saves, and nonsense in every save. Also that Paper Fleet stays closed on a phone.
- `node tests/battles.mjs --n 60 --skill able --check 35,30`: simulated battles on all 24 ponds. `--ponds 18-22` for only some.
- `node tests/frames.mjs [folder of another copy]`: time per frame on a slowed-down processor, side by side with the other copy.

## Needs the player

Decisions for the owner:

- Whether the Tarn's softer pull feels right.

To try on a real iPhone:

- The Tarn: finish a picture and press "Put it in the sky". Is it smooth, and are the names easy to tap?
- Safari's bars and the notch, in both directions.
- Turning the phone while reeling a fish.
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
