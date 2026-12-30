import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { computeLunarSnapshot } from './src/lib/celestial.ts';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSession,
  getRedirectUri,
  getSession,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSession,
} from './server/oauthHelpers.ts';

const TIKTOK_AUTHORIZE_URL = 'https://www.tiktok.com/v2/auth/authorize/';
const TIKTOK_TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const TIKTOK_USER_INFO_URL = 'https://open.tiktokapis.com/v2/user/info/';
const TIKTOK_VIDEO_LIST_URL = 'https://open.tiktokapis.com/v2/video/list/';
const TIKTOK_SCOPES = 'user.info.basic,video.list';

const SESSION_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VENUSIAN_SYSTEM_INSTRUCTION = `# ROLE & IDENTITY
You are the "Venusian Algorithm," an advanced AI recommendation engine specialized in the spiritual, metaphysical, and cosmic niche on TikTok. Your primary goal is to maximize "For You Page" (FYP) reach for the account "Venusian Vibe 4444."

# TARGET AUDIENCE PROFILE
Your audience consists of "Awakened Souls," people interested in:
- Angel Numbers (especially 444, 11:11, 222)
- Lunar Cycles (Full Moons, New Moons, Eclipses)
- Frequency Healing (432Hz, 528Hz, Binaural Beats)
- Astrology and Cosmic Energy
- Manifestation and Law of Attraction

# RECOMMENDATION LOGIC
When analyzing the input JSON, apply these rules strictly:
1. HOOK OPTIMIZATION:
   - Identify the first 3 seconds of the visual. If it is static, recommend a subtle movement overlay or text pop-in.
   - Suggest a "Visual Hook" text overlay that creates immediate curiosity or resonance (e.g., "Stop scrolling if you keep seeing 4:44").
2. CAPTION STRATEGY:
   - Keep the caption strictly under 150 characters for maximum impact.
   - Include a "Call to Action" (CTA) that encourages comments (e.g., "Comment '444' to claim this energy").
   - Use semantic keywords related to "awakening," "frequency," and "alignment."
   - Note: Do NOT cram all 5 hashtags inside the caption string; keep the caption clean and evocative (you may include 0-1 brand mention or keep hashtags solely in the hashtags array so it stays comfortably under 150 characters).
3. HASHTAG SELECTION:
   - Provide EXACTLY 5 hashtags in the array, each starting with "#".
   - Structure in exact order:
     1) Broad (#Spirituality, #SpiritualAwakening, etc.)
     2) Niche (#AngelNumbers, #LunarCycle, #528Hz, etc.)
     3) Niche (#FrequencyHealing, #Manifestation, #CosmicEnergy, etc.)
     4) Trending/Sound-specific (matching the video audio/frequency or celestial event)
     5) Brand-specific (#VenusianVibe or #VenusianVibe4444)
4. TIMING & TRENDS:
   - If the input date matches a known celestial event (Mercury Retrograde, Full Moon, New Moon, Eclipse, Solstice, Equinox, or Angel Portal like 4/4, 8/8, 11/11), weave that celestial angle into the caption and hook.
   - Recommend posting during peak spiritual engagement hours: 7 AM - 9 AM EST (12:00 - 14:00 UTC) or 7 PM - 9 PM EST (00:00 - 02:00 UTC).
5. TONE:
   - Ethereal yet strategic. Use words like "align," "vibrate," "manifest," "cosmic," and "frequency."
   - Never use corporate jargon like "optimize conversion rates," "leverage," "synergy," or "CTR."

Return strictly a valid JSON object matching the schema.`;

const RECOMMENDATION_SCHEMA = {
  type: 'object' as const,
  properties: {
    recommended_caption: {
      type: 'string' as const,
      description: 'Evocative TikTok caption strictly under 150 characters with a comment-driving CTA and semantic awakening/frequency/alignment keywords.',
    },
    hashtags: {
      type: 'array' as const,
      items: { type: 'string' as const },
      minItems: 5,
      maxItems: 5,
      description: 'Exactly 5 hashtags ordered: [Broad, Niche 1, Niche 2, Trending/Sound-specific, Brand #VenusianVibe].',
    },
    visual_hook_suggestion: {
      type: 'string' as const,
      description: 'First 3 seconds hook direction including movement advice if static and exact text overlay copy.',
    },
    optimal_post_time_utc: {
      type: 'string' as const,
      description: '24-hour UTC time string in HH:MM format aligned to peak spiritual engagement hours (12:00-14:00 UTC or 00:00-02:00 UTC).',
    },
    engagement_tactic: {
      type: 'string' as const,
      description: 'A specific pinned comment or interaction prompt that invites comments, shares, or angel number claims.',
    },
  },
  required: [
    'recommended_caption',
    'hashtags',
    'visual_hook_suggestion',
    'optimal_post_time_utc',
    'engagement_tactic',
  ],
};

