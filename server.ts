import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const CONFIDENCE_THRESHOLD = 0.6;
const GEMINI_MODEL = 'gemini-helium';

const WEAPON_CLASSES: readonly string[] = [
  'Barchi',
  'Bhala',
  'Bichwa',
  'Cannon',
  'Dand_Patta',
  'Dhal',
  'Firangi',
  'Indian_Bow',
  'Jambia',
  'Katyar',
  'Khanjar',
  'Musket',
  'Talwar',
  'Wagh_Nakhe',
  'Khanda',
];

const WEAPON_INFO: Record<string, string> = {
  Barchi:
    'The Barchi is a spear-like pole weapon used by Indian warriors for thrusting attacks, guard duty, and battlefield formations.',
  Bhala:
    'The Bhala is a traditional spear with a long shaft and pointed blade, valued for reach, control, and mounted or foot combat.',
  Bichwa:
    'The Bichwa is a curved dagger named for its scorpion-sting shape, often used for close combat and concealed defense.',
  Cannon:
    'Cannons were heavy artillery weapons used to break fortifications, defend forts, and project power across the battlefield.',
  Dand_Patta:
    'The Dand Patta is a gauntlet sword with a protective hand guard, designed for powerful slashing movements in close combat.',
  Dhal:
    'The Dhal is a round shield used with swords and spears, built to deflect blows while allowing fast counterattacks.',
  Firangi:
    'The Firangi is a straight-bladed sword associated with Indian cavalry, combining reach with strong cutting and thrusting ability.',
  Indian_Bow:
    'The Indian bow was used for ranged warfare and hunting, offering mobility, silence, and rapid shooting in skilled hands.',
  Jambia:
    'The Jambia is a short curved dagger known for its distinctive profile and role as both weapon and ceremonial object.',
  Katyar:
    'The Katyar is a push dagger with an H-shaped grip, made for direct thrusting strikes and close-quarter defense.',
  Khanda:
    'The Khanda is a broad double-edged sword used in the Indian subcontinent, known for its strong blade and symbolic importance.',
  Khanjar:
    'The Khanjar is a curved dagger used across South Asia and the Middle East, recognized for its arched blade and ornate handle.',
  Musket:
    'The musket is an early firearm used by infantry, changing battlefield tactics by adding ranged gunpowder fire.',
  Talwar:
    'The Talwar is a type of sabre from the Indian subcontinent, characterized by a distinctively curved blade. Widely used by Maratha warriors.',
  Wagh_Nakhe:
    'The Wagh Nakhe, or tiger claws, is a compact claw-like weapon associated with surprise attacks and close-range grappling.',
};

interface PredictionLog {
  id: number;
  timestamp: string;
  filename: string;
  predicted_class: string;
  confidence: number;
  inference_time_ms: number;
  feedback: 'correct' | 'incorrect' | null;
  feedback_timestamp: string | null;
}

interface TopCandidate {
  classKey: string;
  name: string;
  confidence: number;
  percentage: number;
}

interface PredictResponse {
  predictedClass: string;
  displayName: string;
  rawTop1Class: string;
  isNonWeapon: boolean;
  confidence: number;
  confidenceThreshold: number;
  description: string | null;
  top5: TopCandidate[];
  speed: {
    preprocess: number;
    inference: number;
    postprocess: number;
  };
  engineMode: 'gemini';
  engineNote: string;
  log: PredictionLog;
}

interface ParsedImagePayload {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
  byteLength: number;
}

interface GeminiClassificationOutput {
  isMarathaWeapon?: boolean;
  topCandidates?: Array<{
    classKey?: string;
    confidence?: number;
  }>;
}

