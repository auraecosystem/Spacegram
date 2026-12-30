import assert from "node:assert/strict";
import test from "node:test";
import { rejectCrossOriginMutation } from "./request-security";

test("allows a same-origin browser mutation", () => {
  const request = new Request("https://spacegram.example/api/channels", {
    method: "POST",
    headers: { origin: "https://spacegram.example", "sec-fetch-site": "same-origin" }
  });
  assert.equal(rejectCrossOriginMutation(request), null);
});

test("rejects a cross-origin Origin header", async () => {
  const request = new Request("https://spacegram.example/api/channels", {
    method: "POST",
    headers: { origin: "https://attacker.example" }
  });
  const response = rejectCrossOriginMutation(request);
  assert.ok(response);
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: "Cross-origin requests are not allowed." });
});

test("rejects a cross-site Fetch Metadata request", () => {
  const request = new Request("https://spacegram.example/api/channels", {
    method: "POST",
    headers: { "sec-fetch-site": "cross-site" }
  });
  assert.equal(rejectCrossOriginMutation(request)?.status, 403);
});

test("allows non-browser clients that omit origin metadata", () => {
  const request = new Request("https://spacegram.example/api/channels", { method: "POST" });
  assert.equal(rejectCrossOriginMutation(request), null);
});
