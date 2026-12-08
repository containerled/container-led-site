export async function onRequest(context) {
  const requestUrl = new URL(context.request.url);
  const assetUrl = new URL("/tela-digital.html", requestUrl.origin);
  const assetResponse = await context.env.ASSETS.fetch(assetUrl);
  if (!assetResponse.ok) return assetResponse;

  const slug = String(context.params.slug || "");
  const canonical = "https://containerled.com.br/telas-digitais/" + encodeURIComponent(slug);
  const html = (await assetResponse.text()).replace(
    "</head>",
    `<link rel="canonical" href="${canonical}"><script>window.CONTAINER_LED_TELA_SLUG=${JSON.stringify(slug).replace(/</g, "\\u003c")};<\/script></head>`
  );
  const headers = new Headers(assetResponse.headers);
  headers.set("content-type", "text/html; charset=UTF-8");
  headers.set("cache-control", "public, max-age=300");
  return new Response(html, { status: 200, headers });
}
