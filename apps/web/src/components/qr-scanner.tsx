'use client';
import { useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';

export function QrScanner({ onScan }: { onScan: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let disposed = false;
    let controls: IScannerControls | undefined;
    let scanned = false;
    void import('@zxing/browser').then(async ({ BrowserQRCodeReader }) => {
      if (disposed || !video.current) return;
      controls = await new BrowserQRCodeReader().decodeFromVideoDevice(undefined, video.current, (result, _, scanner) => {
        if (!result || disposed || scanned) return;
        scanned = true;
        scanner.stop();
        onScan(result.getText());
      });
      if (disposed || scanned) controls.stop();
    }).catch(() => { if (!disposed) setError('No se pudo abrir la cámara. Autoriza el acceso o ingresa el código manualmente.'); });
    return () => { disposed = true; controls?.stop(); };
  }, [onScan]);
  return <div className="space-y-2"><video ref={video} muted playsInline className="w-full max-w-sm rounded-lg bg-slate-900" /><p className="text-sm text-slate-500">{error || 'Enfoca el código QR del ticket.'}</p></div>;
}
