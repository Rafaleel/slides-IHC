// Módulo compartilhado para abrir o Chromium com suporte a WebGL (export.mjs, record.mjs e QA).
import fs from 'node:fs';
import { chromium } from 'playwright';

const GL_ARGS = [
  '--use-angle=vulkan',
  '--enable-features=Vulkan',
  '--ignore-gpu-blocklist',
  '--enable-gpu',
];

export function findChromiumPath() {
  return ['/usr/sbin/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((p) =>
    fs.existsSync(p)
  );
}

/**
 * Abre o Chromium com as flags de GPU/WebGL padronizadas.
 * Passe `{ gl: false }` apenas quando quiser testar sem aceleração WebGL.
 */
export async function launchBrowser({ gl = true, headless = true, args = [] } = {}) {
  const executablePath = findChromiumPath();
  return chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless,
    args: [...(gl ? GL_ARGS : []), ...args],
  });
}
