import { errorResponse } from "@/lib/http";

/**
 * Reject browser requests that explicitly identify a cross-origin or cross-site
 * source. Non-browser clients without Origin / Sec-Fetch-Site remain supported;
 * authentication and authorization are still required by each route.
 */
export function rejectCrossOriginMutation(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return errorResponse("Cross-site requests are not allowed.", 403);
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return errorResponse("Cross-origin requests are not allowed.", 403);
      }
    } catch {
      return errorResponse("Invalid request origin.", 403);
    }
  }

  return null;
}
