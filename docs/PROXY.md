# Optional API proxy

Human gameplay, scoring and replay need no server. Only model calls may need a proxy when a provider does not allow the browser origin through CORS. OpenRouter worked directly in the executed browser checks.

Run the existing loopback-only helper on a trusted machine:

```sh
UPSTREAM_BASE_URL=https://openrouter.ai/api/v1 \
ALLOWED_ORIGINS=http://127.0.0.1:4173,http://localhost:4173 \
node scripts/proxy.mjs
```

Set API Settings → Proxy URL to `http://127.0.0.1:8787/v1`. Add the exact permitted website origin to the allowlist when needed. An HTTPS public page may be prevented from calling a local HTTP service by mixed-content/private-network policy; use a local website preview or a properly authenticated HTTPS deployment rather than disabling browser security.

The helper forwards to one fixed HTTPS upstream, requires bearer authorization, limits body size and request rate, checks Origin, and does not log keys. It is not an authenticated public multi-user relay. For remote development, use an SSH tunnel and retain its loopback binding. A public proxy requires TLS, separate authentication and per-user quotas. Never commit keys or put them in query strings.
