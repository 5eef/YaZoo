export function hasNoIndexRule(headers, path) {
  const normalizedHeaders = headers.replace(/\r\n/g, '\n')

  return normalizedHeaders.includes(`/${path}\n  X-Robots-Tag: noindex, nofollow`)
}
