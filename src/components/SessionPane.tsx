import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Disc,
  FileText,
  Folder,
  FolderSync,
  Lock,
  MessageSquare,
  Monitor,
  Network,
  Plus,
  Send,
  Shield,
  Sliders,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Terminal as TerminalIcon,
  Download,
  Video,
  Info,
} from 'lucide-react';
import type {
  PortForwardRule,
  RustDeskOptions,
  SessionMode,
  SessionTab,
} from '../types';
import {
  formatRustDeskId,
  generateRustDesk2Toml,
  osLabel,
} from '../utils';
import { PlatformBadge } from './Icons';

interface SessionPaneProps {
  session: SessionTab;
  options: RustDeskOptions;
  hostId: string;
  onUpdateSession: (tabId: string, patch: Partial<SessionTab>) => void;
  onDisconnect: (tabId: string) => void;
}

interface MockFile {
  name: string;
  isDir: boolean;
  size: string;
  modified: string;
}

const LOCAL_FILES: MockFile[] = [
  { name: 'Documents', isDir: true, size: '—', modified: '2026-12-18' },
  { name: 'Downloads', isDir: true, size: '—', modified: '2027-01-01' },
  { name: 'RustDesk2.toml', isDir: false, size: '1.2 KB', modified: '2027-01-02' },
  { name: 'deploy-notes.md', isDir: false, size: '4.8 KB', modified: '2026-12-29' },
  { name: 'screenshot.png', isDir: false, size: '312 KB', modified: '2026-12-21' },
];

const REMOTE_FILES: MockFile[] = [
  { name: 'Desktop', isDir: true, size: '—', modified: '2026-12-30' },
  { name: 'Projects', isDir: true, size: '—', modified: '2027-01-01' },
  { name: 'config.toml', isDir: false, size: '842 B', modified: '2027-01-02' },
  { name: 'rustdesk-service.log', isDir: false, size: '64 KB', modified: '2027-01-02' },
  { name: 'backup-2027.tar.gz', isDir: false, size: '18.4 MB', modified: '2027-01-01' },
];

