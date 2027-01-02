import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  EyeOff,
  KeyRound,
  Monitor,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import type { IncomingConnection, Peer, PeerOS } from '../types';
import { formatRustDeskId, normalizeId, validatePassword } from '../utils';
import { PlatformBadge } from './Icons';

interface SetPasswordModalProps {
  open: boolean;
  hasPermanentPassword: boolean;
  onClose: () => void;
  onSave: (password: string) => void;
  onRemove: () => void;
}

export const SetPasswordModal: React.FC<SetPasswordModalProps> = ({
  open,
  hasPermanentPassword,
  onClose,
  onSave,
  onRemove,
}) => {
  const [p0, setP0] = useState('');
  const [p1, setP1] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const { rules, passedCount, isValid } = validatePassword(p0.trim());
  const canSubmit = p0.trim().length > 0 || p1.trim().length > 0;

  const strengthColor =
    passedCount <= 1
      ? 'bg-red-500'
      : passedCount === 2
        ? 'bg-amber-500'
        : passedCount === 3
          ? 'bg-sky-500'
          : 'bg-rd-ready';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pass = p0.trim();
    if (!pass) {
      setError('Please enter a password or click Remove.');
      return;
    }
    if (!isValid) {
      setError('Password does not meet all security requirements.');
      return;
    }
    if (pass !== p1.trim()) {
      setError('The confirmation is not identical.');
      return;
    }
    onSave(pass);
    setP0('');
    setP1('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-rd-light-border dark:border-rd-dark-border flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-rd-accent" />
            Set Password
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              value={p0}
              onChange={(e) => {
                setP0(e.target.value);
                setError('');
              }}
              autoFocus
              className="w-full h-10 px-3 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              placeholder="Enter permanent password"
            />
            <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-rd-dark-bg overflow-hidden">
              <div
                className={`h-full transition-all ${strengthColor}`}
                style={{ width: `${(passedCount / 4) * 100}%` }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Confirmation
            </label>
            <input
              type="password"
              value={p1}
              onChange={(e) => {
                setP1(e.target.value);
                setError('');
              }}
              className="w-full h-10 px-3 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              placeholder="Confirm password"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {rules.map((rule) => (
              <span
                key={rule.id}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium ${
                  rule.valid
                    ? 'bg-[#d0f7ed] text-[#0a9471] dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-[#f7cde8] text-[#c6569d] dark:bg-pink-500/20 dark:text-pink-300'
                }`}
              >
                {rule.valid && <Check className="w-3 h-3" />}
                {rule.label}
              </span>
            ))}
          </div>

          {error && (
            <div className="text-xs text-red-500 font-medium">{error}</div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-rd-light-border dark:border-rd-dark-border text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-rd-dark-hover"
            >
              Cancel
            </button>
            {hasPermanentPassword && (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  setP0('');
                  setP1('');
                  setError('');
                  onClose();
                }}
                className="h-9 px-3.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            )}
            <button
              type="submit"
              disabled={!canSubmit}
              className="h-9 px-4 rounded-lg bg-rd-button hover:bg-rd-accent disabled:opacity-45 text-white text-xs font-medium"
            >
              OK
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddPeerModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (peer: Peer) => void;
}

export const AddPeerModal: React.FC<AddPeerModalProps> = ({
  open,
  onClose,
  onAdd,
}) => {
  const [id, setId] = useState('');
  const [alias, setAlias] = useState('');
  const [hostname, setHostname] = useState('');
  const [username, setUsername] = useState('admin');
  const [platform, setPlatform] = useState<PeerOS>('windows');
  const [favorite, setFavorite] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = normalizeId(id);
    if (!cleanId) return;
    onAdd({
      id: cleanId,
      alias: alias.trim() || `Device ${cleanId.slice(-3)}`,
      hostname: hostname.trim() || `host-${cleanId.slice(-4)}`,
      username: username.trim() || 'user',
      platform,
      online: true,
      tags: ['Saved'],
      favorite,
      lastConnected: 'Never',
    });
    setId('');
    setAlias('');
    setHostname('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-rd-light-border dark:border-rd-dark-border flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Monitor className="w-4 h-4 text-rd-accent" />
            Add Remote Peer
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Remote ID *
            </label>
            <input
              type="text"
              required
              value={id}
              onChange={(e) => setId(formatRustDeskId(e.target.value))}
              placeholder="123 456 789"
              className="w-full h-9 px-3 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Alias
              </label>
              <input
                type="text"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="Office PC"
                className="w-full h-9 px-3 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                OS Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PeerOS)}
                className="w-full h-9 px-2.5 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              >
                <option value="windows">Windows</option>
                <option value="linux">Linux</option>
                <option value="macos">macOS</option>
                <option value="android">Android</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Hostname
              </label>
              <input
                type="text"
                value={hostname}
                onChange={(e) => setHostname(e.target.value)}
                placeholder="workstation-01"
                className="w-full h-9 px-3 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full h-9 px-3 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={favorite}
              onChange={(e) => setFavorite(e.target.checked)}
              className="accent-rd-accent"
            />
            Pin to Favorites
          </label>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-rd-light-border dark:border-rd-dark-border text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-rd-dark-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-rd-button hover:bg-rd-accent text-white text-xs font-medium"
            >
              Save Peer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface IncomingSimulatorProps {
  connection: IncomingConnection | null;
  onDismiss: () => void;
  onOpenSecuritySettings: () => void;
}

export const IncomingConnectionOverlay: React.FC<IncomingSimulatorProps> = ({
  connection,
  onDismiss,
  onOpenSecuritySettings,
}) => {
  if (!connection) return null;

  const isHeadlessSilent =
    connection.cmWindowHidden && connection.trayIconHidden;

  return (
    <div className="fixed bottom-12 right-4 z-40 flex flex-col items-end gap-2 max-w-sm w-[calc(100%-2rem)]">
      {/* System tray indicator simulation */}
      <div className="rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white/95 dark:bg-rd-dark-panel/95 shadow-lg px-3 py-2 text-[11px] flex items-center gap-2">
        {connection.trayIconHidden ? (
          <>
            <BellOff className="w-3.5 h-3.5 text-rd-ready shrink-0" />
            <span className="text-slate-600 dark:text-slate-300">
              System tray suppressed (
              <code className="font-mono">hide-tray = 'Y'</code>)
            </span>
          </>
        ) : (
          <>
            <Bell className="w-3.5 h-3.5 text-rd-accent shrink-0" />
            <span className="text-slate-600 dark:text-slate-300">
              System tray icon spawned (<code>--tray</code>)
            </span>
          </>
        )}
      </div>

      {/* Connection Management (CM) window simulation */}
      {connection.cmWindowHidden ? (
        <div className="w-full rounded-xl border border-rd-ready/40 bg-white/95 dark:bg-rd-dark-panel/95 shadow-2xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-rd-ready font-semibold text-xs">
              <EyeOff className="w-4 h-4" />
              Connection Management Window Hidden
            </div>
            <button
              onClick={onDismiss}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Simulated incoming session from{' '}
            <strong className="font-mono">
              {formatRustDeskId(connection.peerId)}
            </strong>{' '}
            ({connection.peerName}) is active silently because{' '}
            <code className="font-mono text-[11px]">allow-hide-cm = 'Y'</code>,{' '}
            <code className="font-mono text-[11px]">
              approve-mode = 'password'
            </code>
            , and{' '}
            <code className="font-mono text-[11px]">
              use-permanent-password
            </code>{' '}
            are enabled.
            {isHeadlessSilent
              ? ' No tray icon or CM popup is displayed to the host user.'
              : ''}
          </p>
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={onOpenSecuritySettings}
              className="text-[11px] font-medium text-rd-accent hover:underline"
            >
              Security Settings
            </button>
            <button
              onClick={onDismiss}
              className="h-7 px-3 rounded-md bg-slate-800 dark:bg-white/10 hover:bg-slate-700 text-white text-xs font-medium"
            >
              End Simulation
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel shadow-2xl overflow-hidden">
          <div className="px-4 py-2.5 bg-rd-accent text-white flex items-center justify-between">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              RustDesk — Connection Management
            </span>
            <button
              onClick={onDismiss}
              className="text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <PlatformBadge platform={connection.platform} />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {connection.peerName}
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatRustDeskId(connection.peerId)} · {connection.ip}
                </div>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              CM window is <strong>visible</strong>. Enable{' '}
              <code className="font-mono">allow-hide-cm</code> with permanent
              password mode to hide it.
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={onOpenSecuritySettings}
                className="h-8 px-2.5 rounded-md text-xs text-rd-accent hover:bg-rd-accent/10"
              >
                Configure
              </button>
              <button
                onClick={onDismiss}
                className="h-8 px-3 rounded-md bg-rd-error hover:bg-red-600 text-white text-xs font-medium"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
