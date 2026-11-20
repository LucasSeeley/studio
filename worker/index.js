// Serves Studio's files from KV: the SideStore source + app, the show's episodes and the hosts' video clips
// (with byte ranges, so the player can seek and video can stream).
import { parseRange } from "./range.js";

const TYPES = { json: "application/json", mp3: "audio/mpeg", mp4: "video/mp4", png: "image/png", ipa: "application/octet-stream" };

export default {
  async fetch(req, env) {
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const key = decodeURIComponent(new URL(req.url).pathname.slice(1));
    const buf = key ? await env.FILES.get(key, "arrayBuffer") : null;
    if (!buf) return new Response("Not found", { status: 404 });
    const headers = {
      "Content-Type": TYPES[key.split(".").pop()] ?? "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": key.endsWith(".json") ? "no-cache" : "public, max-age=86400",
    };
    const body = (b) => (req.method === "HEAD" ? null : b);
    const header = req.headers.get("Range");
    if (header) {
      const r = parseRange(header, buf.byteLength);
      if (!r) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${buf.byteLength}` } });
      return new Response(body(buf.slice(r.start, r.end + 1)), {
        status: 206,
        headers: { ...headers, "Content-Range": `bytes ${r.start}-${r.end}/${buf.byteLength}`, "Content-Length": String(r.end - r.start + 1) },
      });
    }
    return new Response(body(buf), { headers: { ...headers, "Content-Length": String(buf.byteLength) } });
  },
};
