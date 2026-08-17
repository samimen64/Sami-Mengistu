"use client"

import { useState } from "react"
import { ArrowRight, Activity, Check } from "lucide-react"
import { EXAMS, type Exam } from "@/lib/exams"
import { cn } from "@/lib/utils"

type Props = {
  onStart: (exam: Exam, weakArea: string) => void
}

export function ExamPicker({ onStart }: Props) {
  const [selected, setSelected] = useState<Exam | null>(null)
  const [weakArea, setWeakArea] = useState<string>("")

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl flex-col justify-center px-5 py-12">
      <header className="mb-8 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <Activity className="size-3.5 text-primary" />
          Adaptive Socratic Coaching
        </div>
        <h1 className="text-balance font-sans text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          CertiPulse AI
        </h1>
        <p className="mx-auto mt-3 max-w-md text-pretty leading-relaxed text-muted-foreground">
          Master exam logic, not just facts. Pick your certification and a focus
          area, and we&apos;ll coach you through high-yield vignettes.
        </p>
      </header>

      <section aria-labelledby="exam-heading" className="mb-6">
        <h2
          id="exam-heading"
          className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
        >
          1. Choose your exam
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {EXAMS.map((exam) => {
            const Icon = exam.icon
            const active = selected?.id === exam.id
            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => {
                  setSelected(exam)
                  setWeakArea("")
                }}
                aria-pressed={active}
                className={cn(
                  "group flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-card hover:border-primary/40 hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-primary group-hover:bg-accent",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {exam.name}
                    </span>
                    {active && <Check className="size-4 text-primary" />}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {exam.full}
                  </span>
                  <span className="mt-1 block text-pretty text-xs leading-relaxed text-muted-foreground">
                    {exam.blurb}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {selected && (
        <section aria-labelledby="focus-heading" className="mb-8">
          <h2
            id="focus-heading"
            className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            2. Where do you feel weakest?
          </h2>
          <div className="flex flex-wrap gap-2">
            {selected.weakAreas.map((area) => {
              const active = weakArea === area
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setWeakArea(area)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted",
                  )}
                >
                  {area}
                </button>
              )
            })}
          </div>
        </section>
      )}

      <button
        type="button"
        disabled={!selected}
        onClick={() => selected && onStart(selected, weakArea || "General readiness")}
        className={cn(
          "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all",
          selected
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "cursor-not-allowed bg-muted text-muted-foreground",
        )}
      >
        {selected
          ? `Start coaching ${weakArea ? `· ${weakArea}` : ""}`
          : "Select an exam to begin"}
        {selected && <ArrowRight className="size-4" />}
      </button>
    </div>
  )
}
