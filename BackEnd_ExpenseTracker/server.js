import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.post("/extract-expense", async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: "No text provided" });
  }

  try {
    // Get today's date in YYYY-MM-DD
    const today = new Date().toISOString().split("T")[0];

    const prompt = `
Today's date is ${today}.

Extract expense details from this sentence:

"${text}"

Return ONLY valid JSON in this format:
{
  "title": string,
  "amount": number,
  "category": "Food | Travel | Shopping | Bills | Other",
  "paymentMethod": "Cash | UPI | Card | Other",
  "date": string (YYYY-MM-DD format)
}

If the user says "today" or "yesterday", calculate correctly based on today's date.
Do NOT return timestamp. Only return date in YYYY-MM-DD format.
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
    });

    const content = response.text;

    // Remove markdown if Gemini wraps JSON in ```json
    const cleaned = content.replace(/```json|```/g, "").trim();

    const parsed = JSON.parse(cleaned);

    // Convert YYYY-MM-DD to timestamp
    parsed.date = new Date(parsed.date).getTime();

    res.json(parsed);
  } catch (error) {
    console.error("Gemini extraction error:", error);
    res.status(500).json({ error: "Extraction failed" });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
