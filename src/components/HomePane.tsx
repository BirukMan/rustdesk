import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Edit3,
  EyeOff,
  FolderSync,
  MoreVertical,
  Network,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Star,
  Terminal,
  Trash2,
  Video,
  Monitor,
  ShieldCheck,
  Clock,
  Wifi,
  BookOpen,
  Play,
  Square,
  BellOff,
} from 'lucide-react';
import type {
  HostState,
  Peer,
  RustDeskOptions,
  SessionMode,
  SettingsTab,
} from '../types';
import {
  formatRustDeskId,
  isHideCmActive,
  normalizeId,
  osLabel,
} from '../utils';
import { PlatformBadge, RustDeskLogo } from './Icons';

interface HomePaneProps {
  hostState: HostState;
  options: RustDeskOptions;
  peers: Peer[];
  lastRemoteId: string;
  onRefreshPassword: () => void;
  onCopy: (text: string, label: string) => void;
  onOpenSettings: (tab?: SettingsTab) => void;
  onConnect: (
    peerOrId: Peer | string,
    mode?: SessionMode,
    loginMethod?: 'password' | 'request-approval'
  ) => void;
  onToggleFavorite: (peerId: string) => void;
  onDeletePeer: (peerId: string) => void;
  onAddPeerClick: () => void;
  onToggleService: () => void;
  onSimulateIncoming: () => void;
  onOpenPasswordDialog: () => void;
}

type PeerSubTab = 'recent' | 'favorites' | 'discovered' | 'address-book';

