// Normal builds keep lazy-loading relative URLs. The portable file embeds the
// same assets and only decodes each one when a screen actually requests it.
const decoded = new Map<string, string>()
export function media(file: string) {
  if (import.meta.env.MODE !== 'offline') return './' + file
  const previous = decoded.get(file)
  if (previous) return previous
  const tag = document.getElementById('asset:' + file)
  if (!tag?.textContent) throw Error('Missing embedded file: ' + file)
  const binary = atob(tag.textContent)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  const url = URL.createObjectURL(new Blob([bytes], { type: tag.dataset.mime }))
  decoded.set(file, url)
  tag.remove()
  return url
}

export const coverImage = (id: string) => media('works/' + id + '.webp')
