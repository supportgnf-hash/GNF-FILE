/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      ],
    }]
  },
  images: {
    unoptimized: true,
  },
}

// In the Base44 sandbox preview the app is served through a proxied origin, so
// Next's dev server must allow that origin for HMR and dev assets. No effect
// when the preview flag is unset.
if (process.env.BASE44_PREVIEW_MODE === '1' && process.env.BASE44_PUBLIC_HOST_SUFFIX) {
  nextConfig.allowedDevOrigins = ['3000-' + process.env.BASE44_PUBLIC_HOST_SUFFIX]
}

export default nextConfig
