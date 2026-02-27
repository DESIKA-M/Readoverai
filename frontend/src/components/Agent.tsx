'use client'
import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Sparkles, Minimize2, Maximize2 } from 'lucide-react'

interface Message { role: 'user' | 'assistant'; content: string }
interface AgentProps { transcript: string; summary: string; keywords: string[]; filename: string }

const SUGGESTED = [
  "Explain the key concepts in simple terms",
  "What are the most important points for an exam?",
  "Give me 3 more quiz questions",
  "What topics should I study more?",
  "Summarize this in 5 bullet points",
]

export default function Agent({ transcript, summary, keywords, filename }: AgentProps) {
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', content: 'Hi! I have read through the lecture and I am ready to help. Ask me anything!' }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (text?: string) => {
    const userMsg = text || input.trim()
    if (!userMsg || loading) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, transcript, summary, keywords, history: messages.slice(-6) })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Agent error')
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }])
    } catch (e: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error: ' + e.message }])
    }
    setLoading(false)
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className={`border border-border rounded-2xl overflow-hidden transition-all duration-300 ${minimized ? 'h-12' : ''}`}>
      <div className="flex items-center justify-between px-4 py-3 bg-ink cursor-pointer" onClick={() => setMinimized(!minimized)}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-accent flex items-center justify-center">
            <Sparkles size={12} className="text-white" />
          </div>
          <span className="text-sm font-medium text-paper">Lecture Assistant</span>
          <span className="text-xs text-paper/40 font-mono">· LLaMA 3</span>
        </div>
        <div className="flex items-center gap-2">
          {!minimized && <div className="flex gap-1"><div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /><span className="text-xs text-paper/50">ready</span></div>}
          {minimized ? <Maximize2 size={14} className="text-paper/50" /> : <Minimize2 size={14} className="text-paper/50" />}
        </div>
      </div>
      {!minimized && (
        <>
          <div className="h-72 overflow-y-auto p-4 space-y-3 bg-white">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs ${msg.role === 'assistant' ? 'bg-ink text-paper' : 'bg-accent text-white'}`}>
                  {msg.role === 'assistant' ? <Bot size={13} /> : <User size={13} />}
                </div>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${msg.role === 'assistant' ? 'bg-surface text-ink rounded-tl-sm' : 'bg-ink text-paper rounded-tr-sm'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full bg-ink flex-shrink-0 flex items-center justify-center"><Bot size={13} className="text-paper" /></div>
                <div className="bg-surface rounded-2xl px-4 py-3 flex gap-1 items-center">
                  {[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 bg-muted rounded-full animate-bounce" style={{animationDelay:`${i*0.15}s`}} />)}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
          {messages.length === 1 && (
            <div className="px-4 py-2 bg-surface border-t border-border flex gap-2 overflow-x-auto">
              {SUGGESTED.map((s, i) => (
                <button key={i} onClick={() => send(s)} className="flex-shrink-0 text-xs bg-white border border-border rounded-full px-3 py-1.5 text-muted hover:text-ink whitespace-nowrap">{s}</button>
              ))}
            </div>
          )}
          <div className="flex gap-2 p-3 border-t border-border bg-surface">
            <input type="text" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} placeholder="Ask anything about this lecture..." disabled={loading} className="flex-1 bg-white border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-ink disabled:opacity-50" />
            <button onClick={() => send()} disabled={!input.trim() || loading} className="w-10 h-10 bg-ink rounded-xl flex items-center justify-center disabled:opacity-30 hover:bg-ink/80 flex-shrink-0">
              <Send size={14} className="text-paper" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}