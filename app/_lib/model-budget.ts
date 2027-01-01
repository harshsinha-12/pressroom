import { sql } from "@/app/_lib/db"

const MODEL_CALLS_PER_WINDOW = 20
const MODEL_CALLS_PER_DAY = 300
const VISITOR_CALLS_PER_WINDOW = 6
const VISITOR_CALLS_PER_DAY = 30

export async function takeModelSlot(visitorId: string | null): Promise<boolean> {
    if (!visitorId) return false
    try {
        const visitor = await sql<{ calls: number }>(
            `insert into visitor_budget (visitor_id, window_started_at, calls, day_started_at, day_calls)
             values ($1, now(), 1, now(), 1)
             on conflict (visitor_id) do update set
               calls = case when visitor_budget.window_started_at < now() - interval '10 minutes' then 1 else visitor_budget.calls + 1 end,
               window_started_at = case when visitor_budget.window_started_at < now() - interval '10 minutes' then now() else visitor_budget.window_started_at end,
               day_calls = case when visitor_budget.day_started_at < now() - interval '1 day' then 1 else visitor_budget.day_calls + 1 end,
               day_started_at = case when visitor_budget.day_started_at < now() - interval '1 day' then now() else visitor_budget.day_started_at end
             where (visitor_budget.window_started_at < now() - interval '10 minutes' or visitor_budget.calls < $2)
               and (visitor_budget.day_started_at < now() - interval '1 day' or visitor_budget.day_calls < $3)
             returning calls`,
            [visitorId, VISITOR_CALLS_PER_WINDOW, VISITOR_CALLS_PER_DAY],
        )
        if (visitor.length !== 1) return false

        const rows = await sql<{ calls: number }>(
            `update model_budget
             set calls = case when window_started_at < now() - interval '1 minute' then 1 else calls + 1 end,
                 window_started_at = case when window_started_at < now() - interval '1 minute' then now() else window_started_at end,
                 day_calls = case when day_started_at < now() - interval '1 day' then 1 else day_calls + 1 end,
                 day_started_at = case when day_started_at < now() - interval '1 day' then now() else day_started_at end
             where id = $1
               and (window_started_at < now() - interval '1 minute' or calls < $2)
               and (day_started_at < now() - interval '1 day' or day_calls < $3)
             returning calls`,
            [1, MODEL_CALLS_PER_WINDOW, MODEL_CALLS_PER_DAY],
        )
        return rows.length === 1
    } catch {
        return false
    }
}
