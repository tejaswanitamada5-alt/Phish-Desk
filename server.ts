import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '8mb' }));

// Reject non-image or oversized data URLs before invoking the model.
const IMAGE_DATA_URL_REGEX = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', aiConfigured: Boolean(getGeminiClient()) });
});

app.post('/api/analyze', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI analysis is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';
  const link = typeof body.link === 'string' ? body.link.trim().slice(0, 600) : '';
  const sender = typeof body.sender === 'string' ? body.sender.trim().slice(0, 300) : '';
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 60) : 'Unknown';
  const channel = typeof body.channel === 'string' ? body.channel.trim().slice(0, 60) : 'Unknown';
  const screenshotDataUrl = typeof body.screenshotDataUrl === 'string' ? body.screenshotDataUrl : '';

  if (!message && !link && !screenshotDataUrl) {
    res.status(400).json({ error: 'Provide a message, link, or screenshot to analyze.' });
    return;
  }

  const contentBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  > = [];

  if (screenshotDataUrl) {
    if (screenshotDataUrl.length > 6_000_000) {
      res.status(400).json({ error: 'Screenshot is too large. Please upload a smaller image.' });
      return;
    }
    const match = IMAGE_DATA_URL_REGEX.exec(screenshotDataUrl);
    if (!match) {
      res.status(400).json({ error: 'Unsupported screenshot format. Use PNG, JPEG, or WebP.' });
      return;
    }
    contentBlocks.push({
      type: 'image',
      mime_type: match[1],
      data: match[2],
    });
  }

  const textPrompt = [
    'Analyze the following student-submitted campus message for scam or phishing indicators.',
    'Do not visit or fetch any URLs. Evaluate purely from the text, URL structure, sender, and optional screenshot.',
    `Category: ${category}`,
    `Channel: ${channel}`,
    sender ? `Sender: ${sender}` : 'Sender: (not provided)',
    link ? `Submitted URL: ${link}` : 'Submitted URL: (none)',
    message ? `Message Content:\n"""\n${message}\n"""` : 'Message Content: (see screenshot if attached)',
  ].join('\n');

  contentBlocks.push({ type: 'text', text: textPrompt });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: contentBlocks,
      store: false,
      system_instruction:
        'You are a university trust-and-safety analyst helping students spot fake internships, tuition fee scams, scholarship fraud, and campus phishing. Be concrete, calm, and plain-spoken. Cite specific cues from the submitted message or screenshot. Return strictly valid JSON matching the requested schema.',
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            suggestedVerdict: {
              type: 'string',
              enum: ['safe', 'suspicious', 'scam'],
              description: 'Best classification based on the evidence provided.',
            },
            confidence: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              description: 'Confidence level in the suggested verdict.',
            },
            summary: {
              type: 'string',
              description: 'Concise 1-2 sentence plain-English assessment for a student or reviewer.',
            },
            tactics: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 5 concise labels for manipulation or phishing tactics observed (empty if safe).',
            },
            explanations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  signal: { type: 'string' },
                  detail: { type: 'string' },
                },
                required: ['signal', 'detail'],
              },
              description: 'Specific observations from the message or screenshot and why they matter.',
            },
            recommendedActions: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 4 practical next steps the student should take.',
            },
          },
          required: [
            'suggestedVerdict',
            'confidence',
            'summary',
            'tactics',
            'explanations',
            'recommendedActions',
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The analysis model returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({ analysis: parsed, analyzedAt: new Date().toISOString() });
  } catch (err: unknown) {
    const messageText = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('AI analysis error:', messageText);
    const status = messageText.includes('429') || messageText.includes('RESOURCE_EXHAUSTED') ? 429 : 502;
    res.status(status).json({
      error:
        status === 429
          ? 'AI analysis quota reached. Please try again shortly or inspect the rule-based findings below.'
          : 'Unable to complete AI analysis right now. Please try again or review the rule-based findings.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Phish Desk server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
