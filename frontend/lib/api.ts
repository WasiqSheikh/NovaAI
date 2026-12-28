/**
 * FastAPI client helpers.
 *
 * Phase 7 keeps these unused. Phase 8 will call the live backend from here.
 * The frontend must never contain agent logic or Next.js API routes.
 */

export const API_BASE_URL = "http://127.0.0.1:8000"

export async function getHealth(): Promise<never> {
  throw new Error("Phase 7 uses mock data only. Live API calls start in Phase 8.")
}
