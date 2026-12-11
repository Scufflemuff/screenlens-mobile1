export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  if (!process.env.APP_ACCESS_CODE || req.headers["x-screenlens-code"] !== process.env.APP_ACCESS_CODE) {
    return res.status(401).json({ error: "Incorrect or missing app access code." });
  }
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: "Server is missing OPENAI_API_KEY." });
  const image = req.body?.image;
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) {
    return res.status(400).json({ error: "Provide a JPEG, PNG or WebP data URL." });
  }
  if (image.length > 4_000_000) return res.status(413).json({ error: "Image too large. Reduce image quality." });

  const instructions = "You are a visual reading and explanation assistant. Read visible content faithfully. If it contains a question, explain the reasoning and provide a concise answer. If it contains answer options, identify the strongest option and explain why. If it is not a question, summarize meaningful visible content. Do not invent unreadable text; state uncertainty. Return ONLY valid JSON with keys detected (boolean), question (string), answer (string), explanation (string). Set detected=false if no meaningful readable content is visible.";
  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions,
        input: [{ role: "user", content: [
          { type: "input_text", text: "Read and analyze this screen image." },
          { type: "input_image", image_url: image, detail: "high" }
        ] }],
        max_output_tokens: 500
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(502).json({ error: data?.error?.message || `AI request failed (${upstream.status}).` });
    const output = (data.output || []).flatMap(item => item.content || [])
      .filter(part => part.type === "output_text").map(part => part.text).join("\n").trim();
    if (!output) return res.status(502).json({ error: "AI returned no readable text." });
    let result;
    try { result = JSON.parse(output.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")); }
    catch { result = { detected: true, question: "AI analysis", answer: output, explanation: "" }; }
    return res.status(200).json({
      detected: result.detected !== false,
      question: String(result.question || ""),
      answer: String(result.answer || ""),
      explanation: String(result.explanation || "")
    });
  } catch {
    return res.status(502).json({ error: "Could not reach the AI service. Check internet access and try again." });
  }
}
