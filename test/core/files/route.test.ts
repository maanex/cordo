import { describe, expect, test } from 'bun:test'
import { assertCordoRequest, type RouteRequest } from '../../../src/core/files/route'
import { RouteAssumptionFailedError } from '../../../src/errors'


const request = (location: string, source: string) => ({ location, source }) as RouteRequest

describe('assertCordoRequest', () => {
  test('passes when the assumptions hold', () => {
    expect(() => assertCordoRequest(request('guild', 'menu'), { location: 'guild', source: 'menu' })).not.toThrow()
  })

  test('throws when location or source differ', () => {
    expect(() => assertCordoRequest(request('direct', 'button'), { location: 'guild', source: 'button' })).toThrow(RouteAssumptionFailedError)
    expect(() => assertCordoRequest(request('guild', 'button'), { location: 'guild', source: 'menu' })).toThrow(RouteAssumptionFailedError)
  })
})
