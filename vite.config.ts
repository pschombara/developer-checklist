import {defineConfig, type Plugin} from 'vite'
import {fileURLToPath} from 'node:url'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import pkg from './package.json' with {type: 'json'}

// The CSP has to be listed explicitly: Chrome applies its restrictive default for extension pages otherwise.
const manifest = {
    manifest_version: 3,
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    version: pkg.version,
    default_locale: 'en',
    icons: {
        16: 'icon-16.png',
        32: 'icon-32.png',
        48: 'icon-48.png',
        128: 'icon-128.png'
    },
    permissions: ['tabs', 'storage', 'activeTab', 'scripting'],
    optional_host_permissions: ['https://*/*'],
    content_security_policy: {
        extension_pages: 'default-src \'self\';script-src \'self\';style-src \'unsafe-inline\'; connect-src https:;'
    },
    background: {
        service_worker: 'background.js'
    },
    action: {
        default_title: 'Developer checklist',
        default_popup: 'popup.html'
    },
    options_ui: {
        page: 'options.html',
        open_in_tab: true
    }
}

function manifestPlugin(): Plugin {
    return {
        name: 'extension-manifest',
        generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'manifest.json',
                source: JSON.stringify(manifest)
            })
        }
    }
}

const src = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
    root: fileURLToPath(new URL('./src/entrypoints', import.meta.url)),
    publicDir: fileURLToPath(new URL('./public', import.meta.url)),
    base: './',
    resolve: {
        alias: {'@': src}
    },
    plugins: [vue(), vuetify(), manifestPlugin()],
    build: {
        outDir: fileURLToPath(new URL('./dist', import.meta.url)),
        emptyOutDir: true,
        // The extension CSP (default-src 'self') blocks data: URIs, so fonts must not be inlined.
        assetsInlineLimit: 0,
        rollupOptions: {
            input: {
                popup: fileURLToPath(new URL('./src/entrypoints/popup.html', import.meta.url)),
                options: fileURLToPath(new URL('./src/entrypoints/options.html', import.meta.url)),
                background: fileURLToPath(new URL('./src/entrypoints/background.ts', import.meta.url))
            },
            output: {
                entryFileNames: chunk => 'background' === chunk.name ? 'background.js' : 'assets/[name]-[hash].js'
            }
        }
    }
})
