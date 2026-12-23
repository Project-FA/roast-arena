// Typewriter that reveals text over the same window as the TTS utterance.
// Each element owns one cancellable run so resets/dialog swaps clear the pending
// timer instead of leaving orphaned timeouts behind.
export function cancelTypewriter(element) {
  if (!element) return;
  element._typeRun = (element._typeRun || 0) + 1;
  if (element._typeTimer !== null && element._typeTimer !== undefined) {
    clearTimeout(element._typeTimer);
    element._typeTimer = null;
  }
  const resolve = element._typeResolve;
  element._typeResolve = null;
  if (resolve) resolve();
  element.classList.remove('is-typing');
}

export async function typewrite(element, text, speed = 22, onCharacter = null) {
  if (!element) return;
  cancelTypewriter(element);
  const run = (element._typeRun || 0) + 1;
  element._typeRun = run;
  const value = String(text ?? '');
  element.textContent = '';
  element.classList.add('is-typing');
  try {
    for (const char of value) {
      if (element._typeRun !== run) return;
      element.textContent += char;
      if (onCharacter) {
        try { onCharacter(char); } catch { /* SFX must never break dialog rendering. */ }
      }
      await new Promise(resolve => {
        element._typeResolve = resolve;
        element._typeTimer = setTimeout(() => {
          element._typeTimer = null;
          if (element._typeResolve === resolve) element._typeResolve = null;
          resolve();
        }, speed);
      });
    }
  } finally {
    if (element._typeRun === run) element.classList.remove('is-typing');
  }
}