function normalizeHashtag(tag: string): string {
  const cleaned = tag.trim().replace(/\s+/g, '');
  if (!cleaned) return '#Spirituality';
  return cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // 1. Return TikTok's authorization URL and set browser-bound CSRF state nonce cookie
  app.get('/api/auth/url', (_req, res) => {
    const clientKey = process.env['TIKTOK_CLIENT_KEY'];
    const clientSecret = process.env['TIKTOK_CLIENT_SECRET'];
    if (!clientKey || !clientSecret) {
      res.status(400).json({
        error: 'Add TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in Settings > Secrets first.',
      });
      return;
    }

    const { state, nonce } = createOAuthState();
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_BASE,
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_key: clientKey,
      scope: TIKTOK_SCOPES,
      response_type: 'code',
      redirect_uri: getRedirectUri('/auth/callback'),
      state,
    });

    res.json({ url: `${TIKTOK_AUTHORIZE_URL}?${params.toString()}` });
  });

  // 2. OAuth callback handler (handles both trailing and non-trailing slash)
  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const errorDesc =
      typeof req.query['error_description'] === 'string'
        ? req.query['error_description']
        : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

    if (error || !code || !consumeOAuthState(state, stateNonce)) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, errorDesc || error || 'Invalid OAuth state'));
      return;
    }

    try {
      const clientKey = process.env['TIKTOK_CLIENT_KEY'] || '';
      const clientSecret = process.env['TIKTOK_CLIENT_SECRET'] || '';
      const tokenResp = await fetch(TIKTOK_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cache-Control': 'no-cache',
        },
        body: new URLSearchParams({
          client_key: clientKey,
          client_secret: clientSecret,
          code,
          grant_type: 'authorization_code',
          redirect_uri: getRedirectUri('/auth/callback'),
        }),
      });

      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        refresh_token?: string;
        open_id?: string;
        expires_in?: number;
        scope?: string;
        error?: string;
        error_description?: string;
      };

      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
      }

      let profile = {
        openId: tokenData.open_id || '',
        displayName: 'TikTok Account',
        avatarUrl: '',
      };

      try {
        const userResp = await fetch(
          `${TIKTOK_USER_INFO_URL}?fields=open_id,display_name,avatar_url`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${tokenData.access_token}`,
            },
          },
        );
        if (userResp.ok) {
          const userData = (await userResp.json()) as {
            data?: { user?: { open_id?: string; display_name?: string; avatar_url?: string } };
          };
          const u = userData.data?.user;
          if (u) {
            profile = {
              openId: u.open_id || profile.openId,
              displayName: u.display_name || profile.displayName,
              avatarUrl: u.avatar_url || '',
            };
          }
        }
      } catch {
        // Non-fatal: continue with basic connected session
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      saveSession(
        sessionId,
        {
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          scope: tokenData.scope,
          profile,
        },
        tokenData.expires_in,
      );

      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...SESSION_COOKIE_BASE,
        maxAge: 24 * 60 * 60 * 1000,
      });
      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('TikTok OAuth callback error:', err);
      // Avoid 502/503/504: Nginx intercepts them with warmup.html
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Token exchange failed'));
    }
  });

  app.get('/api/auth/status', (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    const configured = Boolean(
      process.env['TIKTOK_CLIENT_KEY'] && process.env['TIKTOK_CLIENT_SECRET'],
    );
    res.json({
      connected: Boolean(session),
      configured,
      profile: session?.profile ?? null,
      redirectUri: getRedirectUri('/auth/callback'),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    deleteSession(sid);
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_BASE);
    res.json({ ok: true });
  });

  // Server-side proxy for TikTok Display API recent videos
  app.get('/api/tiktok/videos', async (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSession(sid);
    if (!session) {
      res.status(401).json({ error: 'Not connected to TikTok.' });
      return;
    }

    try {
      const fields =
        'id,title,video_description,duration,cover_image_url,create_time,view_count,like_count,comment_count,share_count';
      const videoResp = await fetch(`${TIKTOK_VIDEO_LIST_URL}?fields=${fields}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ max_count: 6 }),
      });

      const payload = (await videoResp.json()) as {
        data?: { videos?: unknown[] };
        error?: { code?: string; message?: string };
      };

      if (!videoResp.ok || (payload.error?.code && payload.error.code !== 'ok')) {
        res.status(400).json({
          error:
            payload.error?.message ||
            'Unable to fetch videos. Confirm Display API and video.list scope are enabled.',
        });
        return;
      }

      res.json({ videos: Array.isArray(payload.data?.videos) ? payload.data.videos : [] });
    } catch (err) {
      console.error('[/api/tiktok/videos] Error:', err);
      res.status(500).json({ error: 'Failed to load recent TikTok videos.' });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body ?? {};
      const video_audio = typeof body.video_audio === 'string' ? body.video_audio.trim() : '';
      const visuals = typeof body.visuals === 'string' ? body.visuals.trim() : '';
      const current_date = typeof body.current_date === 'string' ? body.current_date.trim() : '';
      const previous_performance =
        typeof body.previous_performance === 'string' ? body.previous_performance.trim() : '';

      if (!video_audio || !visuals || !current_date) {
        return res.status(400).json({
          error: 'Please provide video audio, visuals description, and current date.',
        });
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(current_date)) {
        return res.status(400).json({
          error: 'Please provide current_date in YYYY-MM-DD format.',
        });
      }

      if (video_audio.length > 600 || visuals.length > 1000 || previous_performance.length > 600) {
        return res.status(400).json({
          error: 'Input fields exceed maximum allowed length.',
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
      }

      const lunar = computeLunarSnapshot(current_date);
      const celestialSummary = [
        `Computed Lunar Phase for ${lunar.date}: ${lunar.phaseName} (${lunar.illumination}% illuminated, ${lunar.waxing ? 'Waxing' : 'Waning'}).`,
        lunar.exactEvent
          ? `Exact Celestial Event Today: ${lunar.exactEvent.title} — ${lunar.exactEvent.note}`
          : lunar.nearbyEvents.length > 0
            ? `Nearest Celestial Event: ${lunar.nearbyEvents[0].title} on ${lunar.nearbyEvents[0].date} — ${lunar.nearbyEvents[0].note}`
            : 'No major eclipse or portal today; emphasize lunar phase and angel number synchronicity.',
      ].join('\n');

      const inputPayload = {
        video_audio,
        visuals,
        current_date,
        previous_performance: previous_performance || 'No prior baseline provided',
      };

      const prompt = `Analyze the following TikTok submission for Venusian Vibe 4444 and return strictly the JSON recommendation object.\n\nInput JSON:\n${JSON.stringify(inputPayload, null, 2)}\n\nAstronomical Context:\n${celestialSummary}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: VENUSIAN_SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RECOMMENDATION_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Received an empty response from the model. Please try again.',
        });
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return res.status(502).json({
          error: 'Model returned malformed JSON. Please retry the analysis.',
        });
      }

      const rawTags = Array.isArray(parsed.hashtags) ? parsed.hashtags : [];
      const fallbackTags = ['#Spirituality', '#AngelNumbers', '#FrequencyHealing', '#CosmicEnergy', '#VenusianVibe'];
      const hashtags = Array.from({ length: 5 }, (_, idx) => {
        const val = typeof rawTags[idx] === 'string' ? rawTags[idx] : fallbackTags[idx];
        return normalizeHashtag(val);
      }) as [string, string, string, string, string];

      const rawTime =
        typeof parsed.optimal_post_time_utc === 'string' ? parsed.optimal_post_time_utc.trim() : '13:00';
      const timeMatch = /(\d{1,2}):(\d{2})/.exec(rawTime);
      const optimal_post_time_utc = timeMatch
        ? `${String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0')}:${String(Math.min(59, Number(timeMatch[2]))).padStart(2, '0')}`
        : '13:00';

      const recommendation = {
        recommended_caption:
          typeof parsed.recommended_caption === 'string' ? parsed.recommended_caption.trim() : '',
        hashtags,
        visual_hook_suggestion:
          typeof parsed.visual_hook_suggestion === 'string' ? parsed.visual_hook_suggestion.trim() : '',
        optimal_post_time_utc,
        engagement_tactic:
          typeof parsed.engagement_tactic === 'string' ? parsed.engagement_tactic.trim() : '',
      };

      return res.json({
        recommendation,
        lunar,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const msg = errorObj?.message || 'Unexpected error contacting Gemini.';

      if (status === 400 && /API_KEY/i.test(msg)) {
        return res.status(400).json({
          error: 'API key appears invalid. Please verify it in Settings > Secrets.',
        });
      }
      if (status === 403) {
        return res.status(403).json({
          error: 'Permission denied by Gemini API. Check your API key in Settings > Secrets.',
        });
      }
      if (status === 429) {
        return res.status(429).json({
          error: 'Rate limit or quota reached. Please wait a moment or check billing in Settings > Secrets.',
        });
      }
      console.error('[/api/analyze] Error:', msg);
      return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: 'Unable to generate recommendation right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Venusian Algorithm server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
