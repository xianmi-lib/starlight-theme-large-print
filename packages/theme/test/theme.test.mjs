import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';
import starlightThemeLargePrint, { buildPrepaintScript } from '../index.ts';
import { PAPER_PRESETS } from '../components/appearance-presets.ts';

test('buildPrepaintScript 封装 IIFE，不向全局泄漏变量且转义 <', () => {
	const code = buildPrepaintScript([
		...PAPER_PRESETS,
		{ id: 'xss', name: '</script><img src=x>', mode: 'light', bg: '#fff', text: '#000' },
	]);
	assert.ok(code.startsWith('(()=>{') && code.endsWith('})();'));
	assert.ok(!code.includes('</script>'));
	assert.ok(code.includes('\\u003c/script>'));
});

test('buildPrepaintScript 在 step 2 清除 --lp-user-size 以保留自定义 baseFontSize', () => {
	const attrs = new Map();
	const props = new Map([['--lp-user-size', '22px']]);
	const store = new Map([['lp-font-size', '17px']]);
	const sandbox = {
		window: { matchMedia: () => ({ matches: false }) },
		document: {
			addEventListener: () => {},
			documentElement: {
				setAttribute: (k, v) => attrs.set(k, v),
				removeAttribute: (k) => attrs.delete(k),
				style: {
					setProperty: (k, v) => props.set(k, v),
					removeProperty: (k) => props.delete(k),
				},
			},
		},
		localStorage: {
			getItem: (k) => store.get(k) ?? null,
			setItem: (k, v) => store.set(k, v),
		},
	};
	vm.runInNewContext(buildPrepaintScript(PAPER_PRESETS), sandbox);
	assert.equal(attrs.get('data-lp-step'), '2');
	assert.equal(props.has('--lp-user-size'), false);
	// No top-level global pollution like sandbox.P or sandbox.d
	assert.equal(sandbox.P, undefined);
	assert.equal(sandbox.d, undefined);
});

test('starlightThemeLargePrint 默认 font:false 与自定义 lineHeight/baseFontSize 不抛错且写入样式变量', () => {
	let updated = null;
	const plugin = starlightThemeLargePrint({ font: false, baseFontSize: '19px', lineHeight: 2.2 });
	plugin.hooks['config:setup']({
		config: { customCss: [], head: [] },
		logger: { warn: () => {} },
		updateConfig: (cfg) => {
			updated = cfg;
		},
	});
	assert.ok(updated);
	const styleEntry = updated.head.find((h) => h.tag === 'style');
	assert.match(styleEntry.content, /--lp-base-size:19px;--lp-line-height:2\.2;/);
});

test('typography.css step 2 保留 --lp-line-height 自定义值', () => {
	const css = readFileSync(fileURLToPath(new URL('../styles/typography.css', import.meta.url)), 'utf8');
	assert.match(css, /html\[data-lp-step='2'\]\s*\{\s*--lp-lh-base:\s*var\(--lp-line-height,\s*2\);/);
});
