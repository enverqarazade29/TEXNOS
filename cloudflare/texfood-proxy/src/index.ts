export interface Env {
  /** Cloudflare Tunnel və ya trycloudflare URL (sonunda / olmasın), məs. https://abc.trycloudflare.com */
  API_ORIGIN: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = env.API_ORIGIN?.replace(/\/$/, "");
    if (!origin) {
      return Response.json(
        { error: "Worker: API_ORIGIN secret təyin edilməyib (tunnel URL)." },
        { status: 502 },
      );
    }

    const inUrl = new URL(request.url);
    const target = `${origin}${inUrl.pathname}${inUrl.search}`;

    const headers = new Headers(request.headers);
    headers.delete("host");

    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: "manual",
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    };

    try {
      const res = await fetch(target, init);
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "upstream xəta";
      return Response.json(
        { error: "API əlçatan deyil — tunnel və npm run dev işləyir?", detail: msg },
        { status: 502 },
      );
    }
  },
};