'use client'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { FileText, BookOpen, Tag, HelpCircle, Copy, Check } from 'lucide-react'
import Quiz from './Quiz'
import Agent from './Agent'
import type { Session } from '@/lib/api'

const TABS = [
  { id: 'summary', label: 'Notes', icon: BookOpen },
  { id: 'transcript', label: 'Transcript', icon: FileText },
  { id: 'keywords', label: 'Keywords', icon: Tag },
  { id: 'quiz', label: 'Quiz', icon: HelpCircle },
]

export default function Results({ session }: { session: Session }) {
  const [tab, setTab] = useState('summary')
  const [copied, setCopied] = useState(false)

  const copy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-center justify-between px-4 py-3 bg-surface rounded-xl border border-border text-sm">
        <div className="flex items-center gap-2 text-muted min-w-0">
          <FileText size={14} className="flex-shrink-0" />
          <span className="truncate font-mono text-xs">{session.filename}</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0 ml-3">
          <span className="text-xs text-muted">{session.transcript.split(' ').length} words</span>
          <button
            onClick={() => copy(tab === 'transcript' ? session.transcript : session.summary)}
            className="flex items-center gap-1 text-xs text-muted hover:text-ink transition-colors"
          >
            {copied ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="flex gap-1 bg-surface p-1 rounded-xl border border-border">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === id ? 'bg-ink text-paper shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <Icon size={13} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border p-5 min-h-64">
        {tab === 'summary' && (
          <div className="prose max-w-none">
            <ReactMarkdown>{session.summary}</ReactMarkdown>
          </div>
        )}
        {tab === 'transcript' && (
          <div className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">
            {session.transcript}
          </div>
        )}
        {tab === 'keywords' && (
          <div className="space-y-3">
            <p className="text-sm text-muted">Key concepts extracted from this lecture:</p>
            <div className="flex flex-wrap gap-2">
              {session.keywords?.map((kw, i) => (
                <span key={i} className="px-3 py-1.5 bg-surface border border-border rounded-full text-sm text-ink font-medium hover:bg-ink hover:text-paper transition-all cursor-default">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}
        {tab === 'quiz' && <Quiz questions={session.quiz} />}
      </div>

      <Agent
        transcript={session.transcript}
        summary={session.summary}
        keywords={session.keywords || []}
        filename={session.filename}
      />
    </div>
  )
}
