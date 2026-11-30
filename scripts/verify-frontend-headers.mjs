import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const requiredHeaders = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-frame-options': null,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': null,
  'content-security-policy': null,
}

const target = process.argv[2] ?? 'infra/nginx/frontend.conf'

if (/^https?:\/\//i.test(target)) {
  const response = await fetch(target, { method: 'GET', redirect: 'manual' })
  const url = new URL(target)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  assertHeaders(Object.fromEntries(response.headers.entries()), url.protocol === 'https:' && !local)
} else {
  const repoRoot = await realpath(fileURLToPath(new URL('..', import.meta.url)))
  const configRoot = resolve(repoRoot, 'infra/nginx')
  if (relative(configRoot, await realpath(configRoot))) throw new Error('Expected a real Nginx configuration directory')
  const candidate = resolve(repoRoot, target)
  assertConfigPath(configRoot, candidate)
  const canonicalPath = await realpath(candidate)
  assertConfigPath(configRoot, canonicalPath)
  const file = await open(canonicalPath, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  let contents
  try {
    if (!(await file.stat()).isFile()) throw new Error('Expected an Nginx configuration file')
    contents = await file.readFile('utf8')
  } finally {
    await file.close()
  }
  const headers = {}

  for (const match of contents.matchAll(/add_header\s+([A-Za-z-]+)\s+"([^"]+)"/g)) {
    headers[match[1].toLowerCase()] = match[2]
  }

  if (headers['strict-transport-security'] === '$yazoo_hsts') {
    if (!contents.includes('map "$host:$yazoo_forwarded_proto" $yazoo_hsts') || !contents.includes('~:https$ "max-age=31536000; includeSubDomains";') || !contents.includes('~^(localhost|127\\.0\\.0\\.1|\\[::1\\]): "";')) {
      throw new Error('HSTS must be restricted to HTTPS and exclude local hosts')
    }
    headers['strict-transport-security'] = requiredHeaders['strict-transport-security']
  }

  assertHeaders(headers)
}

function assertConfigPath(root, candidate) {
  const path = relative(root, candidate)
  if (!path || path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path) || !path.endsWith('.conf')) {
    throw new Error('Expected a .conf file inside infra/nginx')
  }
}

function assertHeaders(headers, requireHsts = true) {
  const missing = []

  for (const [name, expectedValue] of Object.entries(requiredHeaders)) {
    if (name === 'strict-transport-security' && !requireHsts) {
      if (headers[name]) missing.push('HSTS must be absent on HTTP and local hosts')
      continue
    }
    const actual = headers[name]

    if (!actual) {
      missing.push(name)
      continue
    }

    if (expectedValue !== null && actual !== expectedValue) {
      missing.push(`${name} expected "${expectedValue}" got "${actual}"`)
    }
  }

  if (headers['strict-transport-security']?.includes('preload')) {
    missing.push('strict-transport-security must not include preload before subdomains are fully controlled')
  }

  if (missing.length > 0) {
    console.error(`Header verification failed: ${missing.join('; ')}`)
    process.exit(1)
  }

  console.log('Frontend security headers verified.')
}
