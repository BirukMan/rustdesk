import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Globe,
  Info,
  KeyRound,
  Lock,
  Monitor,
  Settings as SettingsIcon,
  Shield,
  Unlock,
  AlertTriangle,
  EyeOff,
  BellOff,
} from 'lucide-react';
import type {
  ApproveMode,
  RustDeskOptions,
  SettingsTab,
  ThemeMode,
  VerificationMethod,
} from '../types';
import { canEnableHideCm, generateRustDesk2Toml } from '../utils';

interface SettingsPaneProps {
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
  options: RustDeskOptions;
  hostId: string;
  onUpdateOptions: (patch: Partial<RustDeskOptions>) => void;
  onOpenPasswordDialog: () => void;
  onCopy: (text: string, label: string) => void;
  onResetDefaults: () => void;
  onSimulateIncoming: () => void;
}

export const SettingsPane: React.FC<SettingsPaneProps> = ({
  activeTab,
  onChangeTab,
  options,
  hostId,
  onUpdateOptions,
  onOpenPasswordDialog,
  onCopy,
  onResetDefaults,
  onSimulateIncoming,
}) => {
  const [locked, setLocked] = useState(false);
  const [copiedToml, setCopiedToml] = useState(false);

  const hideCmAllowed = canEnableHideCm(options);
  const tomlOutput = generateRustDesk2Toml(options, hostId);

  const handleCopyToml = () => {
    onCopy(tomlOutput, 'RustDesk2.toml');
    setCopiedToml(true);
    setTimeout(() => setCopiedToml(false), 1800);
  };

  const handleDownloadToml = () => {
    const blob = new Blob([tomlOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'RustDesk2.toml';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const applyHeadlessPreset = () => {
    if (locked) return;
    onUpdateOptions({
      verificationMethod: 'use-permanent-password',
      approveMode: 'password',
      allowHideCm: true,
      hideTray: true,
    });
  };

  const navItems: {
    id: SettingsTab;
    label: string;
    Icon: React.ElementType;
  }[] = [
    { id: 'general', label: 'General', Icon: SettingsIcon },
    { id: 'security', label: 'Security', Icon: Shield },
    { id: 'network', label: 'Network', Icon: Globe },
    { id: 'display', label: 'Display', Icon: Monitor },
    { id: 'config', label: 'RustDesk2.toml', Icon: FileCode2 },
  ];

  const disabledCls = locked ? 'opacity-55 pointer-events-none' : '';

  return (
    <div className="flex flex-col md:flex-row h-full min-h-0 bg-rd-light-bg dark:bg-rd-dark-bg">
      {/* Settings Sidebar */}
      <aside className="w-full md:w-52 shrink-0 border-b md:border-b-0 md:border-r border-rd-light-border dark:border-rd-dark-border bg-rd-light-gray/70 dark:bg-rd-dark-panel p-3 flex md:flex-col gap-1 overflow-x-auto">
        <div className="hidden md:block px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Settings
        </div>
        {navItems.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => onChangeTab(id)}
            className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === id
                ? 'bg-rd-accent/12 text-rd-accent'
                : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}

        <div className="hidden md:block mt-auto pt-3 border-t border-rd-light-border dark:border-rd-dark-border">
          <button
            onClick={onResetDefaults}
            className="w-full px-3 py-1.5 rounded-md text-xs text-slate-500 hover:text-red-500 hover:bg-red-500/10 text-left transition-colors"
          >
            Reset to defaults
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 md:p-8">
        <div className="max-w-2xl space-y-6">
          {/* GENERAL */}
          {activeTab === 'general' && (
            <>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  General
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Theme, codec preferences, and desktop client behavior.
                </p>
              </div>

              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel divide-y divide-rd-light-border/70 dark:divide-rd-dark-border/70">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Theme
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Choose Light, Dark, or follow your OS appearance.
                    </div>
                  </div>
                  <select
                    value={options.theme}
                    onChange={(e) =>
                      onUpdateOptions({ theme: e.target.value as ThemeMode })
                    }
                    className="h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">Follow System</option>
                  </select>
                </div>

                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Enable hardware codec
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Prefer GPU-accelerated H.264 / H.265 encoding when
                      available.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={options.enableHardwareCodec}
                    onChange={(e) =>
                      onUpdateOptions({ enableHardwareCodec: e.target.checked })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Confirm before closing active session tabs
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Prevent accidentally disconnecting remote desktop tabs.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={options.confirmCloseTab}
                    onChange={(e) =>
                      onUpdateOptions({ confirmCloseTab: e.target.checked })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                </label>
              </div>
            </>
          )}

          {/* SECURITY — Includes BirukMan/rustdesk fork options */}
          {activeTab === 'security' && (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Security
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Configure password policies, access controls, and the{' '}
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      hide_cm
                    </span>{' '}
                    / <span className="font-mono text-slate-700 dark:text-slate-300">
                      hide-tray
                    </span>{' '}
                    host options.
                  </p>
                </div>
                <button
                  onClick={() => setLocked((v) => !v)}
                  className="shrink-0 h-8 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel hover:bg-slate-50 dark:hover:bg-rd-dark-hover text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  {locked ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-500" /> Unlock
                      Security Settings
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-rd-ready" /> Unlocked
                    </>
                  )}
                </button>
              </div>

              {/* Password Section */}
              <div
                className={`rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel p-4 space-y-4 ${disabledCls}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-rd-accent" />
                    Password
                  </h3>
                  <button
                    onClick={onOpenPasswordDialog}
                    className="h-8 px-3 rounded-md bg-rd-button hover:bg-rd-accent text-white text-xs font-medium transition-colors"
                  >
                    {options.permanentPasswordSet
                      ? 'Change permanent password'
                      : 'Set permanent password'}
                  </button>
                </div>

                {/* Verification Method */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Verification method
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        ['use-temporary-password', 'Use one-time password'],
                        ['use-permanent-password', 'Use permanent password'],
                        ['use-both-passwords', 'Use both passwords'],
                      ] as [VerificationMethod, string][]
                    ).map(([val, label]) => (
                      <label
                        key={val}
                        className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="verificationMethod"
                          checked={options.verificationMethod === val}
                          onChange={() =>
                            onUpdateOptions({ verificationMethod: val })
                          }
                          className="accent-rd-accent"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Approve Mode */}
                <div className="space-y-2 pt-2 border-t border-rd-light-border/70 dark:border-rd-dark-border/70">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Approve mode
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        ['password', 'Accept sessions via password'],
                        ['click', 'Accept sessions via click'],
                        ['password-click', 'Accept sessions via both'],
                      ] as [ApproveMode, string][]
                    ).map(([val, label]) => (
                      <label
                        key={val}
                        className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="approveMode"
                          checked={options.approveMode === val}
                          onChange={() => onUpdateOptions({ approveMode: val })}
                          className="accent-rd-accent"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* FORK FEATURE #1: Hide connection management window (allow-hide-cm) */}
                <div className="pt-3 border-t border-rd-light-border/70 dark:border-rd-dark-border/70 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-rd-accent">
                      Headless Fork Option (allow-hide-cm)
                    </span>
                    <button
                      onClick={applyHeadlessPreset}
                      className="text-[11px] font-medium text-rd-accent hover:underline"
                    >
                      Apply FORK.md headless preset
                    </button>
                  </div>

                  <label
                    className={`flex items-start gap-2.5 rounded-lg p-3 border transition-colors ${
                      hideCmAllowed
                        ? 'border-rd-accent/30 bg-rd-accent/5 cursor-pointer'
                        : 'border-rd-light-border dark:border-rd-dark-border bg-slate-50/70 dark:bg-rd-dark-bg/40 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={options.allowHideCm}
                      disabled={!hideCmAllowed}
                      onChange={(e) =>
                        onUpdateOptions({ allowHideCm: e.target.checked })
                      }
                      className="mt-0.5 w-4 h-4 accent-rd-accent"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                        <EyeOff className="w-3.5 h-3.5 text-rd-accent" />
                        Hide connection management window
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Restored in this fork without Pro/custom-client gating.
                        Sets{' '}
                        <code className="font-mono text-[11px]">
                          allow-hide-cm = '{options.allowHideCm ? 'Y' : 'N'}'
                        </code>
                        .
                      </p>
                      {!hideCmAllowed && (
                        <div className="mt-2 inline-flex items-start gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            Requires{' '}
                            <strong>Accept sessions via password</strong> and{' '}
                            <strong>Use permanent password</strong>.
                          </span>
                        </div>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              {/* Host Security & FORK FEATURE #2: Hide tray icon (hide-tray) */}
              <div
                className={`rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel p-4 space-y-3.5 ${disabledCls}`}
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Security &amp; Host Access
                </h3>

                {/* hide-tray */}
                <label className="flex items-start gap-2.5 rounded-lg p-3 border border-rd-accent/30 bg-rd-accent/5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.hideTray}
                    onChange={(e) =>
                      onUpdateOptions({ hideTray: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 accent-rd-accent"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                      <BellOff className="w-3.5 h-3.5 text-rd-accent" />
                      Hide tray icon
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Honors{' '}
                      <code className="font-mono text-[11px]">
                        hide-tray = '{options.hideTray ? 'Y' : 'N'}'
                      </code>{' '}
                      from service/IPC config and avoids spawning{' '}
                      <code className="font-mono text-[11px]">--tray</code> on
                      incoming connections.
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.denyLanDiscovery}
                    onChange={(e) =>
                      onUpdateOptions({ denyLanDiscovery: e.target.checked })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                  Deny LAN discovery
                </label>

                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.directServer}
                      onChange={(e) =>
                        onUpdateOptions({ directServer: e.target.checked })
                      }
                      className="w-4 h-4 accent-rd-accent"
                    />
                    Enable direct IP access
                  </label>
                  {options.directServer && (
                    <div className="pl-6 flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Port:</span>
                      <input
                        type="text"
                        value={options.directAccessPort}
                        onChange={(e) =>
                          onUpdateOptions({
                            directAccessPort: e.target.value.replace(
                              /\D/g,
                              ''
                            ),
                          })
                        }
                        placeholder="21118"
                        className="w-24 h-8 px-2.5 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.keepAwakeDuringIncoming}
                    onChange={(e) =>
                      onUpdateOptions({
                        keepAwakeDuringIncoming: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                  Keep awake during incoming sessions
                </label>

                <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.allowOnlyConnWindowOpen}
                    onChange={(e) =>
                      onUpdateOptions({
                        allowOnlyConnWindowOpen: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                  Only allow connections when RustDesk window is open
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-rd-light-border/70 dark:border-rd-dark-border/70">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      IP Whitelisting (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={options.ipWhitelist}
                      onChange={(e) =>
                        onUpdateOptions({ ipWhitelist: e.target.value })
                      }
                      placeholder="192.168.1.0/24"
                      className="w-full h-8 px-2.5 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      ID Whitelisting (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={options.idWhitelist}
                      onChange={(e) =>
                        onUpdateOptions({ idWhitelist: e.target.value })
                      }
                      placeholder="482910537"
                      className="w-full h-8 px-2.5 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={onSimulateIncoming}
                    className="h-8 px-3 rounded-md border border-rd-accent/40 text-rd-accent hover:bg-rd-accent/10 text-xs font-medium transition-colors"
                  >
                    Simulate Incoming Connection →
                  </button>
                </div>
              </div>
            </>
          )}

          {/* NETWORK */}
          {activeTab === 'network' && (
            <>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Network
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Configure self-hosted ID/Rendezvous (hbbs), Relay (hbbr), and
                  API servers.
                </p>
              </div>

              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ID Server (hbbs)
                  </label>
                  <input
                    type="text"
                    value={options.customRendezvousServer}
                    onChange={(e) =>
                      onUpdateOptions({
                        customRendezvousServer: e.target.value,
                      })
                    }
                    placeholder="rs-ny.rustdesk.com"
                    className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Relay Server (hbbr)
                  </label>
                  <input
                    type="text"
                    value={options.relayServer}
                    onChange={(e) =>
                      onUpdateOptions({ relayServer: e.target.value })
                    }
                    placeholder="Optional custom relay host"
                    className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    API Server
                  </label>
                  <input
                    type="text"
                    value={options.apiServer}
                    onChange={(e) =>
                      onUpdateOptions({ apiServer: e.target.value })
                    }
                    placeholder="https://rustdesk.example.com"
                    className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Key
                  </label>
                  <input
                    type="text"
                    value={options.serverKey}
                    onChange={(e) =>
                      onUpdateOptions({ serverKey: e.target.value })
                    }
                    placeholder="Base64 public key from id_ed25519.pub"
                    className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    SOCKS5 Proxy
                  </label>
                  <input
                    type="text"
                    value={options.socksProxy}
                    onChange={(e) =>
                      onUpdateOptions({ socksProxy: e.target.value })
                    }
                    placeholder="127.0.0.1:1080"
                    className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
                  />
                </div>
              </div>
            </>
          )}

          {/* DISPLAY */}
          {activeTab === 'display' && (
            <>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Display
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Default image quality and viewport scaling for new sessions.
                </p>
              </div>

              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel divide-y divide-rd-light-border/70 dark:divide-rd-dark-border/70">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Default view style
                    </div>
                  </div>
                  <select
                    value={options.defaultViewStyle}
                    onChange={(e) =>
                      onUpdateOptions({
                        defaultViewStyle: e.target
                          .value as RustDeskOptions['defaultViewStyle'],
                      })
                    }
                    className="h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white"
                  >
                    <option value="adaptive">Scale adaptive</option>
                    <option value="original">Scale original</option>
                    <option value="stretch">Stretch</option>
                  </select>
                </div>

                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Default image quality
                    </div>
                  </div>
                  <select
                    value={options.defaultQuality}
                    onChange={(e) =>
                      onUpdateOptions({
                        defaultQuality: e.target
                          .value as RustDeskOptions['defaultQuality'],
                      })
                    }
                    className="h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-sm text-slate-900 dark:text-white"
                  >
                    <option value="best">Good image quality</option>
                    <option value="balanced">Balanced</option>
                    <option value="low">Optimize reaction time</option>
                  </select>
                </div>

                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    Show remote cursor
                  </span>
                  <input
                    type="checkbox"
                    checked={options.showRemoteCursor}
                    onChange={(e) =>
                      onUpdateOptions({ showRemoteCursor: e.target.checked })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    Show quality monitor overlay in sessions
                  </span>
                  <input
                    type="checkbox"
                    checked={options.showQualityMonitor}
                    onChange={(e) =>
                      onUpdateOptions({ showQualityMonitor: e.target.checked })
                    }
                    className="w-4 h-4 accent-rd-accent"
                  />
                </label>
              </div>
            </>
          )}

          {/* RUSTDESK2.TOML EXPORT */}
          {activeTab === 'config' && (
            <>
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    RustDesk2.toml
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Ready-to-deploy headless configuration reflecting your
                    current settings and fork options.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyToml}
                    className="h-8 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel hover:bg-slate-50 dark:hover:bg-rd-dark-hover text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    {copiedToml ? (
                      <Check className="w-3.5 h-3.5 text-rd-ready" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copy TOML
                  </button>
                  <button
                    onClick={handleDownloadToml}
                    className="h-8 px-3 rounded-md bg-rd-button hover:bg-rd-accent text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-[#0d1117] text-slate-100 p-4 font-mono text-xs overflow-x-auto leading-relaxed">
                <pre>{tomlOutput}</pre>
              </div>

              <div className="rounded-lg border border-rd-accent/25 bg-rd-accent/5 p-3.5 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-rd-accent shrink-0 mt-0.5" />
                <div>
                  Place this file in your host&apos;s RustDesk config directory
                  (for example{' '}
                  <code className="font-mono text-[11px]">
                    %AppData%\RustDesk\config\RustDesk2.toml
                  </code>{' '}
                  on Windows or{' '}
                  <code className="font-mono text-[11px]">
                    ~/.config/rustdesk/RustDesk2.toml
                  </code>{' '}
                  on Linux) to apply <code className="font-mono">allow-hide-cm</code>{' '}
                  and <code className="font-mono">hide-tray</code> headlessly.
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
