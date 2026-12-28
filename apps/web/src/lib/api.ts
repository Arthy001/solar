import { treaty } from "@elysiajs/eden";
import type { App } from "../../../api/src/index";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const api = treaty<App>(API_URL, {
  fetch: {
    credentials: "include",
  },
});
