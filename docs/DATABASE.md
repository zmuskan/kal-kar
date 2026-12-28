# Keeping the database

Render's free Postgres [stops working 30 days after it is created](https://render.com/docs/free). Its data is deleted 14 days later, and it has no backups. The date is shown on the database's page in Render.

Nothing here has been done yet. Pick one before that date.

## Option 1: upgrade the same database

In Render, open `kal-kar-db` and choose a paid plan. Nothing has to be moved. Render shows the price before you confirm.

## Option 2: move to Neon's free plan

Neon's [free plan](https://neon.com/pricing) has 1 GB, does not expire and needs no card. It sleeps after five idle minutes, so the first request after that is slower. The game waits up to a minute for it when it starts.

1. Create a project in Neon, in the region nearest Singapore. Use the same Postgres version as Render or a newer one.
2. On your computer, copy the data. The two addresses are passwords, so do not paste them anywhere public.

   ```bash
   pg_dump --no-owner --no-privileges "RENDER_EXTERNAL_URL" > kal-kar.sql
   psql "NEON_URL" -v ON_ERROR_STOP=1 -f kal-kar.sql
   ```

3. Compare the counts in both. They should match.

   ```sql
   SELECT (SELECT count(*) FROM users), (SELECT count(*) FROM missions), (SELECT count(*) FROM unlocks);
   ```

4. In Render, open the `kal-kar` service, then Environment, and set `DATABASE_URL` to the Neon address. Deploy.
5. Open `/api/health`. It should say `"database":"ok"`. Open the game and check that an old mission is still there.
6. Keep the Render database until you are sure. Delete `kal-kar.sql` afterwards, because it holds people's goals.

People who play between steps 2 and 4 would lose what they did, so do it at a quiet time.

## Changes to the tables

The game adds what is missing each time it starts, from `src/schema.sql`. Every change only adds a table or a column, so older data stays as it was.

| Date | Change |
| --- | --- |
| 27 December 2026 | Focus session length and whether a mission counts on `missions`; `pattern_notes` |
| 28 December 2026 | `name` and `welcome` on `worlds` |
| 28 December 2026 | `chat` and `chat_at` on `worlds`: the last 12 turns with Zoya, for a week, only while memory is on |
| 28 December 2026 | `wardrobe` on `worlds`: saved outfits and colours. `entitlements`: an empty table that nothing writes to |
| 28 December 2026 | `challenge_at` on `worlds`: when the optional power cut was switched on, empty when it is off |
