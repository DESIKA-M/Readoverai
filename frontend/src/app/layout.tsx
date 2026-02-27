import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'LectureNotes AI — Voice to Structured Notes',
  description: 'Upload any lecture audio and get transcripts, summaries, keywords, and quizzes instantly.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
