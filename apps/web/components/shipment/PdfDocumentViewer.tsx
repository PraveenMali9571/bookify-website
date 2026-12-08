'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FileWarning } from 'lucide-react';
import { ClayButton } from '@/components/ui/ClayButton';

export interface PdfDocumentViewerProps {
  pdfBytes: Uint8Array | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isHi?: boolean;
  title?: string;
}

export function PdfDocumentViewer({
  pdfBytes,
  loading = false,
  error = null,
  onRetry,
  isHi = false,
  title,
}: PdfDocumentViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [renderError, setRenderError] = useState<string>('');

  // Measure available viewport width cleanly across mobile, tablet, and desktop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(260, Math.floor(el.clientWidth - 8));
      setContainerWidth((prev) => (Math.abs(prev - next) >= 4 ? next : prev));
    };

    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateWidth());
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Load and render actual PDF bytes directly using pdfjs-dist, cancelling obsolete tasks on change/unmount
  useEffect(() => {
    const host = pagesHostRef.current;
    if (!host) return;

    if (!pdfBytes || pdfBytes.length === 0 || containerWidth <= 0) {
      host.innerHTML = '';
      return;
    }

    let cancelled = false;
    let loadingTask: any = null;
    let pdfDoc: any = null;
    const activeRenderTasks: any[] = [];

    const renderDocument = async () => {
      setRenderError('');

      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (cancelled) return;

        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        }

        const dataCopy = new Uint8Array(pdfBytes);
        loadingTask = pdfjsLib.getDocument({
          data: dataCopy,
          useWorkerFetch: false,
        });

        pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await pdfDoc.destroy?.();
          return;
        }

        const total = Number(pdfDoc.numPages || 1);
        host.innerHTML = '';

        // High-DPI backing resolution capped at 2.5 for iOS Safari canvas memory safety
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2.5);

        for (let pageNum = 1; pageNum <= total; pageNum++) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = containerWidth / baseViewport.width;
          const viewport = page.getViewport({ scale: fitScale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
          canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.className =
            'block mx-auto bg-white shadow-sm border border-bookify-brown/20 rounded-sm print:shadow-none print:border-0 print:w-full print:h-auto';
          canvas.setAttribute('aria-label', `${title || 'Shipment PDF'} Page ${pageNum}`);

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          host.appendChild(canvas);

          const renderTask = page.render({
            canvasContext: ctx,
            viewport,
          });
          activeRenderTasks.push(renderTask);
          await renderTask.promise;
        }
      } catch (err: any) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        setRenderError(
          err?.message ||
            (isHi ? 'PDF दस्तावेज़ रेंडर करने में त्रुटि।' : 'Unable to render PDF document preview.')
        );
      }
    };

    void renderDocument();

    return () => {
      cancelled = true;
      for (const task of activeRenderTasks) {
        try {
          task.cancel?.();
        } catch {}
      }
      try {
        loadingTask?.destroy?.();
      } catch {}
      try {
        pdfDoc?.destroy?.();
      } catch {}
    };
  }, [pdfBytes, containerWidth, isHi, title]);

  const combinedError = error || renderError;

  return (
    <div
      ref={containerRef}
      className="w-full max-w-full overflow-x-hidden rounded-2xl bg-stone-100/70 border border-bookify-brown/20 p-1 sm:p-2 print:overflow-visible print:border-0 print:bg-white print:p-0"
    >
      {loading && !pdfBytes ? (
        <div className="py-12 text-center text-xs font-semibold text-bookify-brown animate-pulse">
          {isHi ? 'PDF तैयार किया जा रहा है...' : 'Preparing shipment PDF preview...'}
        </div>
      ) : combinedError ? (
        <div className="py-10 px-4 text-center space-y-3">
          <FileWarning className="h-8 w-8 text-red-600 mx-auto" />
          <p className="text-xs font-semibold text-red-700 max-w-md mx-auto">{combinedError}</p>
          {onRetry && (
            <ClayButton variant="outline" size="sm" onClick={onRetry}>
              {isHi ? 'पुनः प्रयास करें' : 'Retry'}
            </ClayButton>
          )}
        </div>
      ) : (
        <div ref={pagesHostRef} className="space-y-3 print:space-y-0" />
      )}
    </div>
  );
}
