'use client'
import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Mic, FileAudio } from 'lucide-react'

interface UploadZoneProps {
  onUpload: (file: File) => void
  disabled?: boolean
}

export default function UploadZone({ onUpload, disabled }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false)

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) onUpload(accepted[0])
  }, [onUpload])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.ogg', '.webm'],
      'video/mp4': ['.mp4'],
    },
    maxFiles: 1,
    disabled,
  })

  return (
    <div
      {...getRootProps()}
      className={`
        relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
        transition-all duration-300 group
        ${isDragActive
          ? 'border-accent bg-red-50 scale-[1.01]'
          : 'border-border hover:border-ink/40 hover:bg-surface/60'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      <input {...getInputProps()} />

      {/* Decorative corner marks */}
      <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-muted/40 rounded-tl" />
      <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-muted/40 rounded-tr" />
      <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-muted/40 rounded-bl" />
      <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-muted/40 rounded-br" />

      <div className="flex flex-col items-center gap-4">
        <div className={`
          w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300
          ${isDragActive ? 'bg-accent text-white scale-110' : 'bg-surface text-muted group-hover:bg-ink group-hover:text-paper'}
        `}>
          {isDragActive ? <Mic size={28} /> : <Upload size={28} />}
        </div>

        <div>
          <p className="font-display text-xl text-ink mb-1">
            {isDragActive ? 'Drop to process' : 'Drop lecture audio here'}
          </p>
          <p className="text-sm text-muted">
            or <span className="text-ink underline underline-offset-2">browse files</span>
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted/70 bg-surface px-4 py-2 rounded-full">
          <FileAudio size={12} />
          <span>MP3 · WAV · M4A · MP4 · WebM · OGG</span>
        </div>
      </div>
    </div>
  )
}
