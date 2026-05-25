const STORAGE_ACCESS_TOKEN = 'feedly_access_token'
const STORAGE_REFRESH_TOKEN = 'feedly_refresh_token'
const STORAGE_EXPIRES_AT = 'feedly_expires_at'
const STORAGE_PKCE_VERIFIER = 'feedly_pkce_verifier'

const TOKEN_ENDPOINT = 'https://cloud.feedly.com/v3/auth/token'
const AUTH_ENDPOINT = 'https://cloud.feedly.com/v3/auth/auth'
// Feedly's sandbox client_id for personal/developer use
const CLIENT_ID = 'sandbox'
const REDIRECT_URI = `${window.location.origin}/callback`

async function sha256(plain: string): Promise<ArrayBuffer> {
  const encoder = new TextEncoder()
  return crypto.subtle.digest('SHA-256', encoder.encode(plain))
}

function base64UrlEncode(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

function randomString(len = 64): string {
  const arr = new Uint8Array(len)
  crypto.getRandomValues(arr)
  return base64UrlEncode(arr.buffer)
}

export async function generatePKCE(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomString(64)
  const challenge = base64UrlEncode(await sha256(verifier))
  return { verifier, challenge }
}

export function buildAuthURL(challenge: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: 'https://cloud.feedly.com/subscriptions',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state: randomString(16),
  })
  return `${AUTH_ENDPOINT}?${params}`
}

export async function exchangeCode(code: string, verifier: string): Promise<void> {
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      code,
      code_verifier: verifier,
    }),
  })
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`)
  saveTokens(await res.json())
}

export async function refreshAccessToken(): Promise<void> {
  const rt = localStorage.getItem(STORAGE_REFRESH_TOKEN)
  if (!rt) throw new Error('No refresh token')
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: rt,
      client_id: CLIENT_ID,
    }),
  })
  if (!res.ok) throw new Error(`Token refresh failed: ${res.status}`)
  saveTokens(await res.json())
}

export function saveTokens(data: {
  access_token: string
  refresh_token?: string
  expires_in?: number
}): void {
  localStorage.setItem(STORAGE_ACCESS_TOKEN, data.access_token)
  if (data.refresh_token) localStorage.setItem(STORAGE_REFRESH_TOKEN, data.refresh_token)
  if (data.expires_in) {
    localStorage.setItem(STORAGE_EXPIRES_AT, String(Date.now() + data.expires_in * 1000))
  }
}

export function saveManualToken(token: string): void {
  localStorage.setItem(STORAGE_ACCESS_TOKEN, token)
  localStorage.removeItem(STORAGE_REFRESH_TOKEN)
  localStorage.removeItem(STORAGE_EXPIRES_AT)
}

export function clearTokens(): void {
  localStorage.removeItem(STORAGE_ACCESS_TOKEN)
  localStorage.removeItem(STORAGE_REFRESH_TOKEN)
  localStorage.removeItem(STORAGE_EXPIRES_AT)
  localStorage.removeItem(STORAGE_PKCE_VERIFIER)
}

export async function getAccessToken(): Promise<string | null> {
  const token = localStorage.getItem(STORAGE_ACCESS_TOKEN)
  if (!token) return null
  const expiresAt = Number(localStorage.getItem(STORAGE_EXPIRES_AT) ?? 0)
  // Refresh if less than 5 minutes remaining and we have a refresh token
  if (expiresAt > 0 && Date.now() > expiresAt - 5 * 60 * 1000) {
    try {
      await refreshAccessToken()
      return localStorage.getItem(STORAGE_ACCESS_TOKEN)
    } catch {
      return null
    }
  }
  return token
}

export function hasToken(): boolean {
  return !!localStorage.getItem(STORAGE_ACCESS_TOKEN)
}

export function savePKCEVerifier(verifier: string): void {
  localStorage.setItem(STORAGE_PKCE_VERIFIER, verifier)
}

export function getPKCEVerifier(): string | null {
  return localStorage.getItem(STORAGE_PKCE_VERIFIER)
}