const predictionLogs: PredictionLog[] = [];
let nextLogId = 1;

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedAiClient;
}

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function getWeaponDescription(rawClass: string): string {
  const direct = WEAPON_INFO[rawClass];
  if (direct) return direct;
  const matchedKey = Object.keys(WEAPON_INFO).find(
    (k) => k.toLowerCase() === rawClass.toLowerCase()
  );
  return matchedKey ? WEAPON_INFO[matchedKey] : 'Description unavailable.';
}

function normalizeClassKey(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, '_');
  const match = WEAPON_CLASSES.find((key) => key.toLowerCase() === cleaned);
  return match ?? null;
}

function sanitizeFilename(input: unknown): string {
  if (typeof input !== 'string') return 'uploaded_artifact.png';
  const cleaned = path.basename(input).replace(/[\x00-\x1f\x7f]/g, '').trim();
  return cleaned ? cleaned.slice(0, 120) : 'uploaded_artifact.png';
}

function parseImageDataUrl(dataUrl: unknown): ParsedImagePayload | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(
    dataUrl
  );
  if (!match) return null;

  const rawMime = match[1].toLowerCase();
  const mimeType: ParsedImagePayload['mimeType'] =
    rawMime === 'image/jpg' ? 'image/jpeg' : (rawMime as ParsedImagePayload['mimeType']);
  const base64Data = match[2].replace(/\s+/g, '');
  const buf = Buffer.from(base64Data, 'base64');
  if (buf.length === 0 || buf.length > 10 * 1024 * 1024) return null;

  return {
    mimeType,
    base64Data,
    byteLength: buf.length,
  };
}

function isRetryableError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  if (status === 429 || status === 502 || status === 503 || status === 504) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return msg.includes('timeout') || msg.includes('econnreset') || msg.includes('temporarily');
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const status = (err as { status?: number })?.status;
  const rawMessage = err instanceof Error ? err.message : 'Unexpected classification error.';
  const lower = rawMessage.toLowerCase();

  if (status === 403 || status === 400 || lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
    if (lower.includes('api key') || lower.includes('permission_denied') || status === 403) {
      return {
        status: 503,
        message: 'Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
      };
    }
  }
  if (status === 429 || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      message: 'Classification quota exceeded. Please try again shortly or check your API key quota in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: `Gemini classification failed: ${rawMessage}`,
  };
}

