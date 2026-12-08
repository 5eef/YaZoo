import assert from 'node:assert/strict'
import test from 'node:test'

import { hasNoIndexRule } from '../../frontend/scripts/staticSeoHeaders.mjs'

test('detects noindex rules with LF and CRLF line endings', () => {
  const rule = '/profile/*'
  const header = '  X-Robots-Tag: noindex, nofollow'

  assert.equal(hasNoIndexRule(`${rule}\n${header}\n`, 'profile/*'), true)
  assert.equal(hasNoIndexRule(`${rule}\r\n${header}\r\n`, 'profile/*'), true)
})
