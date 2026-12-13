/**
 * Al-Mu'rib Digital — shared analysis cache proxy
 *
 * Deploy this as a SEPARATE Cloudflare Worker.
 * Required bindings:
 *   - KV namespace binding: ANALYSIS_CACHE
 *   - Secret: GEMINI_WORKER_URL = existing analysis Worker URL, ending in /analyze
 *
 * This wrapper does not expose the Gemini API key and does not modify the
 * existing Gemini Worker. Successful identical requests are shared for 30 days.
 */

const ALLOWED_ORIGIN = "https://abazahra.github.io";
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30;

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function jsonResponse(data, status, origin, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin),
      ...extra
    }
  });
}

async function cacheKey(bodyText) {
  const bytes = new TextEncoder().encode(bodyText);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, "0")).join("");
  return "analysis:v1:" + hex;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return jsonResponse({
        service: "Al-Mu'rib Shared Analysis Cache",
        status: "online",
        cache: Boolean(env.ANALYSIS_CACHE),
        upstreamConfigured: Boolean(env.GEMINI_WORKER_URL)
      }, 200, origin);
    }

    if (request.method !== "POST" || url.pathname !== "/analyze") {
      return jsonResponse({ error: { message: "Endpoint tidak ditemukan." } }, 404, origin);
    }

    if (!env.ANALYSIS_CACHE || !env.GEMINI_WORKER_URL) {
      return jsonResponse({
        error: { message: "Cache belum dikonfigurasi. Periksa binding ANALYSIS_CACHE dan secret GEMINI_WORKER_URL." }
      }, 503, origin);
    }

    const bodyText = await request.text();
    if (!bodyText || bodyText.length > 1_000_000) {
      return jsonResponse({ error: { message: "Permintaan kosong atau terlalu besar." } }, 400, origin);
    }

    let key;
    try {
      key = await cacheKey(bodyText);
    } catch (error) {
      return jsonResponse({ error: { message: "Tidak dapat membuat kunci cache." } }, 500, origin);
    }

    // Cache is an optimization only. If KV is unavailable, continue to upstream.
    try {
      const saved = await env.ANALYSIS_CACHE.get(key);
      if (saved) {
        return new Response(saved, {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...corsHeaders(origin),
            "X-Al-Murib-Cache": "HIT"
          }
        });
      }
    } catch (error) {
      console.warn("KV read failed; continuing to AI upstream.", error);
    }

    let upstream;
    try {
      upstream = await fetch(env.GEMINI_WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyText
      });
    } catch (error) {
      return jsonResponse({ error: { message: "Layanan analisis AI tidak dapat dihubungi." } }, 502, origin);
    }

    const responseText = await upstream.text();
    if (upstream.ok) {
      try {
        await env.ANALYSIS_CACHE.put(key, responseText, { expirationTtl: CACHE_TTL_SECONDS });
      } catch (error) {
        console.warn("KV write failed; returning live AI result.", error);
      }
    }

    return new Response(responseText, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") || "application/json; charset=utf-8",
        ...corsHeaders(origin),
        "X-Al-Murib-Cache": "MISS"
      }
    });
  }
};