export const SessionPane: React.FC<SessionPaneProps> = ({
  session,
  options,
  hostId,
  onUpdateSession,
  onDisconnect,
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<
    { from: 'me' | 'peer'; text: string; time: string }[]
  >([
    {
      from: 'peer',
      text: `Session established (${session.loginMethod === 'request-approval' ? 'approved by peer' : 'authenticated'}).`,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);

  // File transfer state
  const [localFiles, setLocalFiles] = useState<MockFile[]>(LOCAL_FILES);
  const [remoteFiles, setRemoteFiles] = useState<MockFile[]>(REMOTE_FILES);
  const [selectedLocal, setSelectedLocal] = useState<string | null>(null);
  const [selectedRemote, setSelectedRemote] = useState<string | null>(null);
  const [transfers, setTransfers] = useState<
    { id: string; name: string; direction: 'up' | 'down'; progress: number }[]
  >([]);

  // Terminal state
  const [termLines, setTermLines] = useState<string[]>([
    `RustDesk Terminal (beta) — Connected to ${session.peer.alias || session.peer.hostname} (${formatRustDeskId(session.peer.id)})`,
    `Note: Simulated shell environment for browser preview.`,
    `Type "help" for available commands.`,
    '',
  ]);
  const [termInput, setTermInput] = useState('');
  const termEndRef = useRef<HTMLDivElement>(null);

  // TCP Tunnel form state
  const [localPortInput, setLocalPortInput] = useState('13389');
  const [remoteHostInput, setRemoteHostInput] = useState('127.0.0.1');
  const [remotePortInput, setRemotePortInput] = useState('3389');

  // Cursor simulation inside desktop viewport
  const [cursorPos, setCursorPos] = useState({ x: 52, y: 48 });

  // Elapsed timer
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - session.connectedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [session.connectedAt]);

  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [termLines]);

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setChatMessages((prev) => [...prev, { from: 'me', text, time: now }]);
    setChatInput('');
  };

  const startTransfer = (name: string, direction: 'up' | 'down') => {
    const id = `${Date.now()}-${name}`;
    setTransfers((prev) => [{ id, name, direction, progress: 15 }, ...prev]);
    const interval = setInterval(() => {
      setTransfers((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const next = Math.min(100, t.progress + 28);
          if (next === 100) {
            clearInterval(interval);
            if (direction === 'up') {
              setRemoteFiles((rf) =>
                rf.some((f) => f.name === name)
                  ? rf
                  : [
                      ...rf,
                      {
                        name,
                        isDir: false,
                        size: '4.8 KB',
                        modified: 'Just now',
                      },
                    ]
              );
            } else {
              setLocalFiles((lf) =>
                lf.some((f) => f.name === name)
                  ? lf
                  : [
                      ...lf,
                      {
                        name,
                        isDir: false,
                        size: '842 B',
                        modified: 'Just now',
                      },
                    ]
              );
            }
          }
          return { ...t, progress: next };
        })
      );
    }, 260);
  };

  const handleTerminalCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = termInput.trim();
    const prompt = `${session.peer.username}@${session.peer.hostname}:~$ ${cmd}`;
    let output: string[] = [];

    switch (cmd.toLowerCase()) {
      case '':
        break;
      case 'help':
        output = [
          'Available commands: help, whoami, hostname, uname -a, ls, cat RustDesk2.toml, status, clear, exit',
        ];
        break;
      case 'whoami':
        output = [session.peer.username];
        break;
      case 'hostname':
        output = [session.peer.hostname];
        break;
      case 'uname -a':
        output = [
          session.peer.platform === 'windows'
            ? `Windows_NT ${session.peer.hostname} 10.0.22631 x86_64`
            : session.peer.platform === 'macos'
              ? `Darwin ${session.peer.hostname} 24.1.0 arm64`
              : `Linux ${session.peer.hostname} 6.8.0-49-generic x86_64 GNU/Linux`,
        ];
        break;
      case 'ls':
        output = remoteFiles.map((f) => (f.isDir ? `${f.name}/` : f.name));
        break;
      case 'cat rustdesk2.toml':
        output = generateRustDesk2Toml(options, hostId).trimEnd().split('\n');
        break;
      case 'status':
        output = [
          `Peer ID: ${formatRustDeskId(session.peer.id)}`,
          `Mode: ${session.mode}`,
          `allow-hide-cm: ${options.allowHideCm ? 'Y' : 'N'}`,
          `hide-tray: ${options.hideTray ? 'Y' : 'N'}`,
          `approve-mode: ${options.approveMode}`,
          `verification-method: ${options.verificationMethod}`,
        ];
        break;
      case 'clear':
        setTermLines([]);
        setTermInput('');
        return;
      case 'exit':
        onDisconnect(session.tabId);
        return;
      default:
        output = [`sh: ${cmd}: command not found (try "help")`];
    }

    setTermLines((prev) => [...prev, prompt, ...output, '']);
    setTermInput('');
  };

  const handleAddTunnel = (e: React.FormEvent) => {
    e.preventDefault();
    const lPort = parseInt(localPortInput, 10);
    const rPort = parseInt(remotePortInput, 10);
    if (!lPort || !rPort || !remoteHostInput.trim()) return;
    const rule: PortForwardRule = {
      id: `${Date.now()}`,
      localPort: lPort,
      remoteHost: remoteHostInput.trim(),
      remotePort: rPort,
      active: true,
      bytesTransferred: '0 B',
    };
    onUpdateSession(session.tabId, { tunnels: [...session.tunnels, rule] });
  };

  const modes: { id: SessionMode; label: string; Icon: React.ElementType }[] = [
    { id: 'desktop', label: 'Desktop', Icon: Monitor },
    { id: 'file-transfer', label: 'Files', Icon: FolderSync },
    { id: 'terminal', label: 'Terminal', Icon: TerminalIcon },
    { id: 'tcp-tunneling', label: 'Tunnel', Icon: Network },
    { id: 'view-camera', label: 'Camera', Icon: Video },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 bg-rd-light-bg dark:bg-rd-dark-bg">
      {/* Session Toolbar — Mirrors RustDesk RemoteToolbar */}
      <div className="shrink-0 h-12 px-3 border-b border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlatformBadge platform={session.peer.platform} />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
              {session.peer.alias || session.peer.hostname}
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-rd-ready">
                <Shield className="w-3 h-3" /> E2E
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {formatRustDeskId(session.peer.id)} · {formatElapsed(elapsed)}
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 bg-rd-light-panel dark:bg-rd-dark-bg p-0.5 rounded-lg border border-rd-light-border/70 dark:border-rd-dark-border/70">
          {modes.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => onUpdateSession(session.tabId, { mode: id })}
              className={`px-2 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                session.mode === id
                  ? 'bg-rd-accent text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={session.quality}
            onChange={(e) =>
              onUpdateSession(session.tabId, {
                quality: e.target.value as SessionTab['quality'],
              })
            }
            title="Image quality"
            className="h-7 px-2 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="best">Best quality</option>
            <option value="balanced">Balanced</option>
            <option value="low">Optimize speed</option>
          </select>

          <button
            onClick={() =>
              onUpdateSession(session.tabId, { muted: !session.muted })
            }
            title={session.muted ? 'Unmute audio' : 'Mute audio'}
            className="p-1.5 rounded-md border border-rd-light-border dark:border-rd-dark-border hover:bg-slate-100 dark:hover:bg-rd-dark-hover text-slate-600 dark:text-slate-300"
          >
            {session.muted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            onClick={() =>
              onUpdateSession(session.tabId, { recording: !session.recording })
            }
            title={session.recording ? 'Stop recording' : 'Record session'}
            className={`p-1.5 rounded-md border border-rd-light-border dark:border-rd-dark-border hover:bg-slate-100 dark:hover:bg-rd-dark-hover ${
              session.recording
                ? 'text-red-500 border-red-500/40 bg-red-500/10'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Disc
              className={`w-3.5 h-3.5 ${session.recording ? 'animate-pulse' : ''}`}
            />
          </button>

          <button
            onClick={() => setChatOpen((v) => !v)}
            title="Chat"
            className={`p-1.5 rounded-md border border-rd-light-border dark:border-rd-dark-border hover:bg-slate-100 dark:hover:bg-rd-dark-hover ${
              chatOpen
                ? 'text-rd-accent border-rd-accent/50 bg-rd-accent/10'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onDisconnect(session.tabId)}
            className="h-7 px-2.5 rounded-md bg-rd-error hover:bg-red-600 text-white text-xs font-medium transition-colors"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Simulation Notice Bar */}
      <div className="shrink-0 px-3 py-1 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0" />
          Browser preview simulates the remote{' '}
          {osLabel(session.peer.platform)} session. Native VP8/H.265 streaming
          requires the compiled RustDesk client &amp; relay server.
        </span>
        {session.recording && (
          <span className="font-mono text-red-500 font-semibold shrink-0">
            ● REC
          </span>
        )}
      </div>

      {/* Body + Optional Chat Drawer */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
          {/* DESKTOP / CAMERA VIEW */}
          {(session.mode === 'desktop' || session.mode === 'view-camera') && (
            <div
              className="flex-1 bg-[#0f131a] relative overflow-hidden flex items-center justify-center p-4 select-none"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setCursorPos({
                  x: ((e.clientX - rect.left) / rect.width) * 100,
                  y: ((e.clientY - rect.top) / rect.height) * 100,
                });
              }}
            >
              {/* Simulated remote OS desktop frame */}
              <div className="w-full h-full max-w-5xl max-h-[680px] rounded-lg border border-white/10 shadow-2xl overflow-hidden flex flex-col bg-gradient-to-br from-[#1b2b48] via-[#132035] to-[#0e1624] relative">
                {session.mode === 'view-camera' ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-300 gap-2">
                    <Video className="w-12 h-12 opacity-40" />
                    <div className="text-sm font-medium">
                      Remote Camera Feed — {session.peer.hostname}
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      1280×720 · 30 fps (Simulated)
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Simulated desktop wallpaper + app window */}
                    <div className="flex-1 p-6 relative">
                      {/* Desktop icons */}
                      <div className="space-y-4 w-20 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300">
                            <Folder className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] text-white/80">
                            Projects
                          </span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                            <FileText className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] text-white/80">
                            RustDesk2
                          </span>
                        </div>
                      </div>

                      {/* Simulated active window on remote host */}
                      <div className="absolute left-28 top-8 right-8 bottom-10 max-w-2xl rounded-lg bg-[#1d222c]/95 border border-white/15 shadow-2xl overflow-hidden hidden sm:flex flex-col">
                        <div className="h-8 px-3 bg-white/5 border-b border-white/10 flex items-center justify-between text-xs text-slate-300">
                          <span className="font-mono">
                            {session.peer.username}@{session.peer.hostname} —
                            RustDesk Host Status
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                          </div>
                        </div>
                        <div className="p-4 font-mono text-xs text-slate-300 space-y-2 overflow-y-auto">
                          <div className="text-rd-ready">
                            ● RustDesk service active (Display{' '}
                            {session.displayIndex + 1})
                          </div>
                          <div className="text-slate-400">
                            Remote ID: {formatRustDeskId(session.peer.id)}
                          </div>
                          <div className="text-slate-400">
                            OS: {osLabel(session.peer.platform)} (
                            {session.peer.hostname})
                          </div>
                          <div className="text-slate-400">
                            Codec: {options.enableHardwareCodec ? 'H.265 HW' : 'VP8 SW'} · Quality: {session.quality}
                          </div>
                          <div className="pt-2 border-t border-white/10 text-slate-400">
                            pointer: ({Math.round(cursorPos.x)}%,{' '}
                            {Math.round(cursorPos.y)}%)
                          </div>
                          {options.showQualityMonitor && (
                            <div className="mt-2 p-2 rounded bg-black/30 text-[11px] text-emerald-300 space-y-0.5">
                              <div>FPS: 60 | Bitrate: 2.4 Mbps | RTT: 24 ms</div>
                              <div>Frame drops: 0% | Direct / Relay: Direct</div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Simulated remote cursor indicator */}
                      {options.showRemoteCursor && (
                        <div
                          className="pointer-events-none absolute w-3 h-3 rounded-full border-2 border-rd-accent bg-white/80 shadow -translate-x-1/2 -translate-y-1/2"
                          style={{
                            left: `${cursorPos.x}%`,
                            top: `${cursorPos.y}%`,
                          }}
                        />
                      )}
                    </div>

                    {/* Simulated OS taskbar */}
                    <div className="h-9 px-4 bg-black/55 backdrop-blur border-t border-white/10 flex items-center justify-between text-[11px] text-white/80">
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-sky-300">
                          {osLabel(session.peer.platform)}
                        </span>
                        <span className="text-white/40">|</span>
                        <button
                          onClick={() =>
                            onUpdateSession(session.tabId, {
                              displayIndex:
                                session.displayIndex === 0 ? 1 : 0,
                            })
                          }
                          className="hover:text-white inline-flex items-center gap-1"
                        >
                          <Sliders className="w-3 h-3" /> Display{' '}
                          {session.displayIndex + 1}
                        </button>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[10px]">
                        <span className="inline-flex items-center gap-1 text-rd-ready">
                          <Lock className="w-3 h-3" /> Encrypted
                        </span>
                        <span>
                          {new Date().toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* FILE TRANSFER VIEW */}
          {session.mode === 'file-transfer' && (
            <div className="flex-1 flex flex-col min-h-0 p-4 gap-4 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-[280px]">
                {/* Local pane */}
                <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel flex flex-col overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-rd-light-border dark:border-rd-dark-border flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-white">
                      Local Computer (~/Desktop)
                    </span>
                    <button
                      disabled={!selectedLocal}
                      onClick={() =>
                        selectedLocal && startTransfer(selectedLocal, 'up')
                      }
                      className="px-2.5 py-1 rounded bg-rd-accent hover:bg-blue-600 disabled:opacity-40 text-white text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" /> Send{' '}
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto divide-y divide-rd-light-border/60 dark:divide-rd-dark-border/60">
                    {localFiles.map((f) => (
                      <button
                        key={f.name}
                        onClick={() => setSelectedLocal(f.isDir ? null : f.name)}
                        className={`w-full px-3.5 py-2 flex items-center justify-between text-xs text-left hover:bg-slate-50 dark:hover:bg-rd-dark-hover ${
                          selectedLocal === f.name
                            ? 'bg-rd-accent/10 text-rd-accent'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          {f.isDir ? (
                            <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{f.name}</span>
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0 ml-2">
                          {f.size}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Remote pane */}
                <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel flex flex-col overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-rd-light-border dark:border-rd-dark-border flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-white">
                      Remote ({session.peer.hostname})
                    </span>
                    <button
                      disabled={!selectedRemote}
                      onClick={() =>
                        selectedRemote && startTransfer(selectedRemote, 'down')
                      }
                      className="px-2.5 py-1 rounded bg-rd-accent hover:bg-blue-600 disabled:opacity-40 text-white text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3 h-3" /> Receive{' '}
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto divide-y divide-rd-light-border/60 dark:divide-rd-dark-border/60">
                    {remoteFiles.map((f) => (
                      <button
                        key={f.name}
                        onClick={() => setSelectedRemote(f.isDir ? null : f.name)}
                        className={`w-full px-3.5 py-2 flex items-center justify-between text-xs text-left hover:bg-slate-50 dark:hover:bg-rd-dark-hover ${
                          selectedRemote === f.name
                            ? 'bg-rd-accent/10 text-rd-accent'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          {f.isDir ? (
                            <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{f.name}</span>
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0 ml-2">
                          {f.size}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Transfer queue */}
              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Transfer Queue ({transfers.length})
                </div>
                {transfers.length === 0 ? (
                  <div className="text-xs text-slate-400">
                    Select a file in either pane and click Send or Receive.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-28 overflow-y-auto">
                    {transfers.map((t) => (
                      <div key={t.id} className="text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-slate-700 dark:text-slate-200">
                            {t.direction === 'up' ? '↑ Upload' : '↓ Download'}:{' '}
                            {t.name}
                          </span>
                          <span className="font-mono text-rd-ready">
                            {t.progress}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-rd-dark-bg overflow-hidden">
                          <div
                            className="h-full bg-rd-ready transition-all"
                            style={{ width: `${t.progress}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TERMINAL VIEW */}
          {session.mode === 'terminal' && (
            <div className="flex-1 flex flex-col bg-[#0d1117] text-slate-100 font-mono text-xs p-4 overflow-hidden">
              <div className="flex-1 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                {termLines.map((line, i) => (
                  <div key={i} className="min-h-[1.25rem]">
                    {line}
                  </div>
                ))}
                <div ref={termEndRef} />
              </div>
              <form
                onSubmit={handleTerminalCommand}
                className="mt-2 pt-2 border-t border-white/10 flex items-center gap-2"
              >
                <span className="text-emerald-400 shrink-0">
                  {session.peer.username}@{session.peer.hostname}:~$
                </span>
                <input
                  type="text"
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  className="flex-1 bg-transparent text-white focus:outline-none"
                  placeholder="Type help..."
                  autoFocus
                />
              </form>
            </div>
          )}

          {/* TCP TUNNELING VIEW */}
          {session.mode === 'tcp-tunneling' && (
            <div className="flex-1 p-5 overflow-y-auto max-w-3xl space-y-4">
              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Add Port Forwarding Rule
                </h3>
                <form
                  onSubmit={handleAddTunnel}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
                >
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Local Port
                    </label>
                    <input
                      type="number"
                      value={localPortInput}
                      onChange={(e) => setLocalPortInput(e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Remote Host
                    </label>
                    <input
                      type="text"
                      value={remoteHostInput}
                      onChange={(e) => setRemoteHostInput(e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Remote Port
                    </label>
                    <input
                      type="number"
                      value={remotePortInput}
                      onChange={(e) => setRemotePortInput(e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-bg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-md bg-rd-button hover:bg-rd-accent text-white text-xs font-medium inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Rule
                  </button>
                </form>
              </div>

              <div className="rounded-xl border border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel overflow-hidden">
                <div className="px-4 py-2.5 border-b border-rd-light-border dark:border-rd-dark-border text-xs font-semibold text-slate-800 dark:text-white">
                  Active TCP Tunnels ({session.tunnels.length})
                </div>
                {session.tunnels.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No port forwards configured for this session.
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-rd-dark-bg text-slate-500">
                      <tr>
                        <th className="text-left px-4 py-2 font-medium">
                          Local
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Remote Target
                        </th>
                        <th className="text-left px-4 py-2 font-medium">
                          Status
                        </th>
                        <th className="text-right px-4 py-2 font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rd-light-border/60 dark:divide-rd-dark-border/60">
                      {session.tunnels.map((rule) => (
                        <tr key={rule.id}>
                          <td className="px-4 py-2.5 font-mono text-slate-900 dark:text-white">
                            127.0.0.1:{rule.localPort}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                            {rule.remoteHost}:{rule.remotePort}
                          </td>
                          <td className="px-4 py-2.5">
                            <button
                              onClick={() =>
                                onUpdateSession(session.tabId, {
                                  tunnels: session.tunnels.map((r) =>
                                    r.id === rule.id
                                      ? { ...r, active: !r.active }
                                      : r
                                  ),
                                })
                              }
                              className={`text-[11px] font-medium ${
                                rule.active
                                  ? 'text-rd-ready'
                                  : 'text-slate-400'
                              }`}
                            >
                              {rule.active ? '● Listening' : '○ Paused'}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              onClick={() =>
                                onUpdateSession(session.tabId, {
                                  tunnels: session.tunnels.filter(
                                    (r) => r.id !== rule.id
                                  ),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Optional Chat Side Drawer */}
        {chatOpen && (
          <aside className="w-64 shrink-0 border-l border-rd-light-border dark:border-rd-dark-border bg-white dark:bg-rd-dark-panel flex flex-col">
            <div className="h-10 px-3 border-b border-rd-light-border dark:border-rd-dark-border flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-white">
              <span>Chat</span>
              <button
                onClick={() => setChatOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {chatMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    m.from === 'me' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`rounded-lg px-2.5 py-1.5 text-xs max-w-[90%] ${
                      m.from === 'me'
                        ? 'bg-rd-accent text-white'
                        : 'bg-slate-100 dark:bg-rd-dark-bg text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5">
                    {m.time}
                  </span>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="p-2 border-t border-rd-light-border dark:border-rd-dark-border flex items-center gap-1.5"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 h-8 px-2.5 rounded-md bg-slate-50 dark:bg-rd-dark-bg border border-rd-light-border dark:border-rd-dark-border text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rd-accent"
              />
              <button
                type="submit"
                className="h-8 w-8 rounded-md bg-rd-accent hover:bg-blue-600 text-white flex items-center justify-center shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
};
