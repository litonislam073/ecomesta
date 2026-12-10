'use client';

import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { isAiSupportHost } from '@/lib/ai-support';

type PanelProps = { open: boolean; onClose: () => void };

/**
 * Loaded on demand, and only after the visitor shows interest. Kept as a plain
 * dynamic import (not next/dynamic) on purpose: this launcher is pulled into the
 * storefront bundle too, and a next/dynamic() here makes the storefront page
 * crash in dev with "Cannot read properties of undefined (reading 'call')".
 */
function loadPanel(): Promise<{ AiSupportPanel: ComponentType<PanelProps> }> {
  return import('./ai-support-panel');
}

export function ChatIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className} aria-hidden="true">
      <path
        d="M20 12a7.5 7.5 0 0 1-11.1 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20 12z"
        strokeLinejoin="round"
      />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeLinecap="round" strokeWidth={2.4} />
    </svg>
  );
}

/**
 * Floating "Chat with us" support button for the platform website. Renders nothing on
 * the server (no SEO content, no layout shift) and nothing on any host that is
 * not the Ecomesta platform site — merchant storefronts never get it.
 */
export function AiSupportLauncher() {
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  const [Panel, setPanel] = useState<ComponentType<PanelProps> | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(() => {
    if (Panel) return;
    void loadPanel().then((mod) => setPanel(() => mod.AiSupportPanel));
  }, [Panel]);

  useEffect(() => {
    setAllowed(isAiSupportHost(window.location.hostname));
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    window.requestAnimationFrame(() => buttonRef.current?.focus());
  }, []);

  if (!allowed) return null;

  return (
    <div data-ai-support="" className="ai-support-root">
      {open ? null : (
        <button
          ref={buttonRef}
          type="button"
          aria-label="Chat with us"
          aria-haspopup="dialog"
          onMouseEnter={load}
          onFocus={load}
          onClick={() => {
            load();
            setOpen(true);
          }}
          className="fixed bottom-4 right-4 z-[60] inline-flex h-12 items-center gap-2 rounded-full bg-[var(--brand-navy)] pl-3 pr-4 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(2,40,87,0.35)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-navy)] sm:bottom-6 sm:right-6"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
            <ChatIcon className="h-[18px] w-[18px]" />
          </span>
          Chat with us
        </button>
      )}
      {Panel ? <Panel open={open} onClose={close} /> : null}
    </div>
  );
}
