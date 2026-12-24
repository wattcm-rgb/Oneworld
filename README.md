# Oneworld

A turn-based strategy game for 2 to 9 phones. One person types a word, and a whole planet grows from it. Everyone founds a realm from their own name and four questions, then trades, schemes and fights for the planet.

Play: https://wattcm-rgb.github.io/Oneworld/

## How a game goes

1. **Make a game.** Type the name of your party, family or house. The same word always grows the same planet.
2. **Send the link** to everyone else. Each person founds a realm and picks a PIN, so they can carry on from another phone.
3. **Every turn is secret and simultaneous.** You buy troops and give up to three orders: march, build a town, a fort or a wonder. A fourth order costs 5 goods. Seal them. When everybody has sealed, or time runs out, all the orders happen at once and every phone plays the same replay.
4. **Points are scored after turns 4, 8 and 12, and the last count is worth double.** Whoever is alone in last place gets 2 free goods a turn. Most points wins. Before turn 1 the computer plays the planet out hundreds of times, picks fair places to start, and gives extra troops, goods or land to anybody still badly placed. Holding half the planet for two turns running wins at once.

The bigger force usually wins, but each side draws a fortune of 0, 1 or 2, so there are upsets. High ground helps the defender, and landing from the sea weakens the attacker. A tie goes to the defender.

| Way to play | Length |
| --- | --- |
| One sitting | Two hours at the very most. A turn closes when everybody has sealed, or after 10 minutes. |
| Three days | Four bells a day: 10:00, 14:00, 18:00 and 21:00. |
| Practice | You against three computer realms, on one phone. |

With two or three people, two computer realms join in. The rules are also in the game, under Rules.

## Changing things

After changing a script or the stylesheet, raise the `?v=` number in `index.html`, so that phones fetch the new one.

There is no build step. Edit a file, push, and GitHub Pages serves it.

| File | What it holds |
| --- | --- |
| `js/rules.js` | Every rule and every number, and the computer players |
| `js/questions.js` | The hundred questions. Everybody gets four, one from each group |
| `js/realm.js` | Realm names, histories |
| `js/hints.js` | The hints, which players can switch off |
| `js/replay.js` | The words used in the replay |
| `js/app.js` | All the screens |
| `js/planet.js`, `js/map.js` | Growing the planet and cutting it into regions |
| `js/globe.js`, `js/scene.js` | Drawing the planet and the capitals |
| `js/net.js`, `js/config.js` | Firebase |

**Do not change `rules.js`, `core.js`, `planet.js` or `map.js` while a game is being played.** Phones on the old and new versions would disagree.

## Firebase

Games are stored in the Realtime Database under `games/oneworld-CODE`. The project is shared with the Traitors game, which uses its own space and is never read or written from here. The key in `js/config.js` only names the project and is meant to be public.

There are no accounts. Anyone with a game's link could, with effort, read or alter that game. Sealed orders are scrambled so that nobody sees them by accident, but a determined programmer could open them. It is a family game: do not store anything private in it.

## Tests

```
node test/rules.js        # the rules
node test/questions.js    # the questions and histories
node test/sim.js 200      # balance: computer realms play each other
python3 test/engines.py   # Chrome, Firefox and Safari engines grow the same planet
python3 test/solo.py      # a practice game from start to finish
python3 test/multi.py     # four phones, through the real Firebase
python3 test/six.py 9     # nine phones and a latecomer (any number from 2)
python3 test/mixed.py     # a three-day game on Chrome and Safari engines
```

The Python tests need Playwright. Those that use Firebase delete their game afterwards.
