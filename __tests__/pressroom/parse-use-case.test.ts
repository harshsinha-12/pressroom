import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { deskActions } from "../../app/_lib/pressroom/desk-actions"
import { parseUseCase } from "../../app/_lib/pressroom/parse-use-case"

describe("parseUseCase", () => {
    it("reads team shirts that are still waiting", () => {
        const parsed = parseUseCase("40 black team shirts. The shop says they are still waiting. Switch to white if you still can.")
        assert.equal(parsed.jobName, "Team shirts")
        assert.equal(parsed.quantity, 40)
        assert.equal(parsed.unit, "shirts")
        assert.equal(parsed.originalLabel, "black")
        assert.equal(parsed.replacementLabel, "white")
        assert.equal(parsed.outcome, "queued")
    })

    it("reads a silent shop", () => {
        const parsed = parseUseCase("120 cream dinner menus. The shop never answered. Switch to kraft if you still can.")
        assert.equal(parsed.outcome, "silence")
        assert.equal(parsed.originalLabel, "cream")
        assert.equal(parsed.replacementLabel, "kraft")
    })
})

describe("deskActions", () => {
    it("recommends keeping a started run", () => {
        const actions = deskActions("started", { kind: "conditional-switch", preferred: "navy", fallback: "red" }, "red", "navy")
        assert.equal(actions.find((action) => action.recommended)?.id, "keep")
        assert.equal(actions.find((action) => action.id === "switch-now")?.safe, false)
    })
})
