# Lockfile (`cordo.lock`)

> [!WARNING]
> Cordo generates and updates this file automatically. Don't edit it by hand: changing or removing entries breaks the buttons and selects on messages you have already sent. This page only explains what the file is. You never need to touch it yourself, just commit it to version control.

The `cordo.lock` file is an auto-generated state file that manages route minification and string compression.

Discord enforces a strict limit of 100 characters on the `custom_id` field of any interactive component (like a button or select menu). Since Cordo encodes the entire route path, parameters, and attached funct flags into this single string, 100 characters is often not enough for deep application states.

To solve this, Cordo minifies your routing tree. When `Cordo.mountCordo()` runs, it scans your `routes` directory and assigns a unique 3-character ID (like `a00`, `b00`) to every route file. This mapping is saved in the lockfile. 

When Cordo renders a button that triggers a route, it sends the 3-character ID to Discord instead of the full path. When Discord sends the interaction back, Cordo uses the lockfile to decompress the ID back into the full route path.

## Sections

### 1. `[routes]`
A mapping of 3-character IDs to your route strings.
```ini
[routes]
000 command/help.ts
100 settings/notifications/index.ts
```

### 2. `[lut]` (Look Up Table)
Stores string constants registered with [`Cordo.registerConstants()`](/reference/cordo.md#cordo-registerconstants-constants) so Cordo can compress frequently repeated route parameters down to a 3-character ID:

```ini
[lut]
000 steam
100 epic
200 xbox
300 playstation
```
