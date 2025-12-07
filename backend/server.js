import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = "YOUR_API_KEY";

app.post("/summarize", async (req, res) => {
  try {
    const { text } = req.body;

    const prompt = `
Summarize the following text into:

1. Short Summary
2. Key Points
3. Exam Mode Summary (very crisp bullets)

Text:
${text}
`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }]
      })
    });

    const data = await response.json();
    console.log("Groq Response:", data);

    res.json({
      output: data?.choices?.[0]?.message?.content || "Error"
    });

  } catch (err) {
    console.error("SERVER ERROR:", err);
    res.json({ output: "Backend Failure" });
  }
});

app.listen(5000, () => console.log("Groq backend running on port 5000"));
