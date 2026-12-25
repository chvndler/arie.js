'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip';
import { useGlazePortal } from '@/lib/glaze/portal';
import { useEffect, useState } from 'react';

export function CopyCodeButton({
  code,
  label,
  iconOnly = false,
  tooltipSide = 'top',
}: {
  code: string;
  label: string;
  iconOnly?: boolean;
  tooltipSide?: 'top' | 'left';
}) {
  const portal = useGlazePortal();
  const [feedback, setFeedback] = useState<{
    code: string;
    message: string;
  } | null>(null);
  const status = feedback?.code === code ? feedback.message : '';
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 1500);
    return () => clearTimeout(timer);
  }, [feedback]);
  return (
    <Tooltip
      open={Boolean(status)}
      closeOnPress={false}
      onOpenChange={open => {
        if (!open) setFeedback(null);
      }}
    >
      <TooltipTrigger
        data-result={
          status ? (status === 'Copied' ? 'success' : 'error') : undefined
        }
        className={
          iconOnly ? 'glaze-button ghost copy' : 'glaze-button ghost small copy'
        }
        data-icon={iconOnly || undefined}
        type="button"
        aria-label={label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setFeedback({ code, message: 'Copied' });
          } catch {
            setFeedback({ code, message: 'Copy failed' });
          }
        }}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden
        >
          {status === 'Copied' ? (
            <path d="m2 8 4 4 8-8" />
          ) : status ? (
            <path d="m4 4 8 8m0-8-8 8" />
          ) : (
            <>
              <rect x="5" y="5" width="9" height="9" rx="2" />
              <path d="M10 4V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1" />
            </>
          )}
        </svg>
        {!iconOnly && <span>Copy</span>}
      </TooltipTrigger>
      <TooltipContent
        container={portal}
        className="copy-tooltip"
        side={tooltipSide}
        sideOffset={6}
      >
        {status}
      </TooltipContent>
      <span role="status" className="copy-announcement">
        {status}
      </span>
    </Tooltip>
  );
}
