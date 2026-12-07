import React, { useEffect, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  ssid: string;
  password: string;
  security: 'WPA' | 'nopass';
  title: string;
  subtitle: string;
  copyLabel: string;
}

export function QrCodeBox({
  ssid,
  password,
  security,
  title,
  subtitle,
  copyLabel,
}: QrCodeBoxProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const escapeWifiField = (val: string) => val.replace(/([\\;,:"])/g, '\\$1');
  const payload =
    security === 'nopass' || !password
      ? `WIFI:T:nopass;S:${escapeWifiField(ssid)};;`
      : `WIFI:T:WPA;S:${escapeWifiField(ssid)};P:${escapeWifiField(password)};;`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(payload, {
      type: 'svg',
      margin: 1,
      width: 104,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (!cancelled) setSvgMarkup(svg);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [payload]);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(password || ssid).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ssid || 'wifi'}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-3.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] p-3">
      <div
        className="h-24 w-24 shrink-0 rounded-lg bg-white p-1.5 border border-slate-200 flex items-center justify-center [&>svg]:h-full [&>svg]:w-full"
        aria-label={`QR code for ${ssid}`}
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
      <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
        <div>
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{title}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</div>
        </div>
        <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 flex flex-wrap justify-center sm:justify-start gap-x-3 gap-y-0.5">
          <span className="truncate">SSID: {ssid || '—'}</span>
          <span className="truncate">
            Key: {security === 'nopass' || !password ? 'Open' : password}
          </span>
        </div>
        <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40 whitespace-nowrap"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            <span>{copyLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40 whitespace-nowrap"
          >
            <Download className="h-3 w-3" />
            <span>SVG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
