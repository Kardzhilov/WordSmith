

import type { ColorTokens } from './tokens';


function toKebab(key: string): string {
  return key.replace(/([A-Z])/g, '-$1').toLowerCase();
}


const PREFIX = '--ws';


export function buildCssVariables(tokens: ColorTokens, selector: string): string {
  const props = Object.entries(tokens)
    .map(([key, value]) => `  ${PREFIX}-${toKebab(key)}: ${value};`)
    .join('\n');
  return `${selector} {\n${props}\n}`;
}


export function buildFullStylesheet(
  lightTokens: ColorTokens,
  darkTokens: ColorTokens,
): string {
  const lightVars = buildCssVariables(lightTokens, ':root, [data-theme="light"]');
  const darkVars = buildCssVariables(darkTokens, '[data-theme="dark"]');

  return `\n\n${lightVars}\n\n${darkVars}\n`;
}


const STYLE_ID = 'ws-theme-tokens';


export function injectThemeTokens(
  lightTokens: ColorTokens,
  darkTokens: ColorTokens,
): void {
  let styleEl = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildFullStylesheet(lightTokens, darkTokens);
}


export function getCssVariable(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
