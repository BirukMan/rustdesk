import React from 'react';
import { Monitor, Smartphone, Terminal, Laptop } from 'lucide-react';
import type { PeerOS } from '../types';

export const RustDeskLogo: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="RustDesk Logo"
  >
    <rect width="64" height="64" rx="14" fill="#0071FF" />
    <path
      d="M19.5 23.5A15 15 0 0 1 44 21.8"
      stroke="white"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M44.5 40.5A15 15 0 0 1 20 42.2"
      stroke="white"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M44 13v9.5h-9.5"
      stroke="white"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20 51v-9.5h9.5"
      stroke="white"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PlatformBadge: React.FC<{
  platform: PeerOS;
  className?: string;
}> = ({ platform, className = '' }) => {
  switch (platform) {
    case 'windows':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-md bg-sky-500/15 text-sky-500 p-1.5 ${className}`}
          title="Windows"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
            <path d="M3 5.5L10.5 4.4V11.3H3V5.5ZM3 18.5L10.5 19.6V12.7H3V18.5ZM11.7 4.2L21 2.8V11.3H11.7V4.2ZM11.7 19.8L21 21.2V12.7H11.7V19.8Z" />
          </svg>
        </span>
      );
    case 'linux':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-md bg-amber-500/15 text-amber-500 p-1.5 ${className}`}
          title="Linux"
        >
          <Terminal className="w-4 h-4" />
        </span>
      );
    case 'macos':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-md bg-slate-500/15 text-slate-600 dark:text-slate-300 p-1.5 ${className}`}
          title="macOS"
        >
          <Laptop className="w-4 h-4" />
        </span>
      );
    case 'android':
      return (
        <span
          className={`inline-flex items-center justify-center rounded-md bg-emerald-500/15 text-emerald-500 p-1.5 ${className}`}
          title="Android"
        >
          <Smartphone className="w-4 h-4" />
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center justify-center rounded-md bg-blue-500/15 text-blue-500 p-1.5 ${className}`}
        >
          <Monitor className="w-4 h-4" />
        </span>
      );
  }
};
