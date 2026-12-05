import { spyOn } from 'bun:test'

// cordo warns a lot on purpose. Tests that care about warnings collect them with collectWarnings() from helpers.ts
spyOn(console, 'warn').mockImplementation(() => {})
