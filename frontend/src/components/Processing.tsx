'use client'

interface ProcessingProps {
  filename: string
  stage: string
}

const stages = [
  'Preprocessing audio...',
  'Transcribing with Whisper...',
  'Generating structured notes...',
  'Extracting keywords...',
  'Building quiz questions...',
]

export default function Processing({ filename, stage }: ProcessingProps) {
  const stageIndex = stages.findIndex(s => s === stage)
  const progress = stageIndex >= 0 ? ((stageIndex + 1) / stages.length) * 100 : 20

  return (
    <div className="flex flex-col items-center gap-8 py-12">
      {/* Waveform animation */}
      <div className="flex items-center gap-1 h-10">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="waveform-bar"
            style={{ animationDelay: `${i * 0.08}s` }}
          />
        ))}
      </div>

      <div className="text-center">
        <p className="font-display text-2xl text-ink mb-1">Processing</p>
        <p className="text-sm text-muted font-mono truncate max-w-xs">{filename}</p>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-sm">
        <div className="flex justify-between text-xs text-muted mb-2">
          <span>{stage}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1 bg-border rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Stage list */}
      <div className="space-y-2 w-full max-w-sm">
        {stages.map((s, i) => {
          const done = i < stageIndex
          const active = s === stage
          return (
            <div key={s} className="flex items-center gap-3">
              <div className={`
                w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0 transition-all
                ${done ? 'bg-ink text-paper' : active ? 'bg-accent text-white' : 'bg-border text-muted'}
              `}>
                {done ? '✓' : i + 1}
              </div>
              <span className={`text-sm ${active ? 'text-ink font-medium' : done ? 'text-muted line-through' : 'text-muted/60'}`}>
                {s}
              </span>
            </div>
          )
        })}
      </div>

      <p className="text-xs text-muted/60 text-center max-w-xs">
        This takes 30–90 seconds depending on audio length. Please don't close this tab.
      </p>
    </div>
  )
}
