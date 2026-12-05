export const LP_KEY = 'lp-font-size';
export const LP_SPACING_KEY = 'lp-lh-spacing';
export const LP_HANG_KEY = 'lp-hang';
export const LP_INDENT_KEY = 'lp-indent';
export const LP_STEPS = ['14px', '15.5px', '17px', '19px', '22px'] as const;
export const LP_DEFAULT = 2;

export function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    /* private mode / restricted storage */
  }
}

export function safeRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* private mode / restricted storage */
  }
}

export function currentStep(): number {
  const attr = document.documentElement.getAttribute('data-lp-step');
  if (attr !== null) {
    const n = Number.parseInt(attr, 10);
    if (Number.isFinite(n)) return Math.max(0, Math.min(LP_STEPS.length - 1, n));
  }
  const v = document.documentElement.style.getPropertyValue('--lp-user-size').trim();
  const i = LP_STEPS.indexOf(v as (typeof LP_STEPS)[number]);
  return i === -1 ? LP_DEFAULT : i;
}

export function applyStep(step: number, persist = true): number {
  const clamped = Math.max(0, Math.min(LP_STEPS.length - 1, step));
  document.documentElement.setAttribute('data-lp-step', String(clamped));
  if (clamped === LP_DEFAULT) {
    document.documentElement.style.removeProperty('--lp-user-size');
    if (persist) safeRemoveItem(LP_KEY);
  } else {
    const px = LP_STEPS[clamped]!;
    document.documentElement.style.setProperty('--lp-user-size', px);
    if (persist) safeSetItem(LP_KEY, px);
  }
  return clamped;
}

export function currentSpacing(): number {
  const attr = document.documentElement.getAttribute('data-lp-spacing');
  const n = attr === null ? 1 : Number.parseInt(attr, 10);
  return Number.isFinite(n) ? Math.max(0, Math.min(2, n)) : 1;
}

export function applySpacing(n: number): void {
  const clamped = Math.max(0, Math.min(2, n));
  document.documentElement.setAttribute('data-lp-spacing', String(clamped));
  if (clamped === 1) safeRemoveItem(LP_SPACING_KEY);
  else safeSetItem(LP_SPACING_KEY, String(clamped));
}

export function currentHang(): boolean {
  return document.documentElement.getAttribute('data-lp-hang') === '1';
}

export function applyHang(on: boolean): void {
  if (on) {
    document.documentElement.setAttribute('data-lp-hang', '1');
    safeSetItem(LP_HANG_KEY, '1');
  } else {
    document.documentElement.removeAttribute('data-lp-hang');
    safeRemoveItem(LP_HANG_KEY);
  }
}

export function currentIndent(): boolean {
  return document.documentElement.getAttribute('data-typo-indent') === '1';
}

export function applyIndent(on: boolean): void {
  if (on) {
    document.documentElement.setAttribute('data-typo-indent', '1');
    safeSetItem(LP_INDENT_KEY, '1');
  } else {
    document.documentElement.removeAttribute('data-typo-indent');
    safeRemoveItem(LP_INDENT_KEY);
  }
}

export function clampPanelToViewport(panel: HTMLElement): void {
  panel.style.insetInlineStart = '0px';
  const pr = panel.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  let shift = 0;
  if (pr.left < 8) shift = 8 - pr.left;
  else if (pr.right > vw - 8) shift = vw - 8 - pr.right;
  if (shift !== 0) {
    const dir = getComputedStyle(panel).direction === 'rtl' ? -1 : 1;
    panel.style.insetInlineStart = `${shift * dir}px`;
  }
}
