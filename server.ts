import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";
import {
  extractJsonFromModelText,
  normalizeAudioMimeType,
  stripDataUrlPrefix,
} from "./src/utils/jsonParser.ts";
import {
  formatGeminiError,
  isTransientGeminiError,
  shouldFallbackFreeTierModel,
} from "./src/utils/geminiErrors.ts";
import { getAspectDimensions, sanitizeSvgMarkup, svgToDataUrl } from "./src/utils/svgArtwork.ts";
import { normalizeMotionSceneRecipe, parseDurationToSeconds, formatDurationLabel } from "./src/utils/motionScene.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS, 3.5 Transcribe, and Interactions API (SDK 3.x defaults to v1)
const betaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_VOICES = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);

function sanitizeMimeType(mime?: string): string {
  const m = String(mime || "").trim().toLowerCase();
  if (m.startsWith("image/") || m.startsWith("video/") || m.startsWith("audio/") || m.startsWith("text/") || m === "application/pdf") {
    return m;
  }
  return "image/png";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isTransientGeminiError(error) || attempt === maxRetries) {
        throw error;
      }
      await sleep(350 * Math.pow(2, attempt));
    }
  }
  throw lastError;
}

async function runTextWithFallback<T>(
  primaryModel: string,
  runner: (modelToUse: string) => Promise<T>
): Promise<T> {
  try {
    return await withGeminiRetry(() => runner(primaryModel), 1);
  } catch (error) {
    const fallbackModel = shouldFallbackFreeTierModel(primaryModel, error);
    if (fallbackModel) {
      return await withGeminiRetry(() => runner(fallbackModel), 1);
    }
    throw error;
  }
}

function sendGeminiError(
  res: express.Response,
  error: unknown,
  fallbackMessage: string
) {
  const parsed = formatGeminiError(error, fallbackMessage);
  res.status(parsed.status).json({ error: parsed.message });
}

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: "Gemini API key is not configured yet. Open Settings > Secrets to set GEMINI_API_KEY.",
    });
    return false;
  }
  return true;
}

function resolveThinkingLevel(model: string, level?: string): ThinkingLevel | undefined {
  if (!level) return undefined;
  const supportsThinking = model.startsWith("gemini-4") || model.startsWith("gemini-3");
  if (!supportsThinking) return undefined;

  if (level === "XHIGH") {
    if (model === "gemini-4-hydrogen") {
      return ThinkingLevel.XHIGH;
    }
    return ThinkingLevel.HIGH;
  }

  if (level === "MINIMAL") {
    if (model === "gemini-3.1-flash-lite") {
      return ThinkingLevel.MINIMAL;
    }
    return ThinkingLevel.LOW;
  }

  if (level === "LOW" || level === "MEDIUM" || level === "HIGH") {
    return ThinkingLevel[level as keyof typeof ThinkingLevel];
  }
  return undefined;
}

