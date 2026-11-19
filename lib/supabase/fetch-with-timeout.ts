const REQUEST_TIMEOUT_MS = 30_000

export const fetchWithTimeout: typeof fetch = async (input, init) => {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const requestSignals = [
    init?.signal,
    input instanceof Request ? input.signal : undefined,
  ].filter((signal): signal is AbortSignal => signal !== undefined && signal !== null)

  try {
    return await fetch(input, {
      ...init,
      signal: AbortSignal.any([...requestSignals, timeoutSignal]),
    })
  } catch {
    const timedOut = timeoutSignal.aborted
    return new Response(JSON.stringify({
      code: timedOut ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
      message: timedOut ? "The request timed out." : "The service is temporarily unavailable.",
      details: "",
      hint: "",
    }), {
      status: timedOut ? 408 : 503,
      headers: { "content-type": "application/json" },
    })
  }
}
