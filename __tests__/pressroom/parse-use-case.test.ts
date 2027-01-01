import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { deskActions } from "../../app/_lib/pressroom/desk-actions"
import { localFollowUps } from "../../app/_lib/pressroom/follow-ups"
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

    it("does not treat the words first order as a colour", () => {
        const parsed = parseUseCase(
            "40 shirts for Team shirts. The connection dropped after the first order. The producer says switch to white if you still can. The shop later says black is already printing."
        )
        assert.equal(parsed.originalLabel, "black")
        assert.equal(parsed.replacementLabel, "white")
        assert.equal(parsed.outcome, "started")
    })

    it("reads a silent shop", () => {
        const parsed = parseUseCase("120 cream dinner menus. The shop never answered. Switch to kraft if you still can.")
        assert.equal(parsed.outcome, "silence")
        assert.equal(parsed.originalLabel, "cream")
        assert.equal(parsed.replacementLabel, "kraft")
    })
})

describe("localFollowUps", () => {
    it("writes follow-ups about the same shirts job", () => {
        const useCase = parseUseCase("40 black team shirts. The shop says they are still waiting. Switch to white if you still can.")
        const followUps = localFollowUps("40 black team shirts", useCase)
        assert.equal(followUps.length, 4)
        assert.match(followUps[0].text, /40 black shirts/)
        assert.match(followUps[0].text, /white/)
    })
})

describe("deskActions", () => {
    it("recommends keeping a started run", () => {
        const actions = deskActions("started", { kind: "conditional-switch", preferred: "navy", fallback: "red" }, "red", "navy")
        assert.equal(actions.find((action) => action.recommended)?.id, "keep")
        assert.equal(actions.find((action) => action.id === "switch-now")?.safe, false)
    })
})
