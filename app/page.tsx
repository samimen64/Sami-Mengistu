"use client"

import { useState } from "react"
import { ExamPicker } from "@/components/exam-picker"
import { ChatPanel } from "@/components/chat-panel"
import type { Exam } from "@/lib/exams"

type Session = { exam: Exam; weakArea: string }

export default function Page() {
  const [session, setSession] = useState<Session | null>(null)

  if (!session) {
    return (
      <main className="min-h-[100dvh] bg-background">
        <ExamPicker onStart={(exam, weakArea) => setSession({ exam, weakArea })} />
      </main>
    )
  }

  return (
    <main className="bg-background">
      <ChatPanel
        key={`${session.exam.id}-${session.weakArea}`}
        exam={session.exam}
        weakArea={session.weakArea}
        onReset={() => setSession(null)}
      />
    </main>
  )
}
