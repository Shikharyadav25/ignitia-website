// Render can take longer to start than an individual proxy request can wait.
export async function readBookingService(path: string, signal?: AbortSignal): Promise<Response> {
  const deadline = Date.now() + 110_000;
  while (Date.now() < deadline) {
    signal?.throwIfAborted();
    const attempt = AbortSignal.timeout(Math.min(8_000, Math.max(1, deadline - Date.now())));
    try {
      const response = await fetch(`/api/${path}`, {
        cache: "no-store",
        signal: signal ? AbortSignal.any([signal, attempt]) : attempt,
      });
      if (response.status < 500 && response.headers.get("content-type")?.includes("json")) return response;
    } catch {
      signal?.throwIfAborted();
    }
    await new Promise(resolve => setTimeout(resolve, 1500));
  }
  throw new Error("The booking service is taking longer than expected to start. Try again.");
}
