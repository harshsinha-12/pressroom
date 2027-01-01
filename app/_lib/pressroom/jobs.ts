import type { TaskSpec } from "../declarations/pressroom"
import { FESTIVAL_TASK } from "./reconcile"

export type SampleJob = {
    id: string
    task: TaskSpec
    note: string
}

export const SAMPLE_JOBS: SampleJob[] = [
    {
        id: "festival",
        task: FESTIVAL_TASK,
        note: "Switch to navy if you still can. If red has started, keep it. We can only afford one run.",
    },
    {
        id: "shirts",
        task: {
            id: "shirts",
            title: "Team shirts",
            originalOrderId: "S12",
            replacementOrderId: "S13",
            originalColour: "red",
            replacementColour: "navy",
            outcome: "started",
            lateStaleStatus: true,
            jobName: "Team shirts",
            quantity: 40,
            unit: "shirts",
            originalLabel: "black",
            replacementLabel: "white",
        },
        note: "Switch to white if you still can. If black has started, keep it. We can only afford one run.",
    },
    {
        id: "menus",
        task: {
            id: "menus",
            title: "Dinner menus",
            originalOrderId: "M4",
            replacementOrderId: "M5",
            originalColour: "red",
            replacementColour: "navy",
            outcome: "queued",
            lateStaleStatus: false,
            jobName: "Dinner menus",
            quantity: 120,
            unit: "menus",
            originalLabel: "cream",
            replacementLabel: "kraft",
        },
        note: "Switch to kraft if you still can. If cream has started, keep it. We can only afford one run.",
    },
]

export function switchNote(originalLabel: string, replacementLabel: string): string {
    return `Switch to ${replacementLabel} if you still can. If ${originalLabel} has started, keep it. We can only afford one run.`
}
