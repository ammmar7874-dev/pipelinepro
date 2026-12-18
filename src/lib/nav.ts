/** Cross-page deep links without query params: stash the target, navigate,
 *  the destination page picks it up (and listens live if already there). */
export function stashOpen(kind: "deal" | "contact", id: string) {
  try { sessionStorage.setItem(`pipelinepro-open-${kind}`, id); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(`pipelinepro-open-${kind}`, { detail: id }));
}

export function takeStashed(kind: "deal" | "contact"): string | null {
  try {
    const v = sessionStorage.getItem(`pipelinepro-open-${kind}`);
    if (v) sessionStorage.removeItem(`pipelinepro-open-${kind}`);
    return v;
  } catch { return null; }
}
