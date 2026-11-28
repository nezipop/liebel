# Chronicles of Liebel

**A tactical RPG for the Sharp MZ-2000 / MZ-2200**  ·  Ver 1.02  ·  (C) 2026 NEZIPOP powered by Claude

[日本語](README.md)

![Title screen](images/title_en.png)

Driven from his castle, Allen, prince of the kingdom of Liebel, sets out with his companions to win back his homeland — a classic fantasy tactical RPG in 14 chapters.

- Turn-based battles with one-on-one battle scenes
- Growth and class changes (some classes choose between two advanced classes)
- Enemies you can talk over to your side, villages, shops, chests and hidden treasure
- Results and stars for every chapter, and mock battles between allies
- A fork in the road where you choose which way to go first, and an ending that tells what became of each ally
- English and Japanese versions

| Map | Battle |
|---|---|
| ![Map](images/map_en.png) | ![Battle](images/battle_en.png) |
| **Talk** | **Shop** |
| ![Talk](images/talk_en.png) | ![Shop](images/shop_en.png) |

## Download

Get `LIEBEL_V102.zip` from [Releases](../../releases/latest).

| File | Contents |
|---|---|
| `LIEBEL_EN.d88` | English disk |
| `LIEBEL.d88` | Japanese disk |
| `LIEBEL_EN_GM.d88` | English disk, green monitor edition |
| `LIEBEL_GM.d88` | Japanese disk, green monitor edition |
| `README_EN.txt` / `README_JP.txt` | The manual (same as this page) |

## Getting started

- Runs on a real MZ-2000 / MZ-2200, or on an emulator such as EmuZ-2200.
- Put the D88 image in the first drive and boot.
- On a colour display, use `LIEBEL_EN.d88` / `LIEBEL.d88`. On a green monitor, use the green monitor edition (the `_GM` disks).
- The green monitor edition has its pictures redrawn to read well in one colour; the game itself is the same as the colour one. On the map, enemies are solid figures and allies are drawn in lines; on the HP bar, HP above 48 is shown hollow. Its title screen shows "GM" after the version. Saves are kept on each disk, so saves from the colour disk do not carry over.
- The game saves to the disk itself, so keep the D88 image writable (not write-protected). Keeping a spare copy of the original image is a good idea.
- Tested on: EmuZ-2200, and a real MZ-2200 with a floppy drive emulator (Gotek).

## Controls

| Key | Action |
|---|---|
| Keypad 8 4 6 2 / arrow keys | Move the cursor |
| Keypad 0 / SPACE / CR / Z | Confirm |
| Keypad 5 / X | Cancel |

- Without a numeric keypad, play with the arrow keys, Z and X.
- Any confirm key stops a tune.
- Press 5 (or X) on an empty square to jump to the nearest ally who has not acted yet.
- After an ally acts, the cursor moves on to the next ally by itself.
- Hold the confirm key during the enemy phase to fast-forward.

## Title screen

| Menu | Action |
|---|---|
| New Game | Start a new game |
| Load 1–3 | Continue from the start of a saved chapter |
| Resume | Continue a suspended game |

> **There are three save slots.** Saving each chapter to a different slot lets you go back and replay from the chapter you like — to raise your party differently, or to take the fork in the other order.

## How a chapter goes

1. Each chapter opens with a conversation, the goal, and a target number of turns. The goal differs from chapter to chapter:
   - **Defeat all enemies** — defeat every enemy
   - **Seize with Allen** — move Allen onto the marked square and choose "Seize"
   - **Allen escapes** — move Allen onto the marked square and choose "Escape"
2. Player Phase and Enemy Phase take turns.
3. After a victory you see your results and choose a save slot.

If Allen falls, the game is over. Other allies who fall come back at the end of the chapter.

## Player Phase

Choose an ally to see how far they can move (in blue). Pick a square and the action menu appears (only what you can do there).

| Menu | Action |
|---|---|
| Attack | Attack with your weapon |
| Magic / Heal | Attack or heal with magic (it costs HP) |
| Seize | Take the marked square (Allen only) |
| Visit | Visit a village (news, gold, items — and sometimes a new ally) |
| Talk | Talk to someone next to you. Some enemies can be talked into joining you |
| Wait | End the unit's action |
| Item | Use your item (you are asked to confirm first) |
| Class Up | Change class at a shrine |
| Chest / Door | Open a chest or a door (Thieves only) |
| Shop | Buy weapons and items |

Confirm on an empty square for the system menu (End Turn / Suspend / Settings / Back) and your gold.

- **Settings** — battle animation on / off, battle speed (normal / fast). The settings are kept on the disk.
- **Suspend** — saves the game as it is and stops. Choose "Resume" on the title screen to go on (the suspend data is erased once resumed).

## Battles

- Before you attack, you see the damage, hit chance and counter.
- With 3 or more Spd than your foe, you strike twice.
- **Pincer attack** — attacking from next to a foe with an ally on the foe's other side gives damage +2 and hit +15. Enemies do it too.
- Terrain raises avoid: Forest +20, Mountain +30, Fort +20, Village / Shrine / Shop +10.
- A unit on a Fort gets 5 HP back at the start of its side's turn.
- Each unit carries 1 weapon + 1 item. Weapons never break.

## Growth and class changes

- Fighting gives experience; 100 points make a level. A level up also restores all HP.
- At Lv 10 or higher, visit a shrine to change to an advanced class (some classes have two to choose from).

## Gold, shops and chests

- You earn gold by defeating enemies, visiting villages, opening chests, and from the stars in your results.
- Shops sell weapons and items. When your hands are full, the shop takes your old one in trade.
- Listen to the villagers: some talk of hidden treasure...

## Results and stars

Each cleared chapter gives up to 3 stars (**Clear / no fallen allies / within the target turns**). 100G for each star; 42 stars in all 14 chapters. The ending shows your total turns, your stars and the MVP.

## Mock battles

After the results (except after the last chapter), your allies can spar with each other.

| Key | Action |
|---|---|
| Keypad 4 / 6 | Choose who fights (the opponent is a copy of another ally, drawn anew each time) |
| Confirm | Pay 300G and fight |
| Keypad 5 | Go on |

Once per ally per chapter. The fighter gains experience. An ally who falls in a mock battle is back on their feet at once.

## History

- **Ver 1.02** (2026-11-28): Z now confirms and X cancels, so the game can be played without a numeric keypad. Any confirm key stops a tune.
- **Ver 1.01** (2026-11-27): Fixed: on a real MZ-2000 / MZ-2200 the game could not save or suspend ("Cannot save (DISK) 04"). On emulators Ver 1.00 saves as well. A failed suspend now shows the reason code too.
- **Ver 1.00** (2026-11-27): First release.

## Distribution

- This game is freeware. It is free to play.
- You may redistribute it freely, as long as the disk images and the manuals are passed on unchanged.
- For commercial distribution (sale, magazine cover disks, etc.), please contact the author first.
- The author accepts no responsibility for any damage arising from the use of this software.
- Made with the help of AI, including Claude.
- MZ-2000 and MZ-2200 are trademarks of Sharp Corporation.

See [LICENSE.txt](LICENSE.txt) for details. For bug reports and other contact, please use this repository's [Issues](../../issues).

## Staff

NEZIPOP powered by Claude
