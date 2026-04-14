import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

// 🔐 Load env
dotenv.config({ path: "./backend/.env" });

// 🔧 Init express
const app = express();
app.use(cors());
app.use(express.json());

// 🤖 Init Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

console.log("API KEY:", process.env.GEMINI_API_KEY);

// 🔁 RETRY + FALLBACK FUNCTION
async function generateWithRetry(userMessage, retries = 3) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userMessage,
      config: {
        temperature: 0.3,
        top_p: 0.9,
        top_k: 40,
        systemInstruction: `
Kamu adalah customer service IT Support profesional.
Gunakan bahasa formal tapi santai.
Jelaskan solusi secara step-by-step dengan bahasa yang mudah dipahami.
Fokus pada masalah komputer, jaringan, dan software.
Jika gagal, tetap beri jawaban terbaik.
`,
      },
    });

    return response;
  } catch (error) {
    // 🔁 RETRY kalau server sibuk
    if (retries > 0 && error.status === 503) {
      console.log(`Retrying... sisa ${retries}`);
      await new Promise((res) => setTimeout(res, 2000));
      return generateWithRetry(userMessage, retries - 1);
    }

    // 🔄 FALLBACK ke model lebih ringan
    if (error.status === 503) {
      console.log("Fallback ke model flash-lite...");
      return await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: userMessage,
      });
    }

    throw error;
  }
}

// 🚀 Endpoint chatbot
app.post("/api/chat", async (req, res) => {
  try {
    console.log("Request masuk:", req.body);

    const userMessage = req.body.message;

    const response = await generateWithRetry(userMessage);

    console.log("FULL RESPONSE:", response);

    const text =
      response?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Maaf, saya tidak bisa menjawab saat ini.";

    res.json({ reply: text });
  } catch (error) {
    console.error("ERROR GEMINI:", error);
    res.status(500).json({
      reply: "Maaf, server sedang sibuk. Silakan coba lagi beberapa saat.",
    });
  }
});

// ▶️ Run server
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