const SYSTEM_INSTRUCTION = `You are a museum arms and armour specialist identifying historical Maratha-era weapons across exactly 15 categories:
- Barchi (thrusting spear / polearm, typically metal-headed short-to-medium spear)
- Bhala (long throwing/thrusting spear with wooden or bamboo shaft)
- Bichwa (short double-curved scorpion-sting dagger, often with looped knuckle guard)
- Cannon (heavy artillery barrel or carriage gun)
- Dand_Patta (long straight blade with integrated enclosed gauntlet hand-guard)
- Dhal (round convex shield, typically metal or hide with four decorative bosses)
- Firangi (long straight European-style sword blade fitted with a traditional Indian basket hilt)
- Indian_Bow (traditional recurve composite bow)
- Jambia (short wide curved double-edged dagger, broad at base tapering to point)
- Katyar (punch/push dagger with distinctive H-shaped parallel grip bars and triangular blade)
- Khanda (broad straight double-edged Indian sword widening toward a blunt/rounded tip, often with spike pommel)
- Khanjar (slender curved single/double-edged dagger with pistol-grip or curved hilt)
- Musket (historical long-barreled matchlock/flintlock shoulder firearm)
- Talwar (curved single-edged sabre with traditional disc-pommel hilt)
- Wagh_Nakhe (concealed tiger-claw weapon with curved claws attached to rings/bar)

Rules:
1. Carefully examine the silhouette, blade curvature, hilt/guard geometry, shaft, and material.
2. If the image does NOT depict a real, replica, or museum illustration of one of these 15 historical weapons (e.g., everyday objects, people without a featured weapon, landscapes, vehicles, modern firearms, text, blank images), set "isMarathaWeapon": false and keep top candidate confidences low (below 0.50).
3. Return the top 5 distinct candidate classes from the exact 15 keys, sorted from highest to lowest confidence.
4. Assign realistic confidence probabilities in [0, 1] whose sum across all 5 candidates is <= 1.0.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    isMarathaWeapon: {
      type: 'boolean',
      description: 'True only if the image clearly features one of the 15 Maratha weapon categories.',
    },
    topCandidates: {
      type: 'array',
      description: 'Top 5 distinct weapon classes ordered by descending probability.',
      items: {
        type: 'object',
        properties: {
          classKey: {
            type: 'string',
            enum: [...WEAPON_CLASSES],
            description: 'Exact weapon category key.',
          },
          confidence: {
            type: 'number',
            description: 'Probability score between 0 and 1.',
          },
        },
        required: ['classKey', 'confidence'],
      },
    },
  },
  required: ['isMarathaWeapon', 'topCandidates'],
};

async function classifyWithGemini(
  ai: GoogleGenAI,
  image: ParsedImagePayload
): Promise<GeminiClassificationOutput> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: image.mimeType,
            data: image.base64Data,
          },
          {
            type: 'text',
            text: 'Classify the weapon shown in this image against the 15 Maratha weapon categories and return the JSON result.',
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Empty response received from Gemini.');
      }

      return JSON.parse(rawText) as GeminiClassificationOutput;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error('Classification failed.');
}

function buildRankedTop5(parsed: GeminiClassificationOutput): {
  isNonWeapon: boolean;
  top5: TopCandidate[];
} {
  const seen = new Set<string>();
  const cleaned: Array<{ classKey: string; confidence: number }> = [];

  for (const item of parsed.topCandidates ?? []) {
    if (typeof item?.classKey !== 'string') continue;
    const normalized = normalizeClassKey(item.classKey);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    const rawConf = typeof item.confidence === 'number' && Number.isFinite(item.confidence)
      ? item.confidence
      : 0;
    cleaned.push({
      classKey: normalized,
      confidence: Math.max(0, Math.min(1, rawConf)),
    });
  }

  cleaned.sort((a, b) => b.confidence - a.confidence);

  // Pad to 5 unique entries with tiny residual scores if fewer than 5 returned
  for (const fallbackKey of WEAPON_CLASSES) {
    if (cleaned.length >= 5) break;
    if (!seen.has(fallbackKey)) {
      seen.add(fallbackKey);
      cleaned.push({ classKey: fallbackKey, confidence: 0 });
    }
  }

  const top5Raw = cleaned.slice(0, 5);
  const sum = top5Raw.reduce((acc, item) => acc + item.confidence, 0);
  const scale = sum > 1 ? 1 / sum : 1;

  const top5: TopCandidate[] = top5Raw.map((item) => {
    const conf = Number((item.confidence * scale).toFixed(4));
    return {
      classKey: item.classKey,
      name: item.classKey.replace(/_/g, ' '),
      confidence: conf,
      percentage: Number((conf * 100).toFixed(2)),
    };
  });

  const top1Conf = top5[0]?.confidence ?? 0;
  const isNonWeapon = parsed.isMarathaWeapon === false || top1Conf < CONFIDENCE_THRESHOLD;
  return { isNonWeapon, top5 };
}

function logPrediction(
  filename: string,
  predictedClass: string,
  confidence: number,
  inferenceTimeMs: number
): PredictionLog {
  const entry: PredictionLog = {
    id: nextLogId++,
    timestamp: formatTimestamp(new Date()),
    filename,
    predicted_class: predictedClass,
    confidence,
    inference_time_ms: inferenceTimeMs,
    feedback: null,
    feedback_timestamp: null,
  };
  predictionLogs.push(entry);
  if (predictionLogs.length > 200) {
    predictionLogs.shift();
  }
  return entry;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  const configured = Boolean((process.env.GEMINI_API_KEY || '').trim());
  res.json({
    status: configured ? 'ok' : 'missing_api_key',
    engineMode: 'gemini',
    model: GEMINI_MODEL,
    apiKeyConfigured: configured,
    classesCount: WEAPON_CLASSES.length,
    confidenceThreshold: CONFIDENCE_THRESHOLD,
    totalLoggedPredictions: predictionLogs.length,
  });
});

app.get('/api/weapons', (_req: Request, res: Response) => {
  const weapons = WEAPON_CLASSES.map((classKey) => ({
    classKey,
    displayName: classKey.replace(/_/g, ' '),
    description: getWeaponDescription(classKey),
  }));
  res.json({ weapons, confidenceThreshold: CONFIDENCE_THRESHOLD });
});

app.post('/api/predict', async (req: Request, res: Response) => {
  const t0 = performance.now();
  const filename = sanitizeFilename(req.body?.filename);
  const image = parseImageDataUrl(req.body?.imageDataUrl);

  if (!image) {
    res.status(400).json({
      error: 'Please upload a valid PNG, JPG, or WEBP image (up to 10 MB).',
    });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const preprocessEnd = performance.now();

  let geminiOutput: GeminiClassificationOutput;
  try {
    geminiOutput = await classifyWithGemini(ai, image);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  const inferenceEnd = performance.now();
  const { isNonWeapon, top5 } = buildRankedTop5(geminiOutput);
  const top1 = top5[0];
  const predictedClass = isNonWeapon ? 'NON WEAPON' : top1.classKey;
  const displayName = isNonWeapon ? 'NON WEAPON' : top1.name.toUpperCase();

  const postprocessEnd = performance.now();
  const preprocessMs = Math.max(0.1, Number((preprocessEnd - t0).toFixed(1)));
  const inferenceMs = Math.max(0.1, Number((inferenceEnd - preprocessEnd).toFixed(1)));
  const postprocessMs = Math.max(0.1, Number((postprocessEnd - inferenceEnd).toFixed(1)));

  const logEntry = logPrediction(filename, predictedClass, top1.confidence, inferenceMs);

  const payload: PredictResponse = {
    predictedClass,
    displayName,
    rawTop1Class: top1.classKey,
    isNonWeapon,
    confidence: top1.confidence,
    confidenceThreshold: CONFIDENCE_THRESHOLD,
    description: isNonWeapon ? null : getWeaponDescription(top1.classKey),
    top5,
    speed: {
      preprocess: preprocessMs,
      inference: inferenceMs,
      postprocess: postprocessMs,
    },
    engineMode: 'gemini',
    engineNote: `Live Gemini intelligence classification (${GEMINI_MODEL})`,
    log: logEntry,
  };

  res.json(payload);
});

app.get('/api/logs', (_req: Request, res: Response) => {
  const recent = [...predictionLogs].reverse().slice(0, 10);
  res.json({ logs: recent });
});

app.post('/api/logs/:id/feedback', (req: Request, res: Response) => {
  const rawId = typeof req.params.id === 'string' ? req.params.id : '';
  if (!/^\d+$/.test(rawId)) {
    res.status(400).json({ error: 'Invalid log ID.' });
    return;
  }

  const logId = Number(rawId);
  const feedback = req.body?.feedback;
  if (feedback !== 'correct' && feedback !== 'incorrect') {
    res.status(400).json({ error: 'Feedback must be "correct" or "incorrect".' });
    return;
  }

  const entry = predictionLogs.find((item) => item.id === logId);
  if (!entry) {
    res.status(404).json({ error: 'Log entry not found.' });
    return;
  }

  entry.feedback = feedback;
  entry.feedback_timestamp = formatTimestamp(new Date());

  const recent = [...predictionLogs].reverse().slice(0, 10);
  res.json({ log: entry, logs: recent });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.join(__dirname, 'dist');

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, host: HOST, port: PORT, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Maratha Weapon Classifier listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
