// SPDX-License-Identifier: GPL-3.0-or-later
// Build settings. `vite build` makes the web app; `--mode native` makes the same app for the Windows, Mac and Android
// programs, without the service worker (a program has its files on the device already).
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/**
 * The built page may load only the app's own files: no analytics, no outside fonts, no content delivery network.
 * Added at build time only, because the development server needs inline scripts.
 */
function ownFilesOnly(): Plugin {
  const policy = [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
  return {
    name: 'ztd-own-files-only',
    apply: 'build',
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }];
    },
  };
}

export default defineConfig(({ mode }) => ({
  // Relative, so the app works from a sub-path and inside a wrapped program.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    preact(),
    ownFilesOnly(),
    VitePWA({
      disable: mode === 'native',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: "Zu'u Tinvaak Dovah",
        short_name: 'Tinvaak Dovah',
        description: 'An unofficial, free reader and reference for the dragon language. Runs with no connection.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#16181d',
        theme_color: '#16181d',
        icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // Everything the app needs, the data packs included, is kept on the device.
        globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { target: 'es2022' },
}));
