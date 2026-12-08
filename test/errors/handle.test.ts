import { describe, expect, mock, test } from 'bun:test'
import { HandleErrors } from '../../src/errors/handle'
import { CordoError } from '../../src/errors'
import { defineCordoErrorBoundary, type CordoErrorHandler } from '../../src/core/files/error-boundary'
import type { RouteRequest } from '../../src/core'
import { createConfig, createLockfile, inContext } from '../helpers'


const request = {} as RouteRequest

function setup(boundaries: Record<string, CordoErrorHandler>, config = createConfig()) {
  const lockfile = createLockfile({
    routes: [ 'index', 'shop/index', 'shop/[item]/buy', 'other' ],
    errorBoundaries: Object.entries(boundaries).map(([ path, handler ]) => ({
      path,
      filePath: `${path}/error.ts`,
      impl: defineCordoErrorBoundary(handler)
    }))
  })
  return (cwd: string, error: Error) => inContext(() => HandleErrors.thrownOnRoute(error, request), { lockfile, cwd, config })
}

describe('thrownOnRoute', () => {
  test('the closest boundary handles the error', async () => {
    const root = mock()
    const shop = mock()
    const item = mock()
    const throwOn = setup({ '': root, shop, 'shop/[item]': item })

    const error = new Error('x')
    await throwOn('shop/5/buy', error)
    expect(item).toHaveBeenCalledWith(error, request)
    expect(shop).not.toHaveBeenCalled()
    expect(root).not.toHaveBeenCalled()
  })

  test('boundaries in folders below the route are ignored', async () => {
    const root = mock()
    const deep = mock()
    const deeper = mock()
    const throwOn = setup({ '': root, 'shop/deep': deep, 'shop/[item]/buy/deeper': deeper })

    await throwOn('shop', new Error('x'))
    await throwOn('shop/5/buy', new Error('y'))
    expect(root).toHaveBeenCalledTimes(2)
    expect(deep).not.toHaveBeenCalled()
    expect(deeper).not.toHaveBeenCalled()
  })

  test('boundaries in unrelated folders are ignored', async () => {
    const root = mock()
    const shop = mock()
    await setup({ '': root, shop })('other', new Error('x'))
    expect(root).toHaveBeenCalled()
    expect(shop).not.toHaveBeenCalled()
  })

  test('an error thrown in a boundary goes to the next boundary up', async () => {
    const second = new Error('second')
    const root = mock()
    const shop = mock(() => { throw second })
    await setup({ '': root, shop })('shop', new Error('first'))
    expect(root).toHaveBeenCalledWith(second, request)
  })

  test('async boundaries can rethrow too', async () => {
    const second = new Error('second')
    const root = mock()
    const shop = mock(() => Promise.reject(second))
    await setup({ '': root, shop })('shop', new Error('first'))
    expect(root).toHaveBeenCalledWith(second, request)
  })

  test('without boundaries the captureUnhandledErrors hook gets the error', async () => {
    const hook = mock(() => null)
    const error = new Error('x')
    await setup({}, createConfig({ hooks: { captureUnhandledErrors: hook } }))('shop', error)
    expect(hook).toHaveBeenCalledWith(error, { request })
  })

  test('unhandled cordo errors are only logged', async () => {
    const error = mock()
    const logger = { debug: mock(), info: mock(), warn: mock(), error }
    await setup({}, createConfig({ logger }))('shop', new CordoError('Name', 'message'))
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0][0]).toStartWith('No error handler found for Name: message')
  })

  test('unhandled other errors are rethrown', async () => {
    const error = new Error('x')
    await expect(setup({})('shop', error)).rejects.toBe(error)
  })

  test('an error rethrown by the last boundary is rethrown', async () => {
    const error = new Error('from boundary')
    const throwOn = setup({ '': () => { throw error } })
    await expect(throwOn('shop', new Error('x'))).rejects.toBe(error)
  })
})

describe('handleUnroutableError', () => {
  const invoker = { funct: 'goto' as const, path: 'x', flags: 0, interaction: {} as any }

  test('goes to the captureUnroutableErrors hook', () => {
    const hook = mock(() => null)
    const error = new Error('x')
    inContext(() => HandleErrors.handleUnroutableError(error, invoker), { config: createConfig({ hooks: { captureUnroutableErrors: hook } }) })
    expect(hook).toHaveBeenCalledWith(error, { invoker })
  })

  test('falls back to captureUnhandledErrors when the unroutable hook throws', () => {
    const fallback = mock(() => null)
    const config = createConfig({
      hooks: {
        captureUnroutableErrors: () => { throw new Error('hook broke') },
        captureUnhandledErrors: fallback
      }
    })
    inContext(() => HandleErrors.handleUnroutableError(new Error('x'), invoker), { config })
    expect(fallback).toHaveBeenCalled()
  })

  test('rethrows non cordo errors without hooks', () => {
    expect(() => inContext(() => HandleErrors.handleUnroutableError(new Error('x'), invoker))).toThrow('x')
  })
})
