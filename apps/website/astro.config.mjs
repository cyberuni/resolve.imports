// @ts-check
import starlight from '@astrojs/starlight'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

// The pull request preview builds under another base path.
const base = process.env.SITE_BASE ?? '/resolve.imports/'

export default defineConfig({
	site: 'https://cyberuni.github.io',
	base,
	server: { open: base },
	vite: { plugins: [tailwindcss()] },
	integrations: [
		starlight({
			title: 'resolve.imports',
			description: 'Resolve a package.json "imports" specifier without reading the file system.',
			favicon: '/img/logo.svg',
			logo: {
				light: './src/assets/logo-light.svg',
				dark: './src/assets/logo-dark.svg',
				alt: 'resolve.imports'
			},
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/cyberuni/resolve.imports' }],
			customCss: ['./src/styles/global.css'],
			sidebar: [
				{ label: 'Overview', link: '/' },
				{ label: 'API reference', slug: 'reference' },
				{ label: 'Matching rules and limits', slug: 'matching' }
			]
		})
	]
})
