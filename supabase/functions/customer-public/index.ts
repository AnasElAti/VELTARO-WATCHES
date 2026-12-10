import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ALLOWED_ORIGINS = new Set([
  "https://veltaro-watches.com",
  "https://www.veltaro-watches.com",
  "https://anaselati.github.io"
]);

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

function response(body: unknown, status = 200, origin: string | null = null) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin"
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "authorization, apikey, content-type, x-client-info";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function hashKey(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, "0")).join("");
}

async function allowed(key: string, max: number, windowSeconds: number) {
  const { data, error } = await admin.rpc("consume_public_api_rate_limit", {
    p_key_hash: await hashKey(key),
    p_max_requests: max,
    p_window_seconds: windowSeconds
  });
  if (error) throw new Error("Rate-limit service unavailable");
  return data === true;
}

function clientIp(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip")?.trim();
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = cf || forwarded || "";
  return /^[0-9a-fA-F:.]{3,64}$/.test(candidate) ? candidate : "";
}

function digits(value: unknown): string {
  return String(value ?? "").replace(/[^0-9]/g, "");
}

function validOrderNumber(value: unknown): string {
  const v = String(value ?? "").trim().toUpperCase();
  if (v.length < 8 || v.length > 40 || !/^[A-Z0-9-]+$/.test(v)) throw new Error("INVALID_INPUT");
  return v;
}

function validPhone(value: unknown): string {
  const v = digits(value);
  if (v.length < 8 || v.length > 15) throw new Error("INVALID_INPUT");
  return v;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return response({ error: "Origin not allowed" }, 403);
  if (req.method === "OPTIONS") return response({ ok: true }, 200, origin);
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405, origin);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return response({ error: "Service unavailable" }, 503, origin);

  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 12000) return response({ error: "Request too large" }, 413, origin);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return response({ error: "Invalid request" }, 400, origin);

    const operation = String(body.operation || "");
    if (operation !== "track" && operation !== "review") return response({ error: "Unknown operation" }, 400, origin);
    const ip = clientIp(req);
    // The pair/phone limits below remain active even if an upstream proxy omits its client-IP header.
    if (ip && !(await allowed("ip:" + ip + ":" + operation, operation === "track" ? 20 : 10, operation === "track" ? 300 : 3600))) {
      return response({ error: "Too many attempts. Please try again later." }, 429, origin);
    }

    if (operation === "track") {
      const orderNumber = validOrderNumber(body.order_number);
      const phone = validPhone(body.phone);
      if (!(await allowed("track-pair:" + orderNumber + ":" + phone, 5, 900))) {
        return response({ error: "Too many attempts for these details. Please try again later." }, 429, origin);
      }
      const { data, error } = await admin.rpc("track_customer_order", {
        p_order_number: orderNumber,
        p_phone: phone
      });
      if (error) throw new Error("TRACK_FAILED");
      return response({ data: data ?? null }, 200, origin);
    }

    const orderNumber = validOrderNumber(body.order_number);
    const phone = validPhone(body.phone);
    const productId = String(body.product_id ?? "");
    const customerName = String(body.customer_name ?? "").trim();
    const reviewText = String(body.review_text ?? "").trim();
    const rating = Number(body.rating);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)
        || customerName.length < 2 || customerName.length > 80
        || !Number.isInteger(rating) || rating < 1 || rating > 5
        || reviewText.length < 8 || reviewText.length > 800) {
      return response({ error: "Please check the review fields." }, 400, origin);
    }
    if (!(await allowed("review-phone:" + phone, 5, 3600))) {
      return response({ error: "Too many review attempts. Please try again later." }, 429, origin);
    }
    const { data, error } = await admin.rpc("submit_verified_product_review", {
      p_order_number: orderNumber,
      p_phone: phone,
      p_product_id: productId,
      p_customer_name: customerName,
      p_rating: rating,
      p_review_text: reviewText
    });
    if (error) {
      const message = String(error.message || "");
      if (message.includes("duplicate key")) return response({ error: "You have already reviewed this product for that order." }, 409, origin);
      if (error.code === "42501") return response({ error: "We could not verify this delivered order." }, 403, origin);
      if (error.code === "22023") return response({ error: "Please check the review fields." }, 400, origin);
      throw new Error("REVIEW_FAILED");
    }
    return response({ ok: true, review_id: data }, 200, origin);
  } catch (error: unknown) {
    if (error instanceof SyntaxError) return response({ error: "Invalid JSON" }, 400, origin);
    if (error instanceof Error && error.message === "INVALID_INPUT") return response({ error: "Please check the supplied details." }, 400, origin);
    return response({ error: "Customer service is temporarily unavailable. Please try again." }, 503, origin);
  }
});
