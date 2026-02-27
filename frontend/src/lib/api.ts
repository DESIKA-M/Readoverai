const API = '/api'

export interface Session {
  id: string
  filename: string
  transcript: string
  summary: string
  keywords: string[]
  quiz: QuizQuestion[]
  created_at: string
}

export interface QuizQuestion {
  question: string
  options: string[]
  answer: number
  explanation: string
}

export interface SessionMeta {
  id: string
  filename: string
  created_at: string
}

export async function uploadAudio(file: File): Promise<Session> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${API}/transcribe`, { method: 'POST', body: form })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Upload failed')
  }
  return res.json()
}

export async function getSessions(): Promise<SessionMeta[]> {
  const res = await fetch(`${API}/sessions`)
  return res.json()
}

export async function getSession(id: string): Promise<Session> {
  const res = await fetch(`${API}/sessions/${id}`)
  if (!res.ok) throw new Error('Session not found')
  return res.json()
}

export async function deleteSession(id: string): Promise<void> {
  await fetch(`${API}/sessions/${id}`, { method: 'DELETE' })
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}
