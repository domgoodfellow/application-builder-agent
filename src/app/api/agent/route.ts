export const runtime = "nodejs";

export async function POST(request: Request) {
  const backendBaseUrl =
    process.env.BACKEND_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_BASE_URL ||
    "http://localhost:8000";

  const body = await request.text();

  const upstream = await fetch(`${backendBaseUrl}/agent/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
  });

  if (!upstream.ok || !upstream.body) {
    const errorText = await upstream.text();

    return Response.json(
      {
        error: "Agent service request failed.",
        details: errorText,
      },
      { status: upstream.status }
    );
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