function normalizeFreeTierTextModel(requested?: unknown): string {
  if (typeof requested === "string" && requested.trim()) {
    return requested.trim();
  }
  return "gemini-4-hydrogen";
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));

  // Text & Multimodal Generation
  app.post("/api/generate", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const { prompt, model = "gemini-4-hydrogen", systemInstruction, thinkingLevel, responseSchema, images } = req.body;
      const freeModel = normalizeFreeTierTextModel(model);

      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const contents: any[] = [];
      if (images && Array.isArray(images)) {
        for (const img of images) {
          contents.push({
            inlineData: {
              mimeType: sanitizeMimeType(img.mimeType),
              data: stripDataUrlPrefix(String(img.data || "")),
            },
          });
        }
      }
      contents.push({ text: prompt });

      const response = await runTextWithFallback(freeModel, (targetModel) => {
        const config: any = {};
        if (systemInstruction) config.systemInstruction = systemInstruction;
        const resolvedThinking = resolveThinkingLevel(targetModel, thinkingLevel);
        if (resolvedThinking) {
          config.thinkingConfig = { thinkingLevel: resolvedThinking };
        }
        if (responseSchema) {
          config.responseMimeType = "application/json";
          config.responseSchema = responseSchema;
        }
        return ai.models.generateContent({
          model: targetModel,
          contents,
          config: Object.keys(config).length > 0 ? config : undefined,
        });
      });

      res.json({ text: response.text || "" });
    } catch (error: any) {
      console.error("Generate error:", error);
      sendGeminiError(res, error, "Failed to generate content");
    }
  });

  // Multi-turn Ask / Chat (with optional image attachments)
  app.post("/api/chat", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const { message, history = [], model = "gemini-4-hydrogen", systemInstruction, images } = req.body;
      const freeModel = normalizeFreeTierTextModel(model);

      if (!message && (!images || images.length === 0)) {
        return res.status(400).json({ error: "Question or image is required" });
      }

      const safeHistory = Array.isArray(history)
        ? history
            .filter((h: any) => h && h.text && (h.role === "user" || h.role === "model"))
            .map((h: any) => ({
              role: h.role,
              parts: [{ text: String(h.text) }],
            }))
        : [];
      while (safeHistory.length > 0 && safeHistory[0].role !== "user") {
        safeHistory.shift();
      }

      const chatConfig: any = {};
      if (systemInstruction) chatConfig.systemInstruction = systemInstruction;

      if (images && Array.isArray(images) && images.length > 0) {
        const parts: any[] = images.map((img: any) => ({
          inlineData: {
            mimeType: sanitizeMimeType(img.mimeType),
            data: stripDataUrlPrefix(String(img.data || "")),
          },
        }));
        parts.push({ text: message || "Analyze this image." });

        const contents = [...safeHistory, { role: "user", parts }];

        const response = await runTextWithFallback(freeModel, (targetModel) =>
          ai.models.generateContent({
            model: targetModel,
            contents,
            config: Object.keys(chatConfig).length > 0 ? chatConfig : undefined,
          })
        );
        return res.json({ text: response.text || "" });
      }

      const result = await runTextWithFallback(freeModel, async (targetModel) => {
        const chat = ai.chats.create({
          model: targetModel,
          history: safeHistory,
          config: Object.keys(chatConfig).length > 0 ? chatConfig : undefined,
        });
        return chat.sendMessage({ message: String(message || "") });
      });
      res.json({ text: result.text || "" });
    } catch (error: any) {
      console.error("Chat error:", error);
      sendGeminiError(res, error, "Failed to process question");
    }
  });

  // Spoken Question Transcription (gemini-3.5-transcribe on v1beta, with gemini-4-hydrogen fallback)
  app.post("/api/transcribe", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const { audioBase64, mimeType = "audio/webm" } = req.body;
      if (!audioBase64 || typeof audioBase64 !== "string") {
        return res.status(400).json({ error: "Audio data is required for transcription" });
      }

      const cleanBase64 = stripDataUrlPrefix(audioBase64);
      if (!cleanBase64) {
        return res.status(400).json({ error: "Recorded audio clip was empty" });
      }

      const cleanMimeType = normalizeAudioMimeType(mimeType);
      const contents = {
        parts: [
          {
            inlineData: {
              mimeType: cleanMimeType,
              data: cleanBase64,
            },
          },
          { text: "Transcribe this spoken question accurately. Return only the transcribed words." },
        ],
      };

      let response;
      try {
        response = await withGeminiRetry(() =>
          betaAi.models.generateContent({
            model: "gemini-3.5-transcribe",
            contents,
          })
        );
      } catch (err: any) {
        const msg = String(err?.message || "");
        const shouldFallback =
          err?.status === 404 ||
          err?.status === 400 ||
          isTransientGeminiError(err) ||
          msg.includes("404") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("not supported");
        if (!shouldFallback) {
          throw err;
        }
        response = await runTextWithFallback("gemini-4-hydrogen", (targetModel) =>
          ai.models.generateContent({
            model: targetModel,
            contents,
          })
        );
      }

      res.json({ text: (response.text || "").trim() });
    } catch (error: any) {
      console.error("Transcribe error:", error);
      sendGeminiError(res, error, "Failed to transcribe audio");
    }
  });

  // AI Sound / Speech Synthesis (gemini-3.8-flash-lite-tts)
  app.post("/api/tts", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const {
        text,
        voiceName = "Puck",
        style = "Youthful, friendly, clear boy voice, natural conversational tone",
        model = "gemini-3.8-flash-lite-tts",
      } = req.body;

      if (!text || typeof text !== "string" || !text.trim()) {
        return res.status(400).json({ error: "Text is required for speech synthesis" });
      }

      const safeVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : "Puck";
      const primaryTtsModel = model === "gemini-3.8-flash-tts" ? "gemini-3.8-flash-tts" : "gemini-3.8-flash-lite-tts";
      const secondaryTtsModel = primaryTtsModel === "gemini-3.8-flash-lite-tts" ? "gemini-3.8-flash-tts" : "gemini-3.8-flash-lite-tts";

      const runTts = (ttsModel: string) =>
        betaAi.models.generateContent({
          model: ttsModel,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: text.trim().slice(0, 2000),
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: safeVoice },
              },
            },
          },
        });

      let response;
      try {
        response = await withGeminiRetry(() => runTts(primaryTtsModel), 1);
      } catch (err) {
        if (isTransientGeminiError(err) || formatGeminiError(err).status === 429) {
          response = await withGeminiRetry(() => runTts(secondaryTtsModel), 1);
        } else {
          throw err;
        }
      }

      const parts = response.candidates?.[0]?.content?.parts || [];
      const base64Audio = parts.find((p: any) => p.inlineData?.data)?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: "Speech model did not return audio data" });
      }

      res.json({
        audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
        voiceName: safeVoice,
      });
    } catch (error: any) {
      console.error("TTS error:", error);
      sendGeminiError(res, error, "Failed to generate AI sound");
    }
  });

  // Free-Tier Image Artwork Generation (Gemini 4 Hydrogen -> Layered SVG Vector Artwork)
  app.post("/api/image", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const { prompt, aspectRatio = "16:9" } = req.body;

      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const { width, height } = getAspectDimensions(aspectRatio);
      const systemInstruction = `You are a visual vector illustrator. Create a rich, detailed, atmospheric standalone SVG artwork matching the requested scene using viewBox="0 0 ${width} ${height}". Include <defs> linear/radial gradients, lighting glow, sky/backdrop, midground architecture/nature silhouettes, foreground detail, and harmonious color depth. Never include <script> tags. Return JSON with "title", "description", and "svg".`;

      const response = await runTextWithFallback("gemini-4-hydrogen", (targetModel) =>
        ai.models.generateContent({
          model: targetModel,
          contents: `Create a ${width}x${height} SVG illustration for: ${prompt.trim()}`,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: targetModel === "gemini-3.1-flash-lite" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
            },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                svg: { type: Type.STRING, description: `Complete <svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">...</svg> markup` },
              },
              required: ["title", "description", "svg"],
            },
          },
        })
      );

      const parsed = extractJsonFromModelText<{ title?: string; description?: string; svg?: string }>(response.text);
      if (!parsed.svg || !parsed.svg.trim()) {
        return res.status(502).json({ error: "Model did not return image artwork. Please try again." });
      }

      const cleanSvg = sanitizeSvgMarkup(parsed.svg, aspectRatio);
      const imageUrl = svgToDataUrl(cleanSvg);
      res.json({
        imageUrl,
        title: parsed.title || "Generated Artwork",
        text: parsed.description || prompt.trim(),
      });
    } catch (error: any) {
      console.error("Image generation error:", error);
      sendGeminiError(res, error, "Image generation failed");
    }
  });

  // Free-Tier Video Motion Scene Choreography (Gemini 4 Hydrogen -> Playable WebM Renderer)
  app.post("/api/video", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const {
        prompt,
        aspectRatio = "16:9",
        duration = "4s",
        image,
      } = req.body;
      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "Video prompt is required" });
      }

      const systemInstruction = `You are a motion graphics director for a procedural HTML5 canvas video engine. Convert the user's video scene prompt into structured scene choreography JSON. Pick fitting hex colors for skyTop, skyBottom, groundColor, accentColor; weather from ["snow","stars","aurora","embers","none"]; cameraMotion from ["pan-right","pan-left","zoom-in","float"]; and 3-6 layered visual elements using kind from ["sun","moon","mountains","trees","buildings","water","glow-orb","floating-lanterns","waves"].`;

      const contents: any[] = [];
      if (image && image.data) {
        contents.push({
          inlineData: {
            mimeType: sanitizeMimeType(image.mimeType),
            data: stripDataUrlPrefix(String(image.data)),
          },
        });
      }
      contents.push({
        text: `Design a ${aspectRatio} animated motion scene for: ${prompt.trim()}`,
      });

      const response = await runTextWithFallback("gemini-4-hydrogen", (targetModel) =>
        ai.models.generateContent({
          model: targetModel,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: targetModel === "gemini-3.1-flash-lite" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
            },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                skyTop: { type: Type.STRING },
                skyBottom: { type: Type.STRING },
                groundColor: { type: Type.STRING },
                accentColor: { type: Type.STRING },
                weather: { type: Type.STRING },
                cameraMotion: { type: Type.STRING },
                elements: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      kind: { type: Type.STRING },
                      color: { type: Type.STRING },
                      secondaryColor: { type: Type.STRING },
                      scale: { type: Type.NUMBER },
                      yRatio: { type: Type.NUMBER },
                      count: { type: Type.NUMBER },
                      speed: { type: Type.NUMBER },
                    },
                    required: ["kind", "color"],
                  },
                },
              },
              required: ["title", "summary", "skyTop", "skyBottom", "groundColor", "accentColor", "weather", "cameraMotion", "elements"],
            },
          },
        })
      );

      const rawRecipe = extractJsonFromModelText<Record<string, any>>(response.text);
      const recipe = normalizeMotionSceneRecipe(rawRecipe, duration);
      res.json({
        recipe,
        duration: recipe.targetDurationLabel,
      });
    } catch (error: any) {
      console.error("Video generation error:", error);
      sendGeminiError(res, error, "Video generation failed");
    }
  });

  // Interactive App Building
  app.post("/api/app-gen", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const { prompt, existingHtml } = req.body;
      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "Prompt required" });
      }

      const isEditing = typeof existingHtml === "string" && existingHtml.trim();
      const systemInstruction = isEditing
        ? `You are an expert web developer and AI editor. Modify, refactor, restyle, or add features to the existing HTML application according to the user's edit instructions. You are allowed to edit anything (layout, CSS, JavaScript, HTML structure). Return ONLY valid JSON with keys: "title", "description", and "html" (the complete standalone updated HTML document).`
        : `You are an expert web developer. Generate a complete, interactive, self-contained HTML5 web application using modern vanilla JS and clean dark-mode CSS. Return ONLY valid JSON with keys: "title", "description", and "html" (a complete standalone HTML document with <!doctype html>, inline <style>, interactive DOM UI, and <script>).`;

      const contents = isEditing
        ? `Existing App HTML:\n\`\`\`html\n${existingHtml}\n\`\`\`\n\nEdit Instructions:\n${prompt.trim()}`
        : prompt.trim();

      const response = await runTextWithFallback("gemini-4-hydrogen", (targetModel) =>
        ai.models.generateContent({
          model: targetModel,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: targetModel === "gemini-3.1-flash-lite" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
            },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                html: { type: Type.STRING, description: "Complete standalone interactive HTML5 document" },
              },
              required: ["title", "description", "html"],
            },
          },
        })
      );

      const data = extractJsonFromModelText<{ title?: string; description?: string; html?: string }>(response.text);
      res.json(data);
    } catch (error: any) {
      console.error("App gen error:", error);
      sendGeminiError(res, error, "Failed to build app");
    }
  });

  // Sound Effect & Ambient Synthesis Recipe Generation
  app.post("/api/sound-design", async (req, res) => {
    try {
      if (!ensureApiKey(res)) return;
      const { prompt, duration = "4s" } = req.body;
      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "Sound description prompt is required" });
      }

      const targetSec = parseDurationToSeconds(duration);
      const renderSec = Math.min(30, targetSec);
      const systemInstruction = `You are a Web Audio sound designer. Convert the user's sound effect or ambient audio prompt into structured synthesizer parameters for an audio clip. Design rich harmonic layers with frequencies (40-4000 Hz), attack/decay envelopes, optional pitch glides (endFreq), filtered noise (noiseLevel 0-0.8, noiseFilterHz 120-6500), and LFO modulation (0.1-14 Hz) matching the requested mood.`;

      const response = await runTextWithFallback("gemini-4-hydrogen", (targetModel) =>
        ai.models.generateContent({
          model: targetModel,
          contents: `Design a synthesized sound for: ${prompt.trim()}`,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: targetModel === "gemini-3.1-flash-lite" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
            },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                durationSec: { type: Type.NUMBER },
                masterGain: { type: Type.NUMBER },
                noiseLevel: { type: Type.NUMBER },
                noiseFilterHz: { type: Type.NUMBER },
                lfoHz: { type: Type.NUMBER },
                oscillators: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      freq: { type: Type.NUMBER },
                      endFreq: { type: Type.NUMBER },
                      type: { type: Type.STRING },
                      gain: { type: Type.NUMBER },
                      attackSec: { type: Type.NUMBER },
                      decaySec: { type: Type.NUMBER },
                      delaySec: { type: Type.NUMBER },
                    },
                    required: ["freq", "type", "gain", "attackSec", "decaySec"],
                  },
                },
              },
              required: ["title", "description", "durationSec", "masterGain", "noiseLevel", "noiseFilterHz", "oscillators"],
            },
          },
        })
      );

      const recipe = extractJsonFromModelText<Record<string, any>>(response.text);
      recipe.durationSec = renderSec;
      res.json({ recipe, duration: formatDurationLabel(targetSec) });
    } catch (error: any) {
      console.error("Sound design error:", error);
      sendGeminiError(res, error, "Failed to design sound");
    }
  });

  // Return JSON for Express middleware errors (e.g. body size / JSON syntax)
  app.use("/api", (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = Number(err?.status || err?.statusCode) || 500;
    const message =
      status === 413
        ? "Uploaded file is too large. Please choose a smaller image or audio clip."
        : err?.message || "Request failed. Please try again.";
    res.status(status).json({ error: message });
  });

  // Return JSON 404 for unknown /api routes instead of falling through to SPA HTML
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  // Vite middleware for development or static serving for production
  const isProduction = process.env.NODE_ENV === "production" || process.env.VITEST;
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  }

  const port = process.env.PORT || 3000;
  app.listen(Number(port), "0.0.0.0", () => {
    console.log(`AI Studio Pro server running on http://localhost:${port}`);
  });
}

startServer().catch(console.error);
