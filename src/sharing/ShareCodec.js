const toUrl = (value) => value.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const fromUrl = (value) => {
  const restored = value.replaceAll('-', '+').replaceAll('_', '/')
  return restored + '='.repeat((4 - (restored.length % 4)) % 4)
}

export class ShareCodec {
  encode(payload) {
    const bytes = new TextEncoder().encode(JSON.stringify(payload))
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return toUrl(btoa(binary))
  }

  decode(code) {
    const binary = atob(fromUrl(code))
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  }

  url(payload) {
    const url = new URL(window.location.href)
    url.search = ''
    url.hash = `share=${this.encode(payload)}`
    return url.toString()
  }

  read() {
    return window.location.hash.startsWith('#share=')
      ? this.decode(window.location.hash.slice(7))
      : null
  }
}
