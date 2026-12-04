export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const symbol = (url.searchParams.get("symbol") || "NVDA").trim().toUpperCase();

  if (!/^[A-Z0-9.\-]{1,12}$/.test(symbol)) {
    return new Response(JSON.stringify({ error: "Invalid symbol" }), {
      status: 400,
      headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
    });
  }

  try {
    const upstream = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1m&range=1d`;
    const res = await fetch(upstream, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok) {
      return new Response(JSON.stringify({ symbol, error: "Upstream unavailable" }), {
        status: 502,
        headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
      });
    }
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    const price = Number(meta?.regularMarketPrice);

    if (!Number.isFinite(price) || price <= 0) {
      return new Response(JSON.stringify({ symbol, error: "Price unavailable" }), {
        status: 404,
        headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
      });
    }

    return new Response(
      JSON.stringify({
        symbol,
        price,
        currency: meta?.currency || "USD",
        marketTime: meta?.regularMarketTime || null,
      }),
      {
        status: 200,
        headers: {
          "content-type": "application/json",
          "cache-control": "no-store",
          "access-control-allow-origin": "*",
        },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ symbol, error: "Fetch failed" }), {
      status: 500,
      headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
    });
  }
}
