 export default async function handler(req, res) {
  // POST மட்டும் அனுமதி
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { message } = req.body || {};

    if (!message || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    // Vercel Environment Variable
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in Vercel."
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },

        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: message.trim()
                }
              ]
            }
          ],

          systemInstruction: {
            parts: [
              {
                text:
                  "You are Vaanam AI, a helpful personal AI assistant. " +
                  "Answer clearly and accurately. " +
                  "You can respond in Tamil or English depending on the user's language."
              }
            ]
          },

          generationConfig: {
            maxOutputTokens: 1000
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error:
          data?.error?.message ||
          "Gemini API request failed."
      });
    }

    const answer =
      data?.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (!answer) {
      return res.status(500).json({
        error: "No response received from Gemini."
      });
    }

    return res.status(200).json({
      reply: answer
    });

  } catch (error) {
    console.error("Vaanam AI Error:", error);

    return res.status(500).json({
      error: "Something went wrong. Please try again."
    });
  }
 }
