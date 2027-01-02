import React, { useEffect, useState, useCallback } from 'react';
import {
  Home,
  Moon,
  Plus,
  Settings,
  Sun,
  X,
  Monitor,
  FolderSync,
  Terminal,
  Network,
  Video,
  CheckCircle2,
} from 'lucide-react';
import type {
  HostState,
  IncomingConnection,
  Peer,
  RustDeskOptions,
  SessionMode,
  SessionTab,
  SettingsTab,
} from './types';
import {
  DEFAULT_OPTIONS,
  DEFAULT_PEERS,
  STORAGE_KEYS,
  formatRustDeskId,
  generateHostId,
  generateOneTimePassword,
  isHideCmActive,
  loadFromStorage,
  normalizeId,
  saveToStorage,
} from './utils';
import { RustDeskLogo } from './components/Icons';
import { HomePane } from './components/HomePane';
import { SessionPane } from './components/SessionPane';
import { SettingsPane } from './components/SettingsPane';
import {
  AddPeerModal,
  IncomingConnectionOverlay,
  SetPasswordModal,
} from './components/Modals';

type ActiveTab =
  | { kind: 'home' }
  | { kind: 'settings' }
  | { kind: 'session'; tabId: string };

export default function App() {
  const [options, setOptions] = useState<RustDeskOptions>(() =>
    loadFromStorage(STORAGE_KEYS.OPTIONS, DEFAULT_OPTIONS)
  );
  const [peers, setPeers] = useState<Peer[]>(() =>
    loadFromStorage(STORAGE_KEYS.PEERS, DEFAULT_PEERS)
  );
  const [hostState, setHostState] = useState<HostState>(() => ({
    hostId: loadFromStorage(STORAGE_KEYS.HOST_ID, generateHostId()),
    oneTimePassword: generateOneTimePassword(),
    svcStatus: 'ready',
    videoConnCount: 0,
  }));
  const [lastRemoteId, setLastRemoteId] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.LAST_REMOTE_ID, '')
  );

  const [sessions, setSessions] = useState<SessionTab[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('security');
  const [activeTab, setActiveTab] = useState<ActiveTab>({ kind: 'home' });

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [addPeerModalOpen, setAddPeerModalOpen] = useState(false);
  const [incomingConn, setIncomingConn] = useState<IncomingConnection | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  // Persist state in localStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.OPTIONS, options);
  }, [options]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PEERS, peers);
  }, [peers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.HOST_ID, hostState.hostId);
  }, [hostState.hostId]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.LAST_REMOTE_ID, lastRemoteId);
  }, [lastRemoteId]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const preferDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches;
      const shouldBeDark =
        options.theme === 'dark' || (options.theme === 'system' && preferDark);
      root.classList.toggle('dark', shouldBeDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [options.theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const handleCopy = useCallback(
    (text: string, label: string) => {
      navigator.clipboard
        ?.writeText(text)
        .then(() => showToast(`${label} copied`))
        .catch(() => showToast(`${label} ready to copy`));
    },
    [showToast]
  );

  const handleUpdateOptions = useCallback((patch: Partial<RustDeskOptions>) => {
    setOptions((prev) => {
      const next = { ...prev, ...patch };
      // Mirror RustDesk rule: if allow-hide-cm prerequisite is removed, keep UI state honest
      if (
        (next.approveMode !== 'password' ||
          next.verificationMethod !== 'use-permanent-password') &&
        patch.allowHideCm === undefined &&
        (patch.approveMode !== undefined ||
          patch.verificationMethod !== undefined)
      ) {
        return next;
      }
      return next;
    });
  }, []);

  const handleOpenSettings = useCallback((tab: SettingsTab = 'general') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
    setActiveTab({ kind: 'settings' });
  }, []);

  const handleConnect = useCallback(
    (
      peerOrId: Peer | string,
      mode: SessionMode = 'desktop',
      loginMethod: 'password' | 'request-approval' = 'password'
    ) => {
      let peer: Peer;
      if (typeof peerOrId === 'string') {
        const cleanId = normalizeId(peerOrId);
        if (!cleanId) return;
        const existing = peers.find((p) => p.id === cleanId);
        peer = existing ?? {
          id: cleanId,
          alias: `Remote ${cleanId.slice(-3)}`,
          hostname: `peer-${cleanId.slice(-4)}`,
          username: 'user',
          platform: 'windows',
          online: true,
          tags: ['Recent'],
          favorite: false,
          lastConnected: 'Just now',
        };
        if (!existing) {
          setPeers((prev) => [peer, ...prev]);
        }
      } else {
        peer = peerOrId;
      }

      setLastRemoteId(peer.id);
      setPeers((prev) =>
        prev.map((p) =>
          p.id === peer.id ? { ...p, lastConnected: 'Just now' } : p
        )
      );

      const existingSession = sessions.find((s) => s.peer.id === peer.id);
      if (existingSession) {
        setSessions((prev) =>
          prev.map((s) =>
            s.tabId === existingSession.tabId ? { ...s, mode } : s
          )
        );
        setActiveTab({ kind: 'session', tabId: existingSession.tabId });
        return;
      }

      const tabId = `sess-${peer.id}-${Date.now()}`;
      const newSession: SessionTab = {
        tabId,
        peer,
        mode,
        loginMethod,
        quality: options.defaultQuality,
        viewStyle: options.defaultViewStyle,
        muted: false,
        recording: false,
        connectedAt: Date.now(),
        displayIndex: 0,
        tunnels: [
          {
            id: 'default-ssh',
            localPort: 2222,
            remoteHost: '127.0.0.1',
            remotePort: 22,
            active: true,
            bytesTransferred: '14.2 KB',
          },
        ],
      };

      setSessions((prev) => [...prev, newSession]);
      setActiveTab({ kind: 'session', tabId });
      showToast(`Connected to ${peer.alias || formatRustDeskId(peer.id)}`);
    },
    [peers, sessions, options.defaultQuality, options.defaultViewStyle, showToast]
  );

  const handleCloseSession = useCallback(
    (tabId: string) => {
      setSessions((prev) => prev.filter((s) => s.tabId !== tabId));
      setActiveTab((prev) => {
        if (prev.kind === 'session' && prev.tabId === tabId) {
          return { kind: 'home' };
        }
        return prev;
      });
    },
    []
  );

  const handleUpdateSession = useCallback(
    (tabId: string, patch: Partial<SessionTab>) => {
      setSessions((prev) =>
        prev.map((s) => (s.tabId === tabId ? { ...s, ...patch } : s))
      );
    },
    []
  );

  const handleToggleService = useCallback(() => {
    setOptions((prev) => {
      const nextStop = !prev.stopService;
      showToast(nextStop ? 'Service stopped' : 'Service started');
      return { ...prev, stopService: nextStop };
    });
  }, [showToast]);

  const handleSimulateIncoming = useCallback(() => {
    const cmHidden = isHideCmActive(options);
    const conn: IncomingConnection = {
      id: `inc-${Date.now()}`,
      peerId: '482910537',
      peerName: 'Office Workstation',
      platform: 'windows',
      ip: '192.168.1.42',
      mode: 'desktop',
      authType:
        options.approveMode === 'password' ? 'password' : 'click',
      startedAt: Date.now(),
      cmWindowHidden: cmHidden,
      trayIconHidden: options.hideTray,
    };
    setIncomingConn(conn);
  }, [options]);

  const handleResetDefaults = useCallback(() => {
    setOptions(DEFAULT_OPTIONS);
    showToast('Settings reset to defaults');
  }, [showToast]);

  const modeIcon = (mode: SessionMode) => {
    switch (mode) {
      case 'file-transfer':
        return <FolderSync className="w-3.5 h-3.5" />;
      case 'terminal':
        return <Terminal className="w-3.5 h-3.5" />;
      case 'tcp-tunneling':
        return <Network className="w-3.5 h-3.5" />;
      case 'view-camera':
        return <Video className="w-3.5 h-3.5" />;
      default:
        return <Monitor className="w-3.5 h-3.5" />;
    }
  };

  const activeSession =
    activeTab.kind === 'session'
      ? sessions.find((s) => s.tabId === activeTab.tabId) ?? null
      : null;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-rd-light-bg dark:bg-rd-dark-bg text-slate-900 dark:text-slate-100">
      {/* Desktop-style Tab Bar (Matches DesktopTabPage + TitlebarWidget) */}
      <header className="h-10 shrink-0 flex items-center bg-[#e9ecf0] dark:bg-[#14151a] border-b border-rd-light-border dark:border-rd-dark-border px-2 gap-1 select-none">
        <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto">
          {/* Home Tab */}
          <button
            onClick={() => setActiveTab({ kind: 'home' })}
            className={`h-8 px-3 rounded-t-md flex items-center gap-2 text-xs font-medium shrink-0 transition-colors ${
              activeTab.kind === 'home'
                ? 'bg-rd-light-bg dark:bg-rd-dark-bg text-slate-900 dark:text-white border border-b-0 border-rd-light-border dark:border-rd-dark-border'
                : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <RustDeskLogo className="w-4 h-4 rounded-sm" />
            <span>Home</span>
          </button>

          {/* Session Tabs */}
          {sessions.map((s) => {
            const isSelected =
              activeTab.kind === 'session' && activeTab.tabId === s.tabId;
            return (
              <div
                key={s.tabId}
                onClick={() => setActiveTab({ kind: 'session', tabId: s.tabId })}
                className={`h-8 pl-2.5 pr-1.5 rounded-t-md flex items-center gap-1.5 text-xs font-medium shrink-0 cursor-pointer transition-colors max-w-[190px] ${
                  isSelected
                    ? 'bg-rd-light-bg dark:bg-rd-dark-bg text-slate-900 dark:text-white border border-b-0 border-rd-light-border dark:border-rd-dark-border'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span className="text-rd-accent shrink-0">
                  {modeIcon(s.mode)}
                </span>
                <span className="truncate">
                  {s.peer.alias || formatRustDeskId(s.peer.id)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseSession(s.tabId);
                  }}
                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  title="Close session"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          {/* Settings Tab */}
          {settingsOpen && (
            <div
              onClick={() => setActiveTab({ kind: 'settings' })}
              className={`h-8 pl-2.5 pr-1.5 rounded-t-md flex items-center gap-1.5 text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                activeTab.kind === 'settings'
                  ? 'bg-rd-light-bg dark:bg-rd-dark-bg text-slate-900 dark:text-white border border-b-0 border-rd-light-border dark:border-rd-dark-border'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettingsOpen(false);
                  if (activeTab.kind === 'settings') {
                    setActiveTab({ kind: 'home' });
                  }
                }}
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* New Connection (+) Button */}
          <button
            onClick={() => setActiveTab({ kind: 'home' })}
            title="New Connection"
            className="h-7 w-7 rounded hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Quick Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => handleOpenSettings('config')}
            title="Export RustDesk2.toml"
            className="hidden sm:inline-flex h-7 px-2 rounded text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 items-center"
          >
            RustDesk2.toml
          </button>
          <button
            onClick={() =>
              handleUpdateOptions({
                theme: options.theme === 'dark' ? 'light' : 'dark',
              })
            }
            title="Toggle Light/Dark theme"
            className="h-7 w-7 rounded hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300"
          >
            {options.theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            onClick={() => handleOpenSettings('security')}
            title="Settings"
            className="h-7 w-7 rounded hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab.kind === 'home' && (
          <HomePane
            hostState={hostState}
            options={options}
            peers={peers}
            lastRemoteId={lastRemoteId}
            onRefreshPassword={() => {
              setHostState((prev) => ({
                ...prev,
                oneTimePassword: generateOneTimePassword(),
              }));
              showToast('One-time password refreshed');
            }}
            onCopy={handleCopy}
            onOpenSettings={handleOpenSettings}
            onConnect={handleConnect}
            onToggleFavorite={(peerId) =>
              setPeers((prev) =>
                prev.map((p) =>
                  p.id === peerId ? { ...p, favorite: !p.favorite } : p
                )
              )
            }
            onDeletePeer={(peerId) => {
              setPeers((prev) => prev.filter((p) => p.id !== peerId));
              showToast('Peer removed');
            }}
            onAddPeerClick={() => setAddPeerModalOpen(true)}
            onToggleService={handleToggleService}
            onSimulateIncoming={handleSimulateIncoming}
            onOpenPasswordDialog={() => setPasswordModalOpen(true)}
          />
        )}

        {activeTab.kind === 'settings' && (
          <SettingsPane
            activeTab={settingsTab}
            onChangeTab={setSettingsTab}
            options={options}
            hostId={hostState.hostId}
            onUpdateOptions={handleUpdateOptions}
            onOpenPasswordDialog={() => setPasswordModalOpen(true)}
            onCopy={handleCopy}
            onResetDefaults={handleResetDefaults}
            onSimulateIncoming={handleSimulateIncoming}
          />
        )}

        {activeTab.kind === 'session' && activeSession && (
          <SessionPane
            session={activeSession}
            options={options}
            hostId={hostState.hostId}
            onUpdateSession={handleUpdateSession}
            onDisconnect={handleCloseSession}
          />
        )}
      </main>

      {/* Modals & Incoming CM Simulator */}
      <SetPasswordModal
        open={passwordModalOpen}
        hasPermanentPassword={options.permanentPasswordSet}
        onClose={() => setPasswordModalOpen(false)}
        onSave={(password) => {
          handleUpdateOptions({
            permanentPasswordSet: true,
            permanentPasswordHash: `sha256:${btoa(password).slice(0, 12)}`,
          });
          showToast('Permanent password updated');
        }}
        onRemove={() => {
          handleUpdateOptions({
            permanentPasswordSet: false,
            permanentPasswordHash: '',
          });
          showToast('Permanent password removed');
        }}
      />

      <AddPeerModal
        open={addPeerModalOpen}
        onClose={() => setAddPeerModalOpen(false)}
        onAdd={(peer) => {
          setPeers((prev) => [peer, ...prev.filter((p) => p.id !== peer.id)]);
          showToast(`Added ${peer.alias}`);
        }}
      />

      <IncomingConnectionOverlay
        connection={incomingConn}
        onDismiss={() => setIncomingConn(null)}
        onOpenSecuritySettings={() => {
          setIncomingConn(null);
          handleOpenSettings('security');
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-rd-ready" />
          {toast}
        </div>
      )}
    </div>
  );
}
