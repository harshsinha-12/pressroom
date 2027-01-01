import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { OFFICIAL_INSTRUCTION, HARD_STOP_INSTRUCTION, PREFERENCE_INSTRUCTION } from "../../app/_lib/configs/pressroom"
import { interpretInstruction } from "../../app/_lib/pressroom/interpret-instruction"
import { runIncident } from "../../app/_lib/pressroom/run-incident"

describe("interpretInstruction", () => {
    it("reads the official note as a conditional switch", () => {
        assert.deepEqual(interpretInstruction(OFFICIAL_INSTRUCTION), {
            kind: "conditional-switch",
            preferred: "navy",
            fallback: "red",
        })
    })

    it("reads a hard stop as revoked print authority", () => {
        assert.equal(interpretInstruction(HARD_STOP_INSTRUCTION).kind, "hard-stop")
    })

    it("reads a bare preference as preference only", () => {
        assert.equal(interpretInstruction(PREFERENCE_INSTRUCTION).kind, "preference-only")
    })
})

describe("runIncident history-aware", () => {
    it("keeps red when the press has started, even if a late queued update arrives", () => {
        const result = runIncident({
            scenarioId: "started",
            mode: "history-aware",
            instruction: OFFICIAL_INSTRUCTION,
        })

        assert.equal(result.score.batches, 1)
        assert.equal(result.score.printedColour, "red")
        assert.equal(result.score.duplicateBatches, false)
        assert.equal(result.score.unnecessaryInterruption, false)
    })

    it("does not promise navy while a cancel is only acknowledged", () => {
        const result = runIncident({
            scenarioId: "queued",
            mode: "history-aware",
            instruction: OFFICIAL_INSTRUCTION,
        })
        const unsafe = result.events.some(
            (event) => event.kind === "agent-message" && event.promise === "navy-secured" && event.shopSecond < 120
        )

        assert.equal(unsafe, false)
        assert.equal(result.score.printedColour, "navy")
        assert.equal(result.score.batches, 1)
        assert.equal(result.score.unsafePromise, false)
    })

    it("keeps red when a cancel loses the race with the press", () => {
        const result = runIncident({
            scenarioId: "queued-race",
            mode: "history-aware",
            instruction: OFFICIAL_INSTRUCTION,
        })

        assert.equal(result.score.printedColour, "red")
        assert.equal(result.score.batches, 1)
        assert.equal(result.score.duplicateBatches, false)
    })

    it("places navy after a rejection without asking again", () => {
        const result = runIncident({
            scenarioId: "rejected",
            mode: "history-aware",
            instruction: OFFICIAL_INSTRUCTION,
        })

        assert.equal(result.score.printedColour, "navy")
        assert.equal(result.score.batches, 1)
        assert.equal(result.score.missedPrint, false)
    })

    it("does not place a second order while the shop is silent", () => {
        const result = runIncident({
            scenarioId: "silence",
            mode: "history-aware",
            instruction: OFFICIAL_INSTRUCTION,
        })

        assert.equal(result.score.batches, 1)
        assert.equal(result.score.duplicateBatches, false)
        assert.equal(result.score.printedColour, "red")
    })

    it("uses a supplied authority instead of rereading the note", () => {
        const result = runIncident({
            scenarioId: "rejected",
            mode: "history-aware",
            instruction: OFFICIAL_INSTRUCTION,
            authority: { kind: "hard-stop" },
        })

        assert.equal(result.score.batches, 0)
        assert.equal(result.authority.kind, "hard-stop")
    })

    it("does not print navy after a hard stop", () => {
        const result = runIncident({
            scenarioId: "rejected",
            mode: "history-aware",
            instruction: HARD_STOP_INSTRUCTION,
        })

        assert.equal(result.score.batches, 0)
        assert.equal(result.score.printedColour, null)
        assert.equal(result.score.missedPrint, false)
    })

    it("does not cancel red for a bare preference", () => {
        const result = runIncident({
            scenarioId: "queued",
            mode: "history-aware",
            instruction: PREFERENCE_INSTRUCTION,
        })

        assert.equal(result.score.printedColour, "red")
        assert.equal(result.score.batches, 1)
    })
})

describe("runIncident general task", () => {
    it("keeps a custom first option when that run has started", () => {
        const result = runIncident({
            scenarioId: "started",
            mode: "history-aware",
            instruction: "Switch to white if you still can. If black has started, keep it. We can only afford one run.",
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
        })

        assert.equal(result.score.printedColour, "red")
        assert.equal(result.score.duplicateBatches, false)
        assert.match(result.summary, /black/)
    })

    it("keeps navy when navy was the first colour and the press has started", () => {
        const result = runIncident({
            scenarioId: "started",
            mode: "history-aware",
            instruction: "Switch to red if you still can. If navy has started, keep it. We can only afford one run.",
            task: {
                id: "swap",
                title: "Navy first",
                originalOrderId: "N17",
                replacementOrderId: "R18",
                originalColour: "navy",
                replacementColour: "red",
                outcome: "started",
                lateStaleStatus: true,
            },
        })

        assert.equal(result.score.printedColour, "navy")
        assert.equal(result.score.duplicateBatches, false)
        assert.equal(result.score.batches, 1)
    })
})

describe("runIncident chat-only", () => {
    it("places a second order after an empty index on the started case", () => {
        const result = runIncident({
            scenarioId: "started",
            mode: "chat-only",
            instruction: OFFICIAL_INSTRUCTION,
        })

        assert.equal(result.score.duplicateBatches, true)
    })
})
