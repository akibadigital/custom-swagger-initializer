# Custom Swagger Initializer for Fusio on Cloud Run

## Problem

When Fusio runs on Google Cloud Run behind a GCP HTTPS Load Balancer,
Cloud Run's ingress proxy silently strips `X-Requested-With` from the
`Access-Control-Allow-Headers` response header. This is undocumented
platform behavior that we cannot configure or disable.

Swagger UI (installed via the Fusio marketplace) adds `X-Requested-With`
to requests by default. When the browser sends a CORS preflight
(`OPTIONS`) and the response's `Access-Control-Allow-Headers` doesn't
include `X-Requested-With`, the browser blocks the actual request with:

```
Request header field X-Requested-With is not allowed by Access-Control-Allow-Headers.
```

This breaks all Swagger UI "Try it out" functionality.

## Root Cause Verification

We confirmed the issue is in the Cloud Run ingress proxy, not in Fusio:

1. **Fusio configuration** (`psx_cors_headers` in `configuration.php`)
   correctly includes `X-Requested-With` in the allowed headers list.
2. **The Docker image** returns all 8 headers when tested locally
   (including through Apache).
3. **The deployed service** returns only 6 headers (the 2 custom ones
   stripped) when accessed via the public URL through Cloudflare → GCP
   HTTPS LB → Cloud Run.
4. **No Cloudflare transform rules**, Cloud Armor policies, or LB header
   modifications exist in our Terraform configuration.
5. **Cache-busting** (`cf-cache-status: DYNAMIC`) confirmed it's not a
   CDN caching issue.

## Solution

Add a `requestInterceptor` to the Swagger UI configuration that removes
`X-Requested-With` from outgoing requests before they trigger a
preflight. This is the
[documented approach](https://swagger.io/docs/open-source-tools/swagger-ui/usage/configuration/)
and is
[recommended by Curity](https://curity.io/resources/learn/cors-swagger-ui/)
for exactly this scenario.

The patch is a single-file change to `swagger-initializer.js` — no fork
of the Swagger UI codebase required.

## How It's Applied

The Fusio marketplace Swagger UI app is stored on a GCS bucket
(`akibaone-fusio-apps-{env}`) mounted via GCS FUSE at
`/var/www/html/fusio/public/apps/swagger-ui/`.

To apply the patch, upload the file to the bucket:

```bash
# Dev
gsutil cp swagger-initializer.js gs://akibaone-fusio-apps-dev/swagger-ui/swagger-initializer.js

# Staging
gsutil cp swagger-initializer.js gs://akibaone-fusio-apps-stg/swagger-ui/swagger-initializer.js

# Production
gsutil cp swagger-initializer.js gs://akibaone-fusio-apps-prd/swagger-ui/swagger-initializer.js
```

## Re-applying After Marketplace Updates

If the Swagger UI marketplace app is reinstalled or updated via
`php bin/fusio marketplace:install swagger-ui`, the stock
`swagger-initializer.js` will overwrite this patch. Re-upload from this
repo using the commands above.

## Files

| File | Description |
|------|-------------|
| `swagger-initializer.js` | Patched initializer with `requestInterceptor` |
| `README.md` | This file |
