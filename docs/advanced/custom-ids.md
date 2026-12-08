# Custom IDs

This page explains how Cordo encodes functs into a component's `custom_id`, and how it reads them back when Discord sends an interaction. You don't need it to use Cordo. It's for debugging, and for working on Cordo itself. The encoding lives in `src/functions/compiler.ts`.

## Why

Discord gives every button, select and modal a `custom_id` of at most 100 characters. It's the only state Discord sends back when the component is used. Cordo is stateless, so everything a component needs to do must fit into that string:
- the route the component was rendered on;
- the functs (`goto`, `run`) attached to it, with their flags and route params;
- any `value()`s.

## Layout

Take a button rendered on the route `shop/[item]`, with `item` set to `premium-membership` (registered as a constant with `Cordo.registerConstants`), and these functs:

```ts
[
  run('stats/track', { wait: true }),
  goto('shop/premium-membership/buy', { private: true }),
  value('a/b')
]
```

Its `custom_id` is made up like this:

```
58$100300200\000|0/a\/b1
││││  │  │  │   │ │    └── component id
││││  │  │  │   │ └─────── argument: the value 'a/b', escaped
││││  │  │  │   └───────── argument: same as argument 0, the goto's [item]
││││  │  │  └───────────── argument: constant 0, the current route's [item]
││││  │  └──────────────── route: shop/[item]/buy, for the goto
││││  └─────────────────── route: stats/track, for the run
│││└────────────────────── route: shop/[item], the current route
││└─────────────────────── version marker
│└──────────────────────── header: goto with private
└───────────────────────── header: run with wait
```

The parts in order:

| Part | Example | Meaning |
|---|---|---|
| Header | `5` `8` | One character per `goto`/`run`, in order |
| Version | `$` | Separates the header from the routes, and marks the format version |
| Routes | `100` `300` `200` | The current route, then the target route of each funct |
| Arguments | `\000` `\|0` `/a\/b` | Route params, in order, then the `value()`s |
| Component id | `1` | Keeps ids unique within one message |

### Header

Each funct takes one character from Cordo's base64 alphabet (`0-9`, `a-z`, `A-Z`, `-`, `_`). That character holds 6 bits: `flags << 2 | type`.

- **Type** (2 bits): `0` is `goto`, `1` is `run`.
- **Flags** (4 bits):

| Bit | `goto` | `run` |
|---|---|---|
| `1` | `asReply` | `wait` |
| `2` | `private` | `continueOnError` |
| `4` | `disableComponents` | `privateErrorMessage` |

In the example, `5` is `1 << 2 | 1`: a `run` with `wait`. `8` is `2 << 2 | 0`: a `goto` with `private`.

### Version marker

The first `$` ends the header. Ids without a `$` are ignored, so it also works as a format version. If the format ever changes in a way old ids can't be read, this character changes too. Components on messages that were already sent would then stop working.

### Routes

Each route is written as its 3-character id from the [lockfile](/reference/lockfile.md) instead of its path. The first id is always the route the component was rendered on, so relative paths and [error boundaries](/reference/error-boundary.md) work when the component is used. If there is no current route, or it can't be resolved, it's written as `###`. After that comes one id per funct, in header order.

Because ids come from the lockfile, renaming or moving a route file keeps its id. Deleting a route breaks components that point to it: Cordo stops reading at the first route it no longer knows.

### Arguments

The arguments are, in order:
1. the params of the current route;
2. the params of each funct's route;
3. the `value()`s.

Each argument starts with a character that says how to read it:

| Prefix | Form | Meaning |
|---|---|---|
| `/` | `/text` | Plain text, up to the next prefix |
| `\` | `\` + 3 characters | An entry from the lockfile's constant table (see `Cordo.registerConstants`) |
| `\|` | `\|` + 1 character | The same value as an earlier route param, by position |

For each argument Cordo picks, in this order:
1. a reference, if a route param earlier in the id has the same value;
2. a constant, if the value is registered;
3. plain text.

In the example:
- `\000` is constant 0, `premium-membership`, as the current route's `item` param.
- `|0` repeats argument 0 for the `goto`'s `item` param.
- `/a\/b` is the value `a/b`.

#### Escaping

Plain text can contain the three prefix characters, so inside plain text they're written with a backslash: `\/`, `\|` and `\\`. This can't be mistaken for a constant, because constant ids only use the base64 alphabet. Escaping costs one extra character per escaped character, and nothing for other values.

### Component id

The last character is a counter that goes up for every component in a render. Discord requires every `custom_id` in a message to be unique, and two buttons with the same functs would otherwise get the same id.

## Reading an id back

When an interaction arrives, Cordo:
1. ignores the id if it's empty, starts with `!`, or has no `$`;
2. reads one header character per funct before the `$`;
3. reads the current route and one route per funct, 3 characters each;
4. splits the rest, minus the last character, into arguments at each unescaped prefix;
5. walks each route's path and fills its `[param]` segments with the next arguments;
6. returns the remaining arguments as values.

The result is the current route (which becomes the working directory), the list of functs to run, and the values.

## Overriding a component's id

Buttons, selects, menu items, modals and their inputs have an `.advanced.overrideCustomId(customId: string)` method, which sets the `custom_id` that is sent to Discord as is.

> [!WARNING]
> An overridden id carries no functs, so `.onClick()` and `.onSubmit()` handlers on the component don't run, and its `.as()` id is ignored. When Discord sends the id back, Cordo reads it like any other id (see below), so unless it happens to follow this format, Cordo only acknowledges the interaction. Use this only if you handle these interactions yourself.

## Special cases

- **Components without functs** get `!` plus the component id. Cordo ignores them, and acknowledges the interaction so Discord doesn't show an error.
- **Headless mode** has no routes to point to, so every component gets a random no-op id like `!_headless_3f9a1c02be4d`.
- **Over 100 characters**: Cordo doesn't cut the id, because a cut id would decode to the wrong route or values. It renders a no-op id instead and logs an `invalidCustomId` warning. Shorter params, fewer values, or [registered constants](/reference/cordo.md#cordo-registerconstants-constants) make room.
- **Select options and modal fields** use the same format. Each option's `value` is an id holding that option's functs plus its value. When a select is used, Cordo decodes the chosen options first, and then the select's own `custom_id`.