export const HomePane: React.FC<HomePaneProps> = ({
  hostState,
  options,
  peers,
  lastRemoteId,
  onRefreshPassword,
  onCopy,
  onOpenSettings,
  onConnect,
  onToggleFavorite,
  onDeletePeer,
  onAddPeerClick,
  onToggleService,
  onSimulateIncoming,
  onOpenPasswordDialog,
}) => {
  const [remoteInput, setRemoteInput] = useState(
    lastRemoteId ? formatRustDeskId(lastRemoteId) : ''
  );
  const [inputFocused, setInputFocused] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [requestSubOpen, setRequestSubOpen] = useState(false);
  const [activePeerTab, setActivePeerTab] = useState<PeerSubTab>('recent');
  const [peerSearch, setPeerSearch] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPw, setCopiedPw] = useState(false);
  const [peerMenuId, setPeerMenuId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
        setRequestSubOpen(false);
      }
      if (
        inputWrapperRef.current &&
        !inputWrapperRef.current.contains(e.target as Node)
      ) {
        setInputFocused(false);
      }
      setPeerMenuId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const showOneTimePassword =
    options.approveMode !== 'click' &&
    options.verificationMethod !== 'use-permanent-password';

  const hideCmEffective = isHideCmActive(options);

  const autocompleteMatches = useMemo(() => {
    const q = remoteInput.toLowerCase().replace(/\s+/g, '');
    if (!q) return [];
    return peers.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.alias.toLowerCase().includes(q) ||
        p.hostname.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q)
    );
  }, [remoteInput, peers]);

  const filteredPeers = useMemo(() => {
    let list = peers;
    if (activePeerTab === 'favorites') {
      list = peers.filter((p) => p.favorite);
    } else if (activePeerTab === 'discovered') {
      list = peers.filter((p) => p.discovered);
    }
    const q = peerSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.id.includes(q.replace(/\s+/g, '')) ||
        p.alias.toLowerCase().includes(q) ||
        p.hostname.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [peers, activePeerTab, peerSearch]);

  const handleRefresh = () => {
    setSpinning(true);
    onRefreshPassword();
    setTimeout(() => setSpinning(false), 550);
  };

  const handleCopyId = () => {
    onCopy(hostState.hostId, 'Host ID');
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const handleCopyPw = () => {
    if (!showOneTimePassword) return;
    onCopy(hostState.oneTimePassword, 'One-time password');
    setCopiedPw(true);
    setTimeout(() => setCopiedPw(false), 1500);
  };

  const handleConnectSubmit = (
    mode: SessionMode = 'desktop',
    loginMethod: 'password' | 'request-approval' = 'password'
  ) => {
    const clean = normalizeId(remoteInput);
    if (!clean) return;
    const matched = peers.find((p) => p.id === clean);
    onConnect(matched ?? clean, mode, loginMethod);
    setMoreOpen(false);
    setRequestSubOpen(false);
  };

  const statusColor = options.stopService
    ? 'bg-rd-warn'
    : hostState.svcStatus === 'ready'
      ? 'bg-rd-ready'
      : hostState.svcStatus === 'connecting'
        ? 'bg-rd-warn'
        : 'bg-rd-error';

  const statusLabel = options.stopService
    ? 'Service is not running'
    : hostState.svcStatus === 'ready'
      ? 'Ready'
      : hostState.svcStatus === 'connecting'
        ? 'Connecting to RustDesk network...'
        : 'Not ready. Please check your connection';

  const isCustomServer = Boolean(options.customRendezvousServer.trim());

  return (
    <div className="flex flex-col md:flex-row h-full min-h-0 overflow-hidden">
      {/* LEFT PANE — Matches desktop_home_page.dart buildLeftPane */}
      <aside className="w-full md:w-[250px] shrink-0 bg-rd-light-gray dark:bg-rd-dark-panel border-b md:border-b-0 md:border-r border-rd-light-border dark:border-rd-dark-border flex flex-col overflow-y-auto">
        <div className="p-5 flex-1">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <RustDeskLogo className="w-8 h-8" />
              <div>
                <div className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-white leading-none">
                  RustDesk
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  v1.5.5 · hide_cm
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenSettings('general')}
              title="Settings"
              className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-5">
            <h2 className="text-[17px] font-semibold text-slate-900 dark:text-white">
              Your Desktop
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Your desktop can be accessed with this ID and password.
            </p>
          </div>

          {/* ID Board with RustDesk MyTheme.accent bar */}
          <div className="border-l-2 border-rd-accent pl-3 py-0.5 mb-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ID
              </span>
              <button
                onClick={handleCopyId}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rd-accent transition-colors"
                title="Copy ID"
              >
                {copiedId ? (
                  <Check className="w-3.5 h-3.5 text-rd-ready" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <button
              onDoubleClick={handleCopyId}
              onClick={handleCopyId}
              className="mt-1 text-left font-display text-[22px] font-medium tracking-wide text-slate-900 dark:text-white tabular-nums hover:text-rd-accent transition-colors"
              title="Click to copy ID"
            >
              {formatRustDeskId(hostState.hostId)}
            </button>
          </div>

          {/* Password Board */}
          <div className="border-l-2 border-rd-accent pl-3 py-0.5 mb-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {showOneTimePassword
                  ? 'One-time Password'
                  : options.verificationMethod === 'use-permanent-password'
                    ? 'Permanent Password'
                    : 'Click to Approve'}
              </span>
              <div className="flex items-center gap-1">
                {showOneTimePassword && (
                  <button
                    onClick={handleRefresh}
                    className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                    title="Refresh Password"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${spinning ? 'animate-spin-once' : ''}`}
                    />
                  </button>
                )}
                <button
                  onClick={onOpenPasswordDialog}
                  className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                  title="Change Permanent Password"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              {showOneTimePassword ? (
                <button
                  onClick={handleCopyPw}
                  className="font-mono text-[15px] font-medium tracking-wider text-slate-900 dark:text-white hover:text-rd-accent transition-colors"
                  title="Click to copy password"
                >
                  {hostState.oneTimePassword}
                </button>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400 italic">
                  {options.approveMode === 'click'
                    ? 'One-time password disabled'
                    : options.permanentPasswordSet
                      ? 'Permanent password set'
                      : 'No password set'}
                </span>
              )}
              {showOneTimePassword && (
                <button
                  onClick={handleCopyPw}
                  className="text-slate-400 hover:text-rd-accent transition-colors"
                  title="Copy Password"
                >
                  {copiedPw ? (
                    <Check className="w-3.5 h-3.5 text-rd-ready" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Host Fork Options Summary */}
          <div className="rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white/70 dark:bg-rd-dark-bg/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Host Policy
              </span>
              <button
                onClick={() => onOpenSettings('security')}
                className="text-[11px] font-medium text-rd-accent hover:underline"
              >
                Configure
              </button>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                Hide CM
              </span>
              <span
                className={`font-mono text-[11px] font-medium ${
                  hideCmEffective
                    ? 'text-rd-ready'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {hideCmEffective ? 'Active' : 'Off'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <BellOff className="w-3.5 h-3.5 text-slate-400" />
                Hide Tray
              </span>
              <span
                className={`font-mono text-[11px] font-medium ${
                  options.hideTray
                    ? 'text-rd-ready'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {options.hideTray ? 'Active' : 'Off'}
              </span>
            </div>
            <button
              onClick={onSimulateIncoming}
              className="w-full mt-1 py-1.5 px-2.5 text-xs font-medium rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel hover:bg-slate-50 dark:hover:bg-rd-dark-hover text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-rd-accent" />
              Test Incoming Host
            </button>
          </div>
        </div>

        {/* Left pane bottom quick settings button */}
        <div className="px-5 py-3 border-t border-rd-light-border dark:border-rd-dark-border flex items-center justify-between">
          <button
            onClick={() => onOpenSettings('security')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            Security Settings
          </button>
          <button
            onClick={onToggleService}
            title={options.stopService ? 'Start service' : 'Stop service'}
            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rd-accent transition-colors"
          >
            {options.stopService ? (
              <>
                <Play className="w-3 h-3" /> Start
              </>
            ) : (
              <>
                <Square className="w-3 h-3" /> Stop
              </>
            )}
          </button>
        </div>
      </aside>

      {/* RIGHT PANE — Matches connection_page.dart */}
      <section className="flex-1 flex flex-col min-w-0 bg-rd-light-bg dark:bg-rd-dark-bg">
        <div className="flex-1 flex flex-col min-h-0 p-5 md:p-6 overflow-hidden">
          {/* Remote ID Control Box */}
          <div className="max-w-[540px] w-full">
            <div className="rounded-[13px] border border-rd-light-border dark:border-rd-dark-border bg-rd-light-panel/50 dark:bg-rd-dark-panel/50 p-5">
              <h2 className="text-[17px] font-semibold text-slate-900 dark:text-white mb-3.5">
                Control Remote Desktop
              </h2>
              <div className="relative" ref={inputWrapperRef}>
                <input
                  type="text"
                  value={remoteInput}
                  onFocus={() => setInputFocused(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^[\d\s]*$/.test(val)) {
                      setRemoteInput(formatRustDeskId(val));
                    } else {
                      setRemoteInput(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleConnectSubmit('desktop');
                    }
                  }}
                  placeholder={inputFocused ? '' : 'Enter Remote ID'}
                  className="w-full h-12 px-4 rounded-lg bg-white dark:bg-rd-dark-bg border border-rd-light-border dark:border-rd-dark-border text-[20px] font-display tracking-wide text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rd-accent/40 focus:border-rd-accent transition-all"
                  autoComplete="off"
                  spellCheck={false}
                />

                {/* Autocomplete Dropdown */}
                {inputFocused && autocompleteMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-[52px] z-30 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel shadow-xl overflow-hidden max-h-56 overflow-y-auto">
                    {autocompleteMatches.map((peer) => (
                      <button
                        key={peer.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setRemoteInput(formatRustDeskId(peer.id));
                          setInputFocused(false);
                        }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-rd-dark-hover transition-colors border-b last:border-b-0 border-rd-light-border/60 dark:border-rd-dark-border/60"
                      >
                        <PlatformBadge platform={peer.platform} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {peer.alias || peer.hostname}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            {formatRustDeskId(peer.id)} · {peer.username}@
                            {peer.hostname}
                          </div>
                        </div>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            peer.online ? 'bg-rd-ready' : 'bg-slate-400'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 mt-3.5">
                <button
                  onClick={() => handleConnectSubmit('desktop')}
                  disabled={!normalizeId(remoteInput)}
                  className="h-8 px-4 rounded-md bg-rd-button hover:bg-rd-accent disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
                >
                  Connect
                </button>
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => {
                      setMoreOpen((v) => !v);
                      setRequestSubOpen(false);
                    }}
                    title="More connection modes"
                    className="h-8 w-8 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg hover:bg-slate-100 dark:hover:bg-rd-dark-hover flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        moreOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {moreOpen && (
                    <div className="absolute right-0 mt-1.5 w-52 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel shadow-xl py-1 z-40 text-sm">
                      <button
                        onClick={() => handleConnectSubmit('file-transfer')}
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-rd-dark-hover"
                      >
                        <FolderSync className="w-4 h-4 text-slate-400" />
                        Transfer file
                      </button>
                      <button
                        onClick={() => handleConnectSubmit('view-camera')}
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-rd-dark-hover"
                      >
                        <Video className="w-4 h-4 text-slate-400" />
                        View camera
                      </button>
                      <button
                        onClick={() => handleConnectSubmit('terminal')}
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-rd-dark-hover"
                      >
                        <Terminal className="w-4 h-4 text-slate-400" />
                        Terminal (beta)
                      </button>
                      <button
                        onClick={() => handleConnectSubmit('tcp-tunneling')}
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-rd-dark-hover"
                      >
                        <Network className="w-4 h-4 text-slate-400" />
                        TCP tunneling
                      </button>
                      <div className="my-1 border-t border-rd-light-border dark:border-rd-dark-border" />
                      <button
                        onClick={() => setRequestSubOpen((v) => !v)}
                        className="w-full px-3 py-2 text-left flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-rd-dark-hover"
                      >
                        <span>Request approval</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            requestSubOpen ? 'rotate-180' : '-rotate-90'
                          }`}
                        />
                      </button>
                      {requestSubOpen && (
                        <div className="bg-slate-50 dark:bg-rd-dark-bg/70 py-1 border-t border-rd-light-border/60 dark:border-rd-dark-border/60">
                          {(
                            [
                              ['Connect', 'desktop'],
                              ['Transfer file', 'file-transfer'],
                              ['Terminal (beta)', 'terminal'],
                              ['TCP tunneling', 'tcp-tunneling'],
                            ] as [string, SessionMode][]
                          ).map(([label, mode]) => (
                            <button
                              key={mode}
                              onClick={() =>
                                handleConnectSubmit(mode, 'request-approval')
                              }
                              className="w-full pl-6 pr-3 py-1.5 text-left text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-rd-dark-hover"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="my-4 border-t border-rd-light-border dark:border-rd-dark-border" />

          {/* Peer Tabs Header — Matches PeerTabPage */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-1 bg-rd-light-panel dark:bg-rd-dark-panel p-1 rounded-lg border border-rd-light-border/70 dark:border-rd-dark-border/70">
              {(
                [
                  { id: 'recent', label: 'Recent Sessions', Icon: Clock },
                  { id: 'favorites', label: 'Favorites', Icon: Star },
                  { id: 'discovered', label: 'Discovered', Icon: Wifi },
                  { id: 'address-book', label: 'Address Book', Icon: BookOpen },
                ] as { id: PeerSubTab; label: string; Icon: React.ElementType }[]
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setActivePeerTab(id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activePeerTab === id
                      ? 'bg-white dark:bg-rd-dark-bg text-rd-accent shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={peerSearch}
                  onChange={(e) => setPeerSearch(e.target.value)}
                  placeholder="Search peers..."
                  className="h-8 pl-8 pr-3 w-44 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-rd-accent"
                />
              </div>
              <button
                onClick={onAddPeerClick}
                className="h-8 px-2.5 rounded-md bg-rd-light-panel dark:bg-rd-dark-panel hover:bg-slate-200/70 dark:hover:bg-rd-dark-hover border border-rd-light-border dark:border-rd-dark-border text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Peer
              </button>
            </div>
          </div>

          {/* Peer Cards Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            {filteredPeers.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center rounded-xl border border-dashed border-rd-light-border dark:border-rd-dark-border text-slate-500 dark:text-slate-400 text-sm">
                <Monitor className="w-8 h-8 mb-2 opacity-40" />
                <p>No peers found in this view.</p>
                <button
                  onClick={onAddPeerClick}
                  className="mt-2 text-xs text-rd-accent hover:underline"
                >
                  Add a remote device
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pb-4">
                {filteredPeers.map((peer) => (
                  <div
                    key={peer.id}
                    onDoubleClick={() => onConnect(peer, 'desktop')}
                    className="group relative rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel hover:border-rd-accent/60 transition-all p-3.5 flex flex-col justify-between cursor-pointer"
                  >
                    {/* Preview thumbnail bar */}
                    <div className="h-24 rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 dark:from-[#1b1c22] dark:to-[#2b2d36] border border-rd-light-border/60 dark:border-rd-dark-border/60 mb-3 p-2.5 flex flex-col justify-between overflow-hidden relative">
                      <div className="flex items-center justify-between">
                        <PlatformBadge platform={peer.platform} />
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                            peer.online
                              ? 'bg-rd-ready/15 text-rd-ready'
                              : 'bg-slate-500/15 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              peer.online ? 'bg-rd-ready' : 'bg-slate-400'
                            }`}
                          />
                          {peer.online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                          {peer.username}@{peer.hostname}
                        </span>
                      </div>
                      {/* Hover quick connect overlay */}
                      <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onConnect(peer, 'desktop');
                          }}
                          className="px-2.5 py-1.5 rounded-md bg-rd-accent hover:bg-blue-600 text-white text-xs font-medium flex items-center gap-1"
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          Connect
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onConnect(peer, 'file-transfer');
                          }}
                          title="File Transfer"
                          className="p-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white"
                        >
                          <FolderSync className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onConnect(peer, 'terminal');
                          }}
                          title="Terminal"
                          className="p-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white"
                        >
                          <Terminal className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {peer.alias || peer.hostname}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatRustDeskId(peer.id)}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(peer.id);
                          }}
                          title={
                            peer.favorite
                              ? 'Remove from favorites'
                              : 'Add to favorites'
                          }
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-rd-dark-hover text-slate-400"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              peer.favorite
                                ? 'fill-amber-400 text-amber-400'
                                : ''
                            }`}
                          />
                        </button>
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setPeerMenuId(
                                peerMenuId === peer.id ? null : peer.id
                              );
                            }}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-rd-dark-hover text-slate-400"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                          {peerMenuId === peer.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 bottom-7 w-40 rounded-lg border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel shadow-xl py-1 z-30 text-xs"
                            >
                              <button
                                onClick={() => {
                                  onConnect(peer, 'file-transfer');
                                  setPeerMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-rd-dark-hover flex items-center gap-2 text-slate-700 dark:text-slate-200"
                              >
                                <FolderSync className="w-3.5 h-3.5" /> File
                                Transfer
                              </button>
                              <button
                                onClick={() => {
                                  onConnect(peer, 'terminal');
                                  setPeerMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-rd-dark-hover flex items-center gap-2 text-slate-700 dark:text-slate-200"
                              >
                                <Terminal className="w-3.5 h-3.5" /> Terminal
                              </button>
                              <button
                                onClick={() => {
                                  onConnect(peer, 'tcp-tunneling');
                                  setPeerMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-rd-dark-hover flex items-center gap-2 text-slate-700 dark:text-slate-200"
                              >
                                <Network className="w-3.5 h-3.5" /> TCP Tunnel
                              </button>
                              <div className="my-1 border-t border-rd-light-border dark:border-rd-dark-border" />
                              <button
                                onClick={() => {
                                  onDeletePeer(peer.id);
                                  setPeerMenuId(null);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-red-500/10 text-red-500 flex items-center gap-2"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Remove
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-rd-light-border/60 dark:border-rd-dark-border/60 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{osLabel(peer.platform)}</span>
                      <span>{peer.lastConnected || 'Never'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Online Status Bar — Matches OnlineStatusWidget */}
        <footer className="h-10 shrink-0 px-4 border-t border-rd-light-border dark:border-rd-dark-border bg-rd-light-panel/50 dark:bg-rd-dark-panel/40 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusColor}`} />
            <span className="truncate">{statusLabel}</span>
            {options.stopService && (
              <button
                onClick={onToggleService}
                className="underline text-rd-accent hover:text-blue-400 shrink-0"
              >
                Start service
              </button>
            )}
            {!options.stopService &&
              hostState.svcStatus === 'ready' &&
              !isCustomServer && (
                <button
                  onClick={() => onOpenSettings('network')}
                  className="text-slate-500 dark:text-slate-400 hover:text-rd-accent underline hidden sm:inline truncate"
                >
                  For faster connection, please set up your own server
                </button>
              )}
            {isCustomServer && !options.stopService && (
              <span className="text-slate-400 font-mono text-[11px] hidden sm:inline">
                ({options.customRendezvousServer})
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 shrink-0 ml-2">
            Web Simulation Mode
          </div>
        </footer>
      </section>
    </div>
  );
};
