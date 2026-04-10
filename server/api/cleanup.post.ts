import { z } from "zod";

import { buildDemoCleanup } from "../utils/cleanup";

const requestSchema = z.object({
    rawText: z.string().min(1),
    cleanupMode: z.enum(["clean", "meeting", "brief"]),
});

export default defineEventHandler(async (event) => {
    const body = await readBody(event);
    const input = requestSchema.parse(body);

    return buildDemoCleanup(input.rawText, input.cleanupMode);
});
