'use client'
import { useState, useEffect, useRef } from 'react'
import { Trash2, Clock, ChevronRight, Zap, Youtube, Upload, AlertCircle, CheckCircle } from 'lucide-react'
import UploadZone from '@/components/UploadZone'
import Processing from '@/components/Processing'
import Results from '@/components/Results'
import { uploadAudio, getSessions, getSession, deleteSession, formatDate } from '@/lib/api'
import type { Session, SessionMeta } from '@/lib/api'

const PROCESSING_STAGES = [
  'Preprocessing audio...',
  'Transcribing with Whisper...',
  'Generating structured notes...',
  'Extracting keywords...',
  'Building quiz questions...',
]


interface VideoInfo {
  title: string
  duration_str: string
  thumbnail: string
  uploader: string
  too_long: boolean
}

export default function Home() {
  const [session, setSession] = useState<Session | null>(null)
  const [processing, setProcessing] = useState(false)
  const [stage, setStage] = useState('')
  const [filename, setFilename] = useState('')
  const [error, setError] = useState('')
  const [history, setHistory] = useState<SessionMeta[]>([])
  const [showHistory, setShowHistory] = useState(false)

  const [inputMode, setInputMode] = useState<'file' | 'youtube'>('file')
  const [ytUrl, setYtUrl] = useState('')
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null)
  const [fetchingInfo, setFetchingInfo] = useState(false)
  const infoTimeout = useRef<NodeJS.Timeout>()

  useEffect(() => {
    getSessions().then(setHistory).catch(() => {})
  }, [])

  useEffect(() => {
    if (!ytUrl || (!ytUrl.includes('youtube.com') && !ytUrl.includes('youtu.be'))) {
      setVideoInfo(null)
      return
    }
    clearTimeout(infoTimeout.current)
    infoTimeout.current = setTimeout(async () => {
      setFetchingInfo(true)
      try {
        const res = await fetch(`/api/youtube/info?url=${encodeURIComponent(ytUrl)}`)
        if (res.ok) setVideoInfo(await res.json())
      } catch {}
      setFetchingInfo(false)
    }, 800)
  }, [ytUrl])

  const startProcessing = (name: string) => {
    setError('')
    setSession(null)
    setProcessing(true)
    setFilename(name)
    let stageIdx = 0
    setStage(PROCESSING_STAGES[0])
    return setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, PROCESSING_STAGES.length - 1)
      setStage(PROCESSING_STAGES[stageIdx])
    }, 8000)
  }

  const handleUpload = async (file: File) => {
    const interval = startProcessing(file.name)
    try {
      const result = await uploadAudio(file)
      clearInterval(interval)
      setProcessing(false)
      setSession(result)
      setHistory(prev => [{ id: result.id, filename: result.filename, created_at: result.created_at }, ...prev])
    } catch (e: any) {
      clearInterval(interval)
      setProcessing(false)
      setError(e.message || 'Upload failed.')
    }
  }

  const handleYouTube = async () => {
    if (!ytUrl) return
    const interval = startProcessing(videoInfo?.title || 'YouTube video')
    try {
      const res = await fetch('/api/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: ytUrl, format:"webm" })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'YouTube processing failed')
      clearInterval(interval)
      setProcessing(false)
      setSession(data)
      setHistory(prev => [{ id: data.id, filename: data.filename, created_at: data.created_at }, ...prev])
      setYtUrl('')
      setVideoInfo(null)
    } catch (e: any) {
      clearInterval(interval)
      setProcessing(false)
      setError(e.message)
    }
  }

  const loadSession = async (id: string) => {
    try {
      const s = await getSession(id)
      setSession(s)
      setShowHistory(false)
    } catch {
      setError('Could not load session.')
    }
  }

  const removeSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await deleteSession(id)
    setHistory(prev => prev.filter(s => s.id !== id))
    if (session?.id === id) setSession(null)
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-border bg-paper/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-ink rounded-lg flex items-center justify-center">
              <Zap size={14} className="text-paper" />
            </div>
            <span className="font-display text-lg text-ink">ReadOver</span>
            <span className="text-xs bg-accent text-white px-2 py-0.5 rounded-full font-mono">AI</span>
          </div>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors"
          >
            <Clock size={14} />
            History
            {history.length > 0 && (
              <span className="bg-ink text-paper text-xs w-4 h-4 rounded-full flex items-center justify-center">
                {history.length}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            {!session && !processing && (
              <div className="space-y-2 mb-4">
                <h1 className="font-display text-4xl leading-tight text-ink">
                  Turn lectures<br />
                  into <span className="italic text-accent">notes.</span>
                </h1>
                <p className="text-sm text-muted leading-relaxed">
                  Upload audio or paste a YouTube link — get transcript, notes, keywords, and a quiz instantly.
                </p>
              </div>
            )}

            {!processing && (
              <>
                {/* Mode toggle */}
                <div className="flex gap-1 bg-surface p-1 rounded-xl border border-border">
                  <button
                    onClick={() => setInputMode('file')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                      inputMode === 'file' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Upload size={13} /> Upload File
                  </button>
                  <button
                    onClick={() => setInputMode('youtube')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                      inputMode === 'youtube' ? 'bg-red-600 text-white' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Youtube size={13} /> YouTube
                  </button>
                </div>

                {inputMode === 'file' && (
                  <UploadZone onUpload={handleUpload} disabled={processing} />
                )}

                {inputMode === 'youtube' && (
                  <div className="space-y-3">
                    <div className="relative">
                      <input
                        type="text"
                        value={ytUrl}
                        onChange={e => setYtUrl(e.target.value)}
                        placeholder="Paste YouTube URL..."
                        className="w-full border-2 border-border rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:border-ink transition-colors pr-10 font-mono"
                      />
                      {fetchingInfo && (
                        <div className="absolute right-3 top-3.5 w-4 h-4 border-2 border-ink border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>

                    {videoInfo && (
                      <div className={`rounded-xl border p-3 text-sm animate-fade-in ${
                        videoInfo.too_long ? 'border-amber-300 bg-amber-50' : 'border-green-300 bg-green-50'
                      }`}>
                        <div className="flex gap-3">
                          {videoInfo.thumbnail && (
                            <img src={videoInfo.thumbnail} alt="" className="w-16 h-10 object-cover rounded-lg flex-shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-ink truncate">{videoInfo.title}</p>
                            <p className="text-xs text-muted">{videoInfo.uploader} · {videoInfo.duration_str}</p>
                          </div>
                        </div>
                        {videoInfo.too_long && (
                          <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-700">
                            <AlertCircle size={12} />
                            Video is over 30 mins — may exceed Groq 25MB limit
                          </div>
                        )}
                        {!videoInfo.too_long && (
                          <div className="flex items-center gap-1.5 mt-2 text-xs text-green-700">
                            <CheckCircle size={12} />
                            Good length — ready to process
                          </div>
                        )}
                      </div>
                    )}


                    <button
                      onClick={handleYouTube}
                      disabled={!ytUrl || fetchingInfo}
                      className="w-full bg-red-600 text-white py-3 rounded-xl text-sm font-medium disabled:opacity-40 hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <Youtube size={15} />
                      Process YouTube Video
                    </button>
                  </div>
                )}
              </>
            )}

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                <strong>Error:</strong> {error}
              </div>
            )}

            {processing && <Processing filename={filename} stage={stage} />}

            {session && !processing && (
              <button
                onClick={() => { setSession(null); setError('') }}
                className="w-full border border-border rounded-xl py-3 text-sm text-muted hover:text-ink hover:border-ink/40 transition-all"
              >
                Process another file
              </button>
            )}

            {!session && !processing && (
              <div className="border border-border rounded-xl p-4 space-y-2.5">
                <p className="text-xs font-mono text-muted uppercase tracking-wider">Pipeline</p>
                {[
                  ['01', 'yt-dlp', 'YouTube DL'],
                  ['02', 'Whisper Large-v3', 'ASR'],
                  ['03', 'LLaMA 3 8B', 'Summarization'],
                  ['04', 'LLaMA 3 8B', 'Quiz Generation'],
                  ['05', 'SQLite', 'Session Storage'],
                ].map(([n, name, type]) => (
                  <div key={n} className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-muted/50 w-4">{n}</span>
                    <span className="text-ink font-medium flex-1">{name}</span>
                    <span className="text-muted/60 bg-surface px-2 py-0.5 rounded-full">{type}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            {session && !processing && <Results session={session} />}
            {!session && !processing && (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-3 py-20">
                  <div className="w-20 h-20 rounded-3xl bg-surface border border-border flex items-center justify-center mx-auto">
                    <div className="flex items-end gap-0.5 h-8">
                      {[3, 6, 4, 8, 5, 7, 3, 6].map((h, i) => (
                        <div key={i} className="w-1.5 bg-border rounded-full" style={{ height: `${h * 4}px` }} />
                      ))}
                    </div>
                  </div>
                  <p className="text-muted text-sm">Your results will appear here</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {showHistory && (
          <div className="fixed inset-0 bg-ink/20 backdrop-blur-sm z-20" onClick={() => setShowHistory(false)}>
            <div
              className="absolute right-0 top-0 h-full w-80 bg-paper border-l border-border shadow-2xl p-6 overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <h2 className="font-display text-xl text-ink mb-4">History</h2>
              {history.length === 0 ? (
                <p className="text-sm text-muted">No sessions yet.</p>
              ) : (
                <div className="space-y-2">
                  {history.map(s => (
                    <div
                      key={s.id}
                      onClick={() => loadSession(s.id)}
                      className="group flex items-center gap-3 p-3 rounded-xl border border-border hover:border-ink/30 hover:bg-surface cursor-pointer transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{s.filename}</p>
                        <p className="text-xs text-muted">{formatDate(s.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={(e) => removeSession(s.id, e)}
                          className="p-1 text-muted/40 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                        <ChevronRight size={14} className="text-muted/40" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
