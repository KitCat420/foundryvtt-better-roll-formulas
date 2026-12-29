# FoundryVTT Better Roll Formulas

[![Latest version](https://img.shields.io/github/v/release/KitCat420/foundryvtt-better-roll-formulas?label=Version)](https://github.com/KitCat420/foundryvtt-better-roll-formulas/releases/latest)
[![Supported Foundry versions](https://img.shields.io/endpoint?url=https://foundryshields.com/version?url=https://github.com/KitCat420/foundryvtt-better-roll-formulas/releases/latest/download/module.json)](https://foundryvtt.com/packages/better-roll-formulas)
[![Forge installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Fbetter-roll-formulas&colorB=4aa94a)](https://forge-vtt.com/bazaar#package=better-roll-formulas)
[![Foundry Hub endorsements](https://img.shields.io/endpoint?logoColor=white&url=https%3A%2F%2Fwww.foundryvtt-hub.com%2Fwp-json%2Fhubapi%2Fv1%2Fpackage%2Fbetter-roll-formulas%2Fshield%2Fendorsements)](https://www.foundryvtt-hub.com/package/better-roll-formulas/)
[![Downloads](https://img.shields.io/github/downloads/KitCat420/foundryvtt-better-roll-formulas/module.zip?label=Downloads&displayAssetName=false)](https://github.com/KitCat420/foundryvtt-better-roll-formulas/releases)
[![Tests](https://img.shields.io/github/actions/workflow/status/KitCat420/foundryvtt-better-roll-formulas/test.yml?branch=main&label=Tests)](https://github.com/KitCat420/foundryvtt-better-roll-formulas/actions/workflows/test.yml)
[![Test coverage](https://img.shields.io/badge/dynamic/regex?label=Test%20Coverage&search=coverage-lines%3D%28%5Cd%2B%29&replace=%241%25&color=brightgreen&url=https%3A%2F%2Fraw.githubusercontent.com%2FKitCat420%2Ffoundryvtt-better-roll-formulas%2Fmain%2Fpackage.json)](#development)
[![License](https://img.shields.io/github/license/KitCat420/foundryvtt-better-roll-formulas?label=License)](LICENSE)

Better Roll Formulas extends the dice formulas of Foundry VTT with operators, conditions, functions and dice modifiers.
`1d20 + 5 >= 15 ? 2d6 : 0` rolls an attack against a difficulty of 15 and only rolls damage on a hit.

This page covers everything you can use in a formula with the module installed, including Foundry's own syntax as of
version 14.

- [Rolling dice](#rolling-dice)
- [Variables, text and labels](#variables-text-and-labels)
- [Operators](#operators)
- [Conditions](#conditions)
- [Reusing a roll](#reusing-a-roll)
- [Dice modifiers](#dice-modifiers)
- [Pools](#pools)
- [Functions](#functions)
- [Recipes](#recipes)
- [When a formula doesn't work](#when-a-formula-doesnt-work)

## Rolling dice

Type a command followed by a formula into the chat. Text after a `#` is shown as the description of the roll, as in
`/r 1d20 + 5 # Stealth`.

| Command | Short form | Who sees the result |
|---|---|---|
| `/roll` | `/r` | Depends on the roll mode selected in the chat |
| `/publicroll` | `/pr` | Everyone |
| `/gmroll` | `/gmr` | You and the GM |
| `/blindroll` | `/br` | Only the GM |
| `/selfroll` | `/sr` | Only you |

Formulas also work inside text, such as journal entries and chat messages. `[[1d6 + 2]]` is rolled immediately and shows
the result, `[[/r 1d6 + 2]]` creates a button. Add a label in braces to change its text: `[[/r 1d6 + 2]]{Roll damage}`.

### Dice

| Example | Result |
|---|---|
| `2d6` | Two six-sided dice. Any number of sides works, e.g. `1d7` |
| `d20` | The same as `1d20` |
| `4dF` | Four Fate dice, each -1, 0 or 1 |
| `3dC` | Three coins, heads are 1 and tails are 0 |
| `(1 + 2)d6` | Three dice, the number is calculated first |
| `1d(2 * 4)` | A die with a calculated number of sides |
| `(1d4)d6` | Rolls the number of dice |
| `floor(@level / 2)d6` | A function as the number of dice, without parentheses around it |

A single term can roll up to 999 dice.

## Variables, text and labels

| Example | Result |
|---|---|
| `@abilities.dex.mod` | A value from the roll data, usually that of the actor. The names depend on your game system |
| `@{level}d6` | Braces mark where the name ends |
| `2@scale.monk.die` | Variables are inserted as text, so this is `2d6` if the variable contains `d6` |
| `1d6[fire]` | A label in brackets. Some systems read damage types from it |
| `eq(@size, large)` | Words can be used as text in function arguments |

A variable that doesn't exist counts as 0. Use [`??`](#conditions) to choose another value.

A word starting with a `d` is read as a die, so text such as `dwarf` causes an error.

Variables can contain formulas, including operators and conditions. `@mod-1` is a subtraction.

## Operators

Operators are evaluated from the top of this table to the bottom. Those in the same row are evaluated from left to
right. Parentheses change the order.

| Operators | Meaning | Function |
|---|---|---|
| `!a` | 1 if `a` is 0, otherwise 0 | `not(a)` |
| `~a` | Bitwise not | `bitFlip(a)` |
| `a ** b` | `a` to the power of `b`, evaluated from right to left | `pow(a, b)` |
| `a * b` `a / b` | Multiplication and division | |
| `a % b` | Remainder of a division | `mod(a, b)` |
| `a + b` `a - b` | Addition and subtraction | |
| `a << b` | Bitwise shift to the left | `leftShift(a, b)` |
| `a >> b` | Bitwise shift to the right | `rightShift(a, b)` |
| `a >>> b` | Bitwise shift to the right, filled with zeros | `unsignedRightShift(a, b)` |
| `a < b` `a <= b` | Less than, less than or equal | `lt(a, b)` `lte(a, b)` |
| `a > b` `a >= b` | Greater than, greater than or equal | `gt(a, b)` `gte(a, b)` |
| `a = b` `a != b` | Equal, not equal. `==`, `===` and `!==` work too | `eq(a, b)` `neq(a, b)` |
| `a & b` | Bitwise and | `bitAnd(a, b)` |
| `a ^ b` | Bitwise exclusive or | `bitXor(a, b)` |
| `a \| b` | Bitwise or | `bitOr(a, b)` |
| `a && b` | And | `and(a, b)` |
| `a \|\| b` `a ?: b` | Or | `or(a, b)` |
| `a ?? b` | `b` if `a` is a variable that doesn't exist, otherwise `a` | `ifNull(a, b)` |
| `a ? b : c` | `b` if `a` is true, otherwise `c` | `ifThenElse(a, b, c)` |

A sign belongs to the number after it, so `-2 ** 2` is 4.

Write a space before a comparison that follows a dice modifier. `2d20kh > 10` compares the result, while in `2d20kh>10`
the `>10` is part of the modifier. After a plain die the space is optional: `1d20>10` is a comparison.

## Conditions

Comparisons return 1 if they are true and 0 if they aren't. Every number except 0 counts as true.

| Example | Result |
|---|---|
| `1d20 + 5 >= 15 ? 2d6 : 0` | 2d6 if the attack is 15 or higher, otherwise 0 |
| `@level >= 11 ? 3d8 : @level >= 5 ? 2d8 : 1d8` | Conditions can be chained |
| `if(@raging, 2)` | 2 if `@raging` is true, otherwise 0 |
| `@prof > 2 && @level > 4` | The last value if all are true, otherwise 0 |
| `@bonus \|\| 1d4` | The first value that is true, otherwise 0 |
| `@bonus ?? 1d4` | Like the line above, but an existing `@bonus` of 0 stays 0 |
| `xor(@a, @b)` | The value that is true if there is exactly one, otherwise 0 |

Only the dice that are needed get rolled. This applies to `? :`, `??`, `&&`, `||`, and to the functions `if`,
`ifThenElse`, `ifNull`, `and`, `or` and `lookup`.

`??` needs the variable directly to its left: `(@bonus) ?? 1d4` doesn't recognize a missing variable. If a game system
fills in the variables before it creates the roll, `??` can't recognize them either.

## Reusing a roll

`let(name, value, formula)` rolls a value once and gives it a name, which the formula can use any number of times.

| Example | Result |
|---|---|
| `let(x, 1d20, x + (x = 20 ? 2d6 : 0))` | 1d20, plus 2d6 if the die shows a 20 |
| `let(damage, 8d6, 1d20 >= 15 ? floor(damage / 2) : damage)` | Half damage on a successful save |
| `let(a, 1d6, let(b, 1d6, a * b))` | Two names, each `let` contains the next one |
| `let(x, 1d4, 4d6kh(x))` | The name as an argument of a modifier |

Names consist of letters, digits and underscores, and start with a letter. They can't look like a die, such as `d6`. The
chat displays them with an underscore in front.

## Dice modifiers

Modifiers follow the die without a space, as in `4d6kh3`. They can be combined and are applied from left to right:
`4d6r1kh3` rerolls ones first and then keeps the highest three.

`N` stands for a number, and `T` for a target such as `5`, `=5`, `<5`, `<=5`, `>5` or `>=5`. A number on its own means
"equal to", so `4d6x5` explodes on a 5 but not on a 6.

### Keep and drop

| Modifier | Effect |
|---|---|
| `kN` `khN` | Keeps the highest `N` dice, or one if there is no number |
| `klN` | Keeps the lowest `N` dice |
| `dN` `dlN` | Drops the lowest `N` dice |
| `dhN` | Drops the highest `N` dice |
| `kmN` | Keeps the middle `N` dice. If this doesn't come out even, the lower one is kept |

### Reroll and explode

| Modifier | Effect | Without a target |
|---|---|---|
| `rT` | Rerolls matching dice once | 1 |
| `rrT` | Rerolls matching dice until they no longer match | 1 |
| `advT` | Rolls matching dice a second time and keeps the higher result of each pair | All dice |
| `disT` | Rolls matching dice a second time and keeps the lower result of each pair | All dice |
| `xT` | Explodes: rolls another die for each match, which can explode again | Highest side |
| `xoT` | Explodes once, the new dice can't explode | Highest side |
| `xcT` | Explodes once and adds the new die to the original one | Highest side |
| `xrcT` | Like `xc`, but continues as long as the new die matches | Highest side |
| `xpT` | Explodes once and subtracts 1 from the new die | Highest side |
| `xrpT` | Like `xp`, but the new dice can explode as well | Highest side |
| `u` | Rerolls duplicates until all dice are different | |

Except for `adv`, `dis` and `u`, a number before the comparison limits how often these apply: `4d6r1=1` rerolls a single
1, and `4d6x2>=5` explodes at most two times.

If `u` runs out of sides, as in `8d6u`, it stops once every side has been rolled.

If your game system defines a modifier with the same name as one listed here, the system's version is used. In dnd5e,
`adv` and `dis` roll the whole set of dice again and keep the better or worse set. They don't support a target, but
`adv2` rolls two additional sets.

### Change results

| Modifier | Effect | Without a target |
|---|---|---|
| `minN` | Dice below `N` count as `N` | |
| `maxN` | Dice above `N` count as `N` | |
| `mxT` | Changes matching dice to their highest side | 1 |
| `mnT` | Changes matching dice to 1 | Highest side |
| `setNT` | Changes matching dice to `N`: `2d6set4<=3` turns 1, 2 and 3 into 4 | Highest side |
| `dsT` | Counts matching dice twice | Highest side |

### Count successes

These replace the sum of the dice with a count.

| Modifier | Effect | Without a target |
|---|---|---|
| `csT` | Counts matching dice as successes | Highest side |
| `cfT` | Counts matching dice as failures | 1 |
| `even` `odd` | Counts even or odd dice | |
| `match` | Counts the dice in the largest set of equal results: 3, 3, 3 and 5 give 3 | |
| `dfT` | Matching dice count as -1, all others are unchanged | Failures from an earlier `cs` or `cf`, otherwise 1 |
| `sfT` | Matching dice are subtracted from the total instead of added | Same as `df` |
| `ms>N` | Subtracts `N` from the total, giving the margin of success | |
| `ms<N` | Subtracts the total from `N` | |

Combine `cs` and `ds` for systems where the best results give two successes: `8d10cs>=7ds=10` counts one success for each
7, 8 and 9, and two for each 10.

### Sort

| Modifier | Effect |
|---|---|
| `s` `sa` | Shows the dice from lowest to highest |
| `sd` | Shows the dice from highest to lowest |

Write `dl` to drop a die and sort afterwards (`4d6dls`), because `ds` is a modifier of its own.

### Calculated numbers

Modifiers accept variables, such as `4d6kh@mod`, and calculations in parentheses, such as `4d6kh(@mod + 1)` or
`6d10cs>=(@dc - 2)`. The result is rounded down, and negative results become 0. The calculation can't contain dice, but
`let` can roll a number beforehand.

### Fate dice and coins

Fate dice support `r`, `rr` and all the keep and drop modifiers. Coins only have `c`, which calls the result: `3dCc1`
counts heads, `3dCc0` counts tails. No other modifiers work on either.

## Pools

A pool in braces treats several formulas like dice. Without a modifier it is their sum.

| Example | Result |
|---|---|
| `{1d20, 10}kh` | The highest result. All keep and drop modifiers work |
| `{1d6, 1d8, 1d10}cs>=5` | The number of results that are 5 or higher. `cf` works too |
| `{2d6, 1d10}min4` | Results below 4 count as 4. `max` works too |
| `{1d6, 1d8, 1d10}match` | The size of the largest set of equal results |
| `{1d6, 1d8, 1d10}km` | The middle result |
| `{1d6, 1d8, 1d10}cs>=5ds>=8` | Counts matching results twice. `ds` needs a target here |
| `{1d6, 1d8, 1d10}sd` | Sorts the results. `s` and `sa` work too |

## Functions

### Rounding

| Function | Result |
|---|---|
| `floor(a)` `ceil(a)` `round(a)` | Rounds down, up, or to the nearest integer |
| `floor(a, n)` `ceil(a, n)` `round(a, n)` | Rounds to `n` decimal places |
| `trunc(a)` | Removes the decimal places |

### Mathematics

| Function | Result |
|---|---|
| `min(a, b, ...)` `max(a, b, ...)` | The lowest or highest value |
| `clamp(a, min, max)` | `a`, limited to the range from `min` to `max` |
| `abs(a)` | `a` without its sign |
| `sign(a)` | -1, 0 or 1 |
| `pow(a, b)` `sqrt(a)` `cbrt(a)` | Power, square root, cube root |
| `mod(a, b)` | The remainder of a division |
| `odd(a)` `even(a)` | 1 if `a` is odd or even, otherwise 0 |

All other functions of JavaScript's
[Math object](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math) work as well,
including `log`, `exp`, `hypot` and the trigonometric functions. Game systems and other modules can add their own.

### Selection

| Function | Result |
|---|---|
| `tier(value, a, b, ...)` | How many of the thresholds `a`, `b`, ... the value has reached |
| `lookup(index, fallback, a, b, ...)` | `a` if the index is 1, `b` if it is 2, and so on. Otherwise the fallback |
| `between(value, min, max)` | 1 if the value is above `min` and below `max`, otherwise 0 |
| `within(value, min, max)` | Like `between`, but `min` and `max` are included |
| `degrees(total, target, step)` | How many full steps the total is above the target. Below the target it is negative, starting at -1 |

The functions for conditions are listed under [conditions](#conditions), and those for operators under
[operators](#operators).

## Recipes

| Formula | Result |
|---|---|
| `1d20adv + @mod` | Roll with advantage, the same as `2d20kh + @mod` |
| `4d6dl` | Ability score: four dice without the lowest |
| `(tier(@level, 1, 5, 11, 17))d10` | A cantrip that gains a die at levels 5, 11 and 17 |
| `1d(lookup(@rank, 4, 6, 8, 10))` | A die that grows with rank |
| `8d10cs>=7ds=10` | Dice pool in which a 10 gives two successes |
| `8d10cs>=7df=1` | Dice pool in which each 1 cancels a success |
| `8d10x10cs>=7` | Dice pool in which a 10 explodes |
| `let(x, 1d20, x + @mod + (x = 20 ? 10 : 0))` | A natural 20 adds 10 |
| `2d6r<3` | Rerolls each 1 and 2 once |
| `4d6adv<3` | Rolls each 1 and 2 again, but keeps the higher result |
| `(@level)d6adv` | Rolls every die twice and keeps the higher result of each pair |
| `floor(@hp / 5) * 5` | Rounds down to a multiple of 5 |
| `4d6xc` | A 6 is rolled again and added to the die |
| `3d20km + @mod` | The middle one of three dice |
| `degrees(1d20 + @mod, 15, 5)` | 0 for 15 to 19, 1 for 20 to 24, -1 for 10 to 14 |

## When a formula doesn't work

The module passes formulas it doesn't understand to Foundry unchanged, so an error message about the syntax comes from
Foundry. Enable the "Verbose" level in the browser console (F12) to see how the module transformed a formula, or why it
couldn't.

- There can't be a space between a die and its modifiers, or between a function and its parenthesis.
- Put conditions in a bonus field in parentheses: `(@level > 4 ? 2 : 0)`. Game systems add the bonus to a longer
  formula, and without parentheses the rest of that formula becomes part of the condition.
- `d%` doesn't exist, use `d100`.

## Development

Run `npm install` once. The grammar is in `modules/dice/grammar.pegjs`; `npm run grammar` generates the parser from it.
`npm test` runs the tests, which don't need Foundry. It fails if any code in `modules` isn't covered by a test. Pushes to
`main` and pull requests are tested as well.

`npm run build` creates the release package in `dist`, with the script bundled and minified. To release a version, publish
a GitHub release with a tag such as `v1.2.3`. A workflow then runs the tests, builds the package with that version number,
attaches `module.json` and `module.zip` to the release and adds the version to foundryvtt.com. Pre-releases aren't added
there. Running the workflow by hand checks all of this for the version in `module.json` without publishing anything.

The workflow needs the "Package Release Token" from the package's edit page on foundryvtt.com, stored as the repository
secret `FOUNDRY_RELEASE_TOKEN`.
