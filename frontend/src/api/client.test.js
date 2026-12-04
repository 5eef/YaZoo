import axios from 'axios'
import { describe, expect, it, vi } from 'vitest'

import api, { ensureCsrfCookie } from './client'
import { invalidateSessionRequests } from './sessionEpoch'

describe('api client', () => {
  it('rejects a late successful response from the previous account', async () => {
    let finish
    const result = api.get('/users/1', { adapter: config => new Promise(resolve => {
      finish = () => resolve({ config, status: 200, data: { private: true } })
    }) }).catch(error => error)
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'))
    invalidateSessionRequests()
    finish()
    expect(axios.isCancel(await result)).toBe(true)
  })
  it('envoie le jeton XSRF pour les mutations entre les ports locaux', () => {
    expect(api.defaults.withCredentials).toBe(true)
    expect(api.defaults.withXSRFToken).toBe(true)
    expect(api.defaults.timeout).toBe(30000)
  })

  it('borne la recuperation du cookie CSRF sans retry automatique', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValueOnce({})

    await ensureCsrfCookie()

    expect(get).toHaveBeenCalledWith(
      expect.stringContaining('/sanctum/csrf-cookie'),
      expect.objectContaining({ timeout: 10000 }),
    )
    get.mockRestore()
  })

  it('refreshes a missing CSRF cookie before concurrent same-origin writes', async () => {
    document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
    let finishRefresh
    const get = vi.spyOn(axios, 'get').mockImplementationOnce(() => new Promise(resolve => {
      finishRefresh = resolve
    }))
    const adapter = vi.fn(async config => ({ config, status: 200 }))

    try {
      const config = { baseURL: '/api', adapter }
      const follow = api.post('/users/2/follow', {}, config)
      const logout = api.post('/auth/logout', {}, config)
      await vi.waitFor(() => expect(finishRefresh).toBeTypeOf('function'))
      expect(adapter).not.toHaveBeenCalled()
      finishRefresh({})
      await Promise.all([follow, logout])
      expect(get).toHaveBeenCalledTimes(1)
      expect(adapter).toHaveBeenCalledTimes(2)
    } finally {
      get.mockRestore()
    }
  })
  it('retries once after the server rejects an invalid token before writing', async () => {
    document.cookie = 'XSRF-TOKEN=old; path=/'
    const get = vi.spyOn(axios, 'get').mockResolvedValueOnce({})
    const adapter = vi.fn(async config => {
      throw { config, response: { status: 419, data: { message: 'Token CSRF invalide.' } } }
    })

    try {
      await expect(api.post('/users/2/follow', {}, { baseURL: '/api', adapter }))
        .rejects.toMatchObject({ response: { status: 419 } })
      expect(get).toHaveBeenCalledTimes(1)
      expect(adapter).toHaveBeenCalledTimes(2)
    } finally {
      document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
      get.mockRestore()
    }
  })

})
