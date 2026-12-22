// The answers of the two health checks. Swagger does not describe them, so they are checked here.
//   GET /health        { status: "ok", timestamp: "2026-12-22T12:15:00.340Z" }
//   GET /health/ready  { status: "ok", database: "up", redis: "up" }   (503 = not ready, any body)
import { z } from "zod";

export const healthSchema = z.object({ status: z.string(), timestamp: z.string() });

export const readySchema = z.object({ status: z.string(), database: z.string().optional(), redis: z.string().optional() });
