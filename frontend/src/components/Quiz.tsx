'use client'
import { useState } from 'react'
import { CheckCircle, XCircle, ChevronRight } from 'lucide-react'
import type { QuizQuestion } from '@/lib/api'

export default function Quiz({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})
  const [current, setCurrent] = useState(0)

  if (!questions?.length) return (
    <div className="text-center py-8 text-muted text-sm">No quiz questions generated.</div>
  )

  const q = questions[current]
  const selected = answers[current]
  const isRevealed = revealed[current]
  const score = Object.entries(answers).filter(
    ([i, a]) => questions[parseInt(i)]?.answer === a
  ).length

  const select = (idx: number) => {
    if (isRevealed) return
    setAnswers(prev => ({ ...prev, [current]: idx }))
  }

  const reveal = () => {
    if (selected === undefined) return
    setRevealed(prev => ({ ...prev, [current]: true }))
  }

  const allDone = Object.keys(revealed).length === questions.length

  return (
    <div className="space-y-6">
      {/* Score header */}
      {allDone && (
        <div className="bg-ink text-paper rounded-xl p-4 text-center animate-slide-up">
          <p className="font-display text-2xl">{score}/{questions.length}</p>
          <p className="text-sm text-paper/60 mt-1">
            {score === questions.length ? '🎉 Perfect score!' : score >= questions.length / 2 ? '📚 Good work!' : '💪 Keep studying!'}
          </p>
        </div>
      )}

      {/* Question nav dots */}
      <div className="flex gap-2 justify-center">
        {questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`w-2 h-2 rounded-full transition-all ${
              i === current ? 'bg-ink w-6' :
              revealed[i] ? (answers[i] === questions[i].answer ? 'bg-green-500' : 'bg-red-400') :
              'bg-border'
            }`}
          />
        ))}
      </div>

      {/* Question */}
      <div className="bg-surface rounded-xl p-5 border border-border">
        <div className="flex items-start justify-between gap-3 mb-4">
          <p className="font-medium text-ink leading-relaxed">{q.question}</p>
          <span className="text-xs text-muted bg-border px-2 py-1 rounded-full flex-shrink-0">
            {current + 1}/{questions.length}
          </span>
        </div>

        <div className="space-y-2">
          {q.options.map((opt, i) => {
            const isSelected = selected === i
            const isCorrect = q.answer === i
            let style = 'border-border text-ink hover:border-ink/40 hover:bg-white'
            if (isRevealed) {
              if (isCorrect) style = 'border-green-500 bg-green-50 text-green-800'
              else if (isSelected && !isCorrect) style = 'border-red-400 bg-red-50 text-red-700'
              else style = 'border-border text-muted'
            } else if (isSelected) {
              style = 'border-ink bg-ink text-paper'
            }

            return (
              <button
                key={i}
                onClick={() => select(i)}
                className={`w-full text-left p-3 rounded-lg border-2 transition-all text-sm ${style} ${isRevealed ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <span className="font-mono text-xs mr-2 opacity-60">
                  {String.fromCharCode(65 + i)}.
                </span>
                {opt}
                {isRevealed && isCorrect && <CheckCircle size={14} className="inline ml-2 text-green-600" />}
                {isRevealed && isSelected && !isCorrect && <XCircle size={14} className="inline ml-2 text-red-500" />}
              </button>
            )
          })}
        </div>

        {/* Explanation */}
        {isRevealed && (
          <div className="mt-4 p-3 bg-white rounded-lg border border-border text-sm text-muted animate-fade-in">
            <span className="font-medium text-ink">Explanation: </span>
            {q.explanation}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {!isRevealed ? (
          <button
            onClick={reveal}
            disabled={selected === undefined}
            className="flex-1 bg-ink text-paper py-3 rounded-xl text-sm font-medium disabled:opacity-40 hover:bg-ink/80 transition-colors"
          >
            Check Answer
          </button>
        ) : current < questions.length - 1 ? (
          <button
            onClick={() => setCurrent(c => c + 1)}
            className="flex-1 bg-ink text-paper py-3 rounded-xl text-sm font-medium hover:bg-ink/80 transition-colors flex items-center justify-center gap-2"
          >
            Next <ChevronRight size={16} />
          </button>
        ) : null}
      </div>
    </div>
  )
}
