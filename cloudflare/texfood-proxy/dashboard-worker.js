/**
 * Cloudflare Dashboard → Workers → texnofood → Quick edit — bütün kodu bununla əvəz edin.
 * Settings → Variables → Secret: API_ORIGIN = https://YOUR-trycloudflare-URL
 */
export default {
  async fetch(request, env) {
    const origin = (env.API_ORIGIN || "").replace(/\/$/, "");
    if (!origin) {
      return Response.json(
        { error: "API_ORIGIN secret təyin edin (tunnel URL)" },
        { status: 502 },
      );
    }
    const inUrl = new URL(request.url);
    const target = `${origin}${inUrl.pathname}${inUrl.search}`;
    const headers = new Headers(request.headers);
    headers.delete("host");
    try {
      const res = await fetch(target, {
        method: request.method,
        headers,
        redirect: "manual",
        body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      });
      return new Response(res.body, { status: res.status, headers: res.headers });
    } catch (e) {
      return Response.json(
        { error: "API əlçatan deyil", detail: String(e) },
        { status: 502 },
      );
    }
  },
};