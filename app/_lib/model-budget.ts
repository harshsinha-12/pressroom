import { sql } from "@/app/_lib/db"

const MODEL_CALLS_PER_WINDOW = 20

export async function takeModelSlot(): Promise<boolean> {
    try {
        const rows = await sql<{ calls: number }>(
            `update model_budget
             set calls = case when window_started_at < now() - interval '1 minute' then 1 else calls + 1 end,
                 window_started_at = case when window_started_at < now() - interval '1 minute' then now() else window_started_at end
             where id = $1
               and (window_started_at < now() - interval '1 minute' or calls < $2)
             returning calls`,
            [1, MODEL_CALLS_PER_WINDOW],
        )
        return rows.length === 1
    } catch {
        return false
    }
}
