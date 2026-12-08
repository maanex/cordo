# Private Responses

A private (ephemeral) response is only visible to the user who triggered it. Cordo has three ways to make one:

```ts
// 1. A command whose response is always private
export default defineCordoCommand({
  type: 'chat',
  name: 'balance',
  description: 'Show your balance',
  private: true,
  route
})

// 2. A button that opens a route as a private reply
button()
  .label('Show details')
  .onClick(goto('details', { asReply: true, private: true }))

// 3. A route that is always private, however it is opened
i.render(
  text(`Your balance: ${balance}`),
  enforcePrivateResponse()
)
```

The command's `private` option can also be a function of the raw interaction, e.g. `private: (i) => !!i.guild_id` to be private in servers but not in DMs.

To make all `goto`s private by default, set `functDefaultFlags.goto.private` in your [config](/reference/cordo-config.md#functdefaultflags).

## When it takes effect

Discord only lets you choose this when a **new message** is sent: the first response to a command, a response to a submitted modal, or a `goto` with `asReply: true`. A button or select without `asReply` updates the message it is on, and that message stays as public or private as it was. That's why the button above uses `asReply: true` along with `private: true`.

## Private error messages

Errors from a `run` can be shown privately too, with `run(route, { privateErrorMessage: true })` or `functDefaultFlags.run.privateErrorMessage`. See [Interactions & State](/guide/interactions-and-state.md#run-route-options).
