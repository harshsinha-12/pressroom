import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { orchestrateLocally } from "../../app/_lib/pressroom/orchestrate"

describe("orchestrateLocally", () => {
    it("has the master keep a started run when the note is a conditional switch", () => {
        const result = orchestrateLocally({
            text: "Switch to navy if you still can. If red has started, keep it. We can only afford one run.",
            originalColour: "red",
            replacementColour: "navy",
            outcome: "started",
        })

        assert.equal(result.authority.kind, "conditional-switch")
        assert.equal(result.reports.length, 5)
        assert.match(result.reports.find((report) => report.agent === "recovery")?.finding ?? "", /Keep red/)
        assert.equal(result.source, "local")
    })

    it("withdraws print authority on a hard stop", () => {
        const result = orchestrateLocally({
            text: "Stop even if we miss the deadline.",
            originalColour: "navy",
            replacementColour: "red",
            outcome: "rejected",
        })

        assert.equal(result.authority.kind, "hard-stop")
        assert.match(result.plan, /hard-stop/)
    })
})
