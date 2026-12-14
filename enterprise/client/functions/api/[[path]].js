export async function onRequest(context) {
  const { request, env } = context;
  const backendOrigin = env.BACKEND_ORIGIN;
  if (!backendOrigin) {
    return new Response(JSON.stringify({ success: false, error: { message: "BACKEND_ORIGIN not configured in Cloudflare environment variables." } }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(request.url);
  const targetUrl = `${backendOrigin.replace(/\/$/, "")}${url.pathname}${url.search}`;

  const headers = new Headers(request.headers);
  headers.delete("Host");

  const proxyReq = new Request(targetUrl, {
    method: request.method,
    headers,
    body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
    redirect: "manual",
  });

  try {
    const response = await fetch(proxyReq);
    const respHeaders = new Headers(response.headers);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: respHeaders,
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: { message: `Proxy gateway error: ${err.message}` } }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}
