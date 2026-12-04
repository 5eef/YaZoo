import axios from 'axios'
import { getSessionEpoch } from './sessionEpoch'
import { classifyApiError } from './classifyError'

import { getErrorMessage } from '../utils/getErrorMessage'
import { getApiBaseUrl, getBackendBaseUrl } from '../lib/appConfig'
import { getCurrentLocale, translate } from '../lib/i18n'
import { getCurrentSocketId } from '../lib/realtime'
import { emitErrorToast } from '../lib/toastBus'

export const AUTH_SESSION_EXPIRED_EVENT = 'yazoo:auth-session-expired'

const API_TIMEOUT_MS = 30000
const CSRF_TIMEOUT_MS = 10000

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: API_TIMEOUT_MS,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

export const ensureCsrfCookie = () =>
  axios.get(`${getBackendBaseUrl()}/sanctum/csrf-cookie`, {
    withCredentials: true,
    timeout: CSRF_TIMEOUT_MS,
    headers: {
      Accept: 'application/json',
    },
  })

let csrfRefresh

function refreshCsrfCookie() {
  csrfRefresh ??= ensureCsrfCookie().finally(() => { csrfRefresh = undefined })
  return csrfRefresh
}

api.interceptors.request.use(async (config) => {
  config.sessionEpoch = getSessionEpoch()
  const isMutation = !['get', 'head', 'options'].includes(String(config.method ?? 'get').toLowerCase())
  if (isMutation && typeof document !== 'undefined' &&
      new URL(config.baseURL, document.baseURI).origin === globalThis.location.origin &&
      !/(?:^|;\s*)XSRF-TOKEN=[^;]+/.test(document.cookie)) {
    await refreshCsrfCookie()
    if (config.sessionEpoch !== getSessionEpoch()) {
      throw new axios.CanceledError('Obsolete account request')
    }
  }
  // A demo mutation may still be processing behind the proxy at 30 seconds.
  // Wait for its response; never automatically replay a write.
  if (isMutation && config.timeout === API_TIMEOUT_MS) config.timeout = 75000
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.delete === 'function') {
      config.headers.delete('Content-Type')
    } else {
      delete config.headers['Content-Type']
    }
  }

  const socketId = getCurrentSocketId()
  const locale = getCurrentLocale()

  if (typeof config.headers?.set === 'function') {
    config.headers.set('Accept-Language', locale)
  } else {
    config.headers = {
      ...(config.headers ?? {}),
      'Accept-Language': locale,
    }
  }

  if (socketId) {
    if (typeof config.headers?.set === 'function') {
      config.headers.set('X-Socket-ID', socketId)
    } else {
      config.headers = {
        ...(config.headers ?? {}),
        'X-Socket-ID': socketId,
      }
    }
  }

  return config
})

api.interceptors.response.use(
  (response) => response.config.sessionEpoch === getSessionEpoch()
    ? response
    : Promise.reject(new axios.CanceledError('Obsolete account response')),
  async (error) => {
    if (error?.config && error.config.sessionEpoch !== getSessionEpoch()) {
      return Promise.reject(new axios.CanceledError('Obsolete account response'))
    }
    const config = error?.config
    // This exact rejection comes from middleware before the controller runs.
    if (config && !config.csrfRetried && error.response?.status === 419 &&
        error.response.data?.message === 'Token CSRF invalide.') {
      await refreshCsrfCookie()
      if (config.sessionEpoch !== getSessionEpoch()) {
        throw new axios.CanceledError('Obsolete account request')
      }
      return api.request({ ...config, csrfRetried: true })
    }
    if (shouldEmitAuthSessionExpired(error)) {
      globalThis.dispatchEvent?.(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT))
    }

    if (shouldShowGlobalErrorToast(error)) {
      emitErrorToast(
        getErrorMessage(error, getGlobalFallbackMessage(error)),
      )
    }

    return Promise.reject(error)
  },
)

function shouldEmitAuthSessionExpired(error) {
  if (error?.config?.skipAuthSessionExpired) {
    return false
  }

  if (error?.response?.status !== 401) {
    return false
  }

  const requestUrl = String(error?.config?.url ?? '')

  return !['/auth/login', '/auth/register', '/auth/me'].some((segment) =>
    requestUrl.includes(segment),
  )
}

function shouldShowGlobalErrorToast(error) {
  if (error?.config?.skipGlobalErrorToast) {
    return false
  }

  if (error?.response?.data?.code === 'DEMO_BACKEND_WAKING' ||
      error?.response?.data?.error === 'showcase.registration_disabled') {
    return false
  }

  const status = error?.response?.status
  const requestUrl = String(error?.config?.url ?? '')

  if (!status) {
    return true
  }

  if (status === 401) {
    return !['/auth/login', '/auth/register', '/auth/me'].some((segment) =>
      requestUrl.includes(segment),
    )
  }

  return status === 429 || status >= 500
}

function getGlobalFallbackMessage(error) {
  const locale = getCurrentLocale()
  return translate(locale, `errors.${classifyApiError(error)}`)
}

export default api
