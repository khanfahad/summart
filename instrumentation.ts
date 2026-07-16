// Some hosted/dev environments route outbound HTTPS through a proxy declared
// via HTTPS_PROXY. Node's built-in fetch ignores that env var, so server-side
// calls to OpenAlex/Semantic Scholar/Anthropic would bypass the proxy and fail.
// This hook is a no-op when no proxy is configured (local dev, Vercel).
export async function register() {
  if (process.env.HTTPS_PROXY || process.env.https_proxy) {
    const { setGlobalDispatcher, EnvHttpProxyAgent } = await import("undici");
    setGlobalDispatcher(new EnvHttpProxyAgent());
  }
}
