import { createRequire } from 'node:module'

import type { StarlightPlugin } from '@astrojs/starlight/types'

import { PAPER_PRESETS, type PaperPreset } from './components/appearance-presets.ts'

export interface LargePrintConfig {
	font?: 'noto-serif-sc' | 'noto-serif-tc' | false | Record<string, 'noto-serif-sc' | 'noto-serif-tc'>
	baseFontSize?: string
	lineHeight?: number
	warmDark?: boolean
}

const FONT_PACKAGES: Record<string, { css: string; family: string }> = {
	'noto-serif-sc': { css: 'starlight-theme-large-print-font-noto-serif-sc/fonts.css', family: 'Noto Serif SC' },
	'noto-serif-tc': { css: 'starlight-theme-large-print-font-noto-serif-tc/fonts.css', family: 'Noto Serif TC' },
}

export function buildPrepaintScript(presets: readonly PaperPreset[] = PAPER_PRESETS): string {
	const safePresets = JSON.stringify(presets).replace(/</g, '\\u003c')
	return (
		'(()=>{' +
		`var P=${safePresets};` +
		"var d=document.documentElement;" +
		"var fn=function(){" +
		"try{var s=localStorage.getItem('lp-font-size');if(s){var L=['14px','15.5px','17px','19px','22px'],i=L.indexOf(s);if(i<0){var n=parseFloat(s),bd=1e9;for(var k=0;k<L.length;k++){var dd=Math.abs(parseFloat(L[k])-n);if(dd<bd){bd=dd;i=k}}if(i<0)i=2}if(i===2){d.style.removeProperty('--lp-user-size')}else{d.style.setProperty('--lp-user-size',L[i])}d.setAttribute('data-lp-step',String(i))}var sp=localStorage.getItem('lp-lh-spacing');if(sp==='0'||sp==='2'){d.setAttribute('data-lp-spacing',sp)}if(localStorage.getItem('lp-hang')==='1'){d.setAttribute('data-lp-hang','1')}if(localStorage.getItem('lp-indent')==='1'){d.setAttribute('data-typo-indent','1')}}catch(e){}" +
		"try{var ap=localStorage.getItem('lp-appearance');if(!ap){var st2=localStorage.getItem('starlight-theme');ap=(st2==='light'||st2==='dark')?st2:'auto'}var pmode='auto',pid=null;if(ap.indexOf('paper:')===0){var pz=ap.slice(6);for(var pi=0;pi<P.length;pi++){if(P[pi].id===pz){pid=P[pi].id;pmode=P[pi].mode;break}}if(!pid){pmode='auto'}}else if(ap==='light'||ap==='dark'){pmode=ap}var pres=pmode==='auto'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):pmode;d.setAttribute('data-theme',pres);if(pid){d.setAttribute('data-paper',pid)}else{d.removeAttribute('data-paper')}try{localStorage.setItem('starlight-theme', pid?pres:(pmode==='auto'?'':pmode))}catch(e){}}catch(e){}" +
		"};fn();document.addEventListener('astro:after-swap',fn);" +
		'})();'
	)
}

export default function starlightThemeLargePrint(userConfig: LargePrintConfig = {}): StarlightPlugin {
	const { font = false, baseFontSize = '17px', lineHeight = 2, warmDark = true } = userConfig

	return {
		name: 'starlight-theme-large-print',
		hooks: {
			'config:setup'({ config, logger, updateConfig }) {
				const customCss = [...(config.customCss ?? []), 'starlight-theme-large-print/styles/typography.css']
				customCss.push('starlight-theme-large-print/styles/paper.css')

				const fontMap: Record<string, 'noto-serif-sc' | 'noto-serif-tc'> =
					typeof font === 'string' ? { root: font } : font || {}

				const projectRequire = createRequire(`${process.cwd()}/`)
				const loadedPacks = new Set<string>()
				const familyRules: string[] = []
				for (const [locale, packName] of Object.entries(fontMap)) {
					const pack = FONT_PACKAGES[packName]
					if (!pack) {
						logger.warn(`Unknown font "${packName}" (locale "${locale}") — expected one of ${Object.keys(FONT_PACKAGES).join(', ')}. Skipped.`)
						continue
					}
					let resolved = false
					try {
						projectRequire.resolve(pack.css)
						resolved = true
					} catch {
						resolved = false
					}
					if (!resolved) {
						logger.warn(
							`Font "${packName}" requires the optional package "${pack.css.split('/')[0]}". ` +
								`Install it or remove it from \`font\`. Falling back to the system serif stack.`
						)
						continue
					}
					if (!loadedPacks.has(packName)) {
						customCss.push(pack.css)
						loadedPacks.add(packName)
					}
					if (locale === 'root') {
						familyRules.push(`:root{--lp-serif-pack:'${pack.family}',;}`)
					} else {
						const localeConfig = (config.locales as Record<string, { lang?: string }> | undefined)?.[locale]
						const lang = localeConfig?.lang ?? locale
						familyRules.push(`:root:lang(${lang}){--lp-serif-pack:'${pack.family}',;}`)
					}
				}

				const warmDarkCss = warmDark
					? ":root[data-theme='dark']{--sl-color-black:oklch(16% 0.012 60);--sl-color-gray-6:oklch(21% 0.014 60);--sl-color-gray-5:oklch(26% 0.015 60);}"
					: ''

				const packFamilyCss = familyRules.join('')

				updateConfig({
					customCss,
					head: [
						...(config.head ?? []),
						{
							tag: 'style',
							content: `:root{--lp-base-size:${baseFontSize};--lp-line-height:${lineHeight};}${warmDarkCss}${packFamilyCss}`,
						},
						{
							tag: 'script',
							content: buildPrepaintScript(PAPER_PRESETS),
						},
					],
				})
			},
		},
	}
}
