import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Check, ExternalLink, RefreshCw, LogOut } from 'lucide-react';

interface TikTokProfile {
  openId: string;
  displayName: string;
  avatarUrl: string;
}

interface TikTokVideo {
  id: string;
  title: string;
  video_description: string;
  duration: number;
  cover_image_url: string;
  create_time: number;
  view_count: number;
  like_count: number;
  comment_count: number;
  share_count: number;
}

interface TikTokConnectPanelProps {
  onApplyMetrics: (metricsSummary: string, videoTitle?: string) => void;
}

function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

function formatCompactNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function TikTokConnectPanel({ onApplyMetrics }: TikTokConnectPanelProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [connected, setConnected] = useState(false);
  const [profile, setProfile] = useState<TikTokProfile | null>(null);
  const [redirectUri, setRedirectUri] = useState('');

  const [connecting, setConnecting] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [videos, setVideos] = useState<TikTokVideo[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [videosError, setVideosError] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', { credentials: 'include' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        connected: boolean;
        configured: boolean;
        profile?: TikTokProfile | null;
        redirectUri?: string;
      };
      setConnected(Boolean(data.connected));
      setConfigured(Boolean(data.configured));
      setProfile(data.profile ?? null);
      if (data.redirectUri) {
        setRedirectUri(data.redirectUri);
      } else {
        setRedirectUri(`${window.location.origin}/auth/callback`);
      }
    } catch {
      setRedirectUri(`${window.location.origin}/auth/callback`);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const fetchVideos = useCallback(async () => {
    setLoadingVideos(true);
    setVideosError(null);
    try {
      const res = await fetch('/api/tiktok/videos', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) {
        setVideosError(data?.error || 'Could not load recent videos.');
        return;
      }
      setVideos(Array.isArray(data.videos) ? data.videos : []);
    } catch {
      setVideosError('Network error loading TikTok videos.');
    } finally {
      setLoadingVideos(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (connected) {
      fetchVideos();
    } else {
      setVideos([]);
      setVideosError(null);
    }
  }, [connected, fetchVideos]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(null);
        fetchStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(typeof event.data?.error === 'string' ? event.data.error : 'Authentication failed.');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [fetchStatus]);

  const handleConnect = async () => {
    setError(null);
    setConnecting(true);
    try {
      const res = await fetch('/api/auth/url', { credentials: 'include' });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setConnecting(false);
        setShowSetup(true);
        setError(data.error || 'TikTok credentials are not yet configured in Settings > Secrets.');
        return;
      }

      const popup = window.open(data.url, 'tiktok_oauth_popup', 'width=600,height=720');
      if (!popup) {
        setConnecting(false);
        setError('Please allow popups for this site to sign in with TikTok.');
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        await fetchStatus();
      }, 500);
    } catch {
      setConnecting(false);
      setError('Could not reach the server to start TikTok sign-in.');
    }
  };

  const handleDisconnect = async () => {
    setError(null);
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        setConnected(false);
        setProfile(null);
        setVideos([]);
      }
    } catch {
      setError('Failed to disconnect TikTok account.');
    }
  };

  const handleCopyUri = async () => {
    const uri = redirectUri || `${window.location.origin}/auth/callback`;
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedUri(true);
      window.setTimeout(() => setCopiedUri(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleUseVideo = (video: TikTokVideo) => {
    const engRate =
      video.view_count > 0
        ? (((video.like_count + video.comment_count + video.share_count) / video.view_count) * 100).toFixed(1)
        : '0.0';
    const summary = `Views: ${formatCompactNumber(video.view_count)}, Likes: ${formatCompactNumber(video.like_count)}, Comments: ${video.comment_count}, Shares: ${video.share_count} (${engRate}% engagement)`;
    const desc = video.video_description || video.title || '';
    onApplyMetrics(summary, desc);
  };

  const displayUri = redirectUri || `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback`;

  return (
    <div className="border-t border-white/8 pt-8 mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#98A1B3]">TikTok Developer</p>
          <p className="mt-0.5 text-sm text-[#E2DDD4]">
            {statusLoading
              ? 'Checking connection…'
              : connected
                ? profile?.displayName
                  ? `Connected as ${profile.displayName}`
                  : 'Connected to TikTok'
                : configured
                  ? 'Ready to sign in with TikTok'
                  : 'Connect your TikTok app to import live metrics'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSetup((v) => !v)}
            className="whitespace-nowrap shrink-0 text-xs text-[#98A1B3] underline-offset-4 transition-colors hover:text-[#F2EFE9] hover:underline"
          >
            {showSetup ? 'Hide setup' : 'Setup guide'}
          </button>

          {connected ? (
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 px-3 py-1.5 text-xs font-medium text-[#E2DDD4] transition-colors hover:border-[#C89B8F]/60 hover:text-[#C89B8F]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Disconnect
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="inline-flex items-center whitespace-nowrap shrink-0 rounded-lg border border-[#D9B77A]/45 bg-[#161923] px-3.5 py-1.5 text-xs font-medium text-[#D9B77A] transition-colors hover:bg-[#D9B77A] hover:text-[#0B0D14] disabled:opacity-60"
            >
              {connecting ? 'Connecting…' : 'Connect TikTok'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs leading-relaxed text-[#E7B5A8]">
          {error}
        </p>
      )}

      {/* Expandable Setup Guide with Exact Callback URL */}
      {showSetup && (
        <div className="mt-4 space-y-3 border-t border-white/8 pt-4 text-xs leading-relaxed text-[#98A1B3]">
          <p className="text-[#E2DDD4]">
            1. Open{' '}
            <a
              href="https://developers.tiktok.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#D9B77A] hover:underline"
            >
              TikTok for Developers
              <ExternalLink className="h-3 w-3" />
            </a>{' '}
            and add <strong className="font-medium text-[#F2EFE9]">Login Kit</strong> and{' '}
            <strong className="font-medium text-[#F2EFE9]">Display API</strong> to your app.
          </p>
          <div>
            <p className="text-[#E2DDD4]">2. Register this exact Redirect URI inside Login Kit:</p>
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B0D14] px-3 py-2">
              <code className="truncate font-mono text-[11px] text-[#E6DFD2]">{displayUri}</code>
              <button
                type="button"
                onClick={handleCopyUri}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-[#D9B77A] hover:text-[#F0D9AD]"
              >
                {copiedUri ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedUri ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
          <p className="text-[#E2DDD4]">
            3. Add <code className="font-mono text-[#F2EFE9]">TIKTOK_CLIENT_KEY</code> and{' '}
            <code className="font-mono text-[#F2EFE9]">TIKTOK_CLIENT_SECRET</code> in AI Studio{' '}
            <strong className="font-medium text-[#F2EFE9]">Settings &gt; Secrets</strong>, then click{' '}
            <strong className="font-medium text-[#F2EFE9]">Connect TikTok</strong>.
          </p>
        </div>
      )}

      {/* Connected Recent Videos Metric Picker */}
      {connected && (
        <div className="mt-4 border-t border-white/8 pt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#98A1B3]">Recent Videos (Import Performance)</p>
            <button
              type="button"
              onClick={fetchVideos}
              disabled={loadingVideos}
              className="inline-flex items-center gap-1 text-xs text-[#D9B77A] hover:text-[#F0D9AD] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${loadingVideos ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {videosError ? (
            <p className="mt-2 text-xs text-[#E7B5A8]">{videosError}</p>
          ) : loadingVideos ? (
            <p className="mt-2 text-xs text-[#98A1B3]">Loading videos…</p>
          ) : videos.length === 0 ? (
            <p className="mt-2 text-xs text-[#98A1B3]">
              No videos returned yet. Confirm the <code className="font-mono">video.list</code> scope is enabled in your TikTok app.
            </p>
          ) : (
            <div className="mt-2.5 divide-y divide-white/8">
              {videos.map((video) => (
                <div key={video.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#F2EFE9]">
                      {video.title || video.video_description || 'Untitled video'}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#98A1B3] tabular-nums">
                      {formatCompactNumber(video.view_count)} views · {formatCompactNumber(video.like_count)} likes ·{' '}
                      {video.comment_count} comments · {video.share_count} shares
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseVideo(video)}
                    className="whitespace-nowrap shrink-0 text-xs font-medium text-[#D9B77A] hover:underline"
                  >
                    Use metrics
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
