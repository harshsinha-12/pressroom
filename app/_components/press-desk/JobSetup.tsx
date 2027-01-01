"use client"

import { Input } from "@/components/ui/input"
import { SAMPLE_JOBS } from "@/app/_lib/pressroom/jobs"

export type JobFields = {
    jobName: string
    originalLabel: string
    replacementLabel: string
    quantity: number
    unit: string
}

export default function JobSetup({
    job,
    sampleId,
    onSample,
    onChange,
}: {
    job: JobFields
    sampleId: string
    onSample: (id: string) => void
    onChange: (job: JobFields) => void
}) {
    const set = (patch: Partial<JobFields>) => onChange({ ...job, ...patch })

    return (
        <section aria-labelledby="job-heading" className="mt-6 rounded-2xl border bg-background p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 id="job-heading" className="text-sm font-semibold">
                        Your job
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">Change the sample, or type your own first order and replacement.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {SAMPLE_JOBS.map((sample) => (
                        <button
                            key={sample.id}
                            type="button"
                            aria-pressed={sampleId === sample.id}
                            onClick={() => onSample(sample.id)}
                            className={`rounded-full border px-3 py-1.5 text-sm ${sampleId === sample.id ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary"}`}
                        >
                            {sample.task.jobName}
                        </button>
                    ))}
                </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Field label="Job name" value={job.jobName} onChange={(jobName) => set({ jobName })} />
                <Field label="Ordered first" value={job.originalLabel} onChange={(originalLabel) => set({ originalLabel })} />
                <Field label="Wanted instead" value={job.replacementLabel} onChange={(replacementLabel) => set({ replacementLabel })} />
                <Field
                    label="Quantity"
                    value={String(job.quantity)}
                    onChange={(value) => set({ quantity: Math.max(1, Number(value) || 1) })}
                />
                <Field label="Unit" value={job.unit} onChange={(unit) => set({ unit })} />
            </div>
        </section>
    )
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    return (
        <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{label}</span>
            <Input value={value} onChange={(event) => onChange(event.target.value)} />
        </label>
    )
}
