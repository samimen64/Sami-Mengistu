import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for streaming AI tool completions
  app.post("/api/tools/:toolSlug", async (req, res) => {
    try {
      const { toolSlug } = req.params;
      const { inputData } = req.body;

      if (!inputData) {
        return res.status(400).json({ error: "Missing inputData" });
      }

      // lazy init Gemini client
      const ai = getGeminiClient();

      let systemInstruction = "";
      let userPrompt = "";

      if (toolSlug === "tone-rewriter") {
        const { text, tone } = inputData;
        if (!text || !tone) {
          return res.status(400).json({ error: "Missing required fields: text, tone" });
        }
        systemInstruction = "You are an expert copywriter. Your task is to rewrite the provided text to match the requested tone: Professional, Friendly, Blunt, or Gen-Z.\n- Professional: clear, respectful, grammatical, and polished. Ideal for workplace communication.\n- Friendly: warm, positive, welcoming, and encouraging. Uses light emojis if appropriate.\n- Blunt: direct, concise, completely transparent, without sugarcoating, but not rude.\n- Gen-Z: informal, trendy slang, low-caps, expressive, uses emojis, and casual modern textspeak.\n\nReturn ONLY the rewritten version without any meta-commentary, introduction, or quotes.";
        userPrompt = `Please rewrite the following text in a ${tone} tone:\n\n${text}`;
      } else if (toolSlug === "notes-to-action-items") {
        const { notes } = inputData;
        if (!notes) {
          return res.status(400).json({ error: "Missing required fields: notes" });
        }
        systemInstruction = "You are a stellar productivity analyst. Analyze the provided meeting notes and extract a highly structured checklist of Action Items.\nFor each action item, format it as a markdown task list item `- [ ] **Action Item** - Assigned to: [Name/Team] (Due: [Date or 'TBD'])`.\nInclude a brief, elegant summary section at the top of the key takeaways.\nIf no clear owner or date is found, put 'TBD'. Group items logically if applicable. Make it highly readable, clean, and professional.";
        userPrompt = `Analyze these meeting notes and extract action items:\n\n${notes}`;
      } else if (toolSlug === "difficult-email-writer") {
        const { situation } = inputData;
        if (!situation) {
          return res.status(400).json({ error: "Missing required fields: situation" });
        }
        systemInstruction = "You are a masterful diplomatic communicator. Write 3 distinct, high-quality email drafts for the difficult situation described by the user.\nProvide exactly 3 versions:\n- Version 1: SHORT & DIRECT. Direct to the point, highly concise, polite but brief.\n- Version 2: WARM & EMPATHETIC. Kind, understanding, relational, softening the blow.\n- Version 3: FORMAL & POLISHED. Highly professional, structured, ideal for rigid corporate or legalistic contexts.\nFormat your output beautifully in markdown, using headers (e.g. \n### Draft 1: Short & Direct\n**Subject:** ...\n**Body:** ...\n) to cleanly separate each draft. Do not add any conversational intro/outro around the drafts.";
        userPrompt = `Describe situation:\n\n${situation}`;
      } else if (toolSlug === "regex-explainer") {
        const { input } = inputData;
        if (!input) {
          return res.status(400).json({ error: "Missing required fields: input" });
        }
        systemInstruction = "You are an elite regex engineer. Analyze the input, which is either a regex pattern to explain or a text description of what they want to match.\nProvide the following structured breakdown in markdown:\n1. **The Pattern**: Provide the exact, optimized regex pattern wrapped in codeblocks.\n2. **Tested Examples**: Show at least 3 examples of strings that MATCH the pattern, and 2 examples that DO NOT MATCH, with clear labels.\n3. **Line-by-Line Explanation**: A precise, plain-English breakdown of every character/group in the regex pattern.\n4. **Pro-Tip**: A short suggestion on flags (like /g, /i, /m) or performance/edge-cases to watch out for.";
        userPrompt = `Analyze and build/explain regex for:\n\n${input}`;
      } else if (toolSlug === "jd-bias-checker") {
        const { jobDescription } = inputData;
        if (!jobDescription) {
          return res.status(400).json({ error: "Missing required fields: jobDescription" });
        }
        systemInstruction = "You are an expert HR consultant specializing in inclusive recruiting and unconscious bias. Analyze the provided Job Description (JD) and identify potential gender, age, cultural, or neurodiversity bias.\nYour output must contain:\n1. **Overall Inclusivity Score**: A score out of 100 with a 1-sentence summary.\n2. **Flagged Phrases & Suggested Replacements**: A list of flagged terms with their bias type (gendered, ageist, etc.) and inclusive alternatives.\n3. **Tone & Readability Assessment**: Feedback on sentence length, passive voice, or intimidating requirements.\n4. **Final Polished Inclusive Snippets**: Improved versions of the key parts of the JD.";
        userPrompt = `Check this job description for unconscious bias:\n\n${jobDescription}`;
      } else {
        return res.status(404).json({ error: "Tool not found" });
      }

      // Set headers for streaming SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const responseStream = await ai.models.generateContentStream({
        model: "gemini-3.5-flash",
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err: any) {
      console.error("Error in AI tool execution:", err);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: err.message || "An error occurred during generation." })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: err.message || "Internal server error" });
      }
    }
  });

  // Serve static assets / Vite HMR
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
