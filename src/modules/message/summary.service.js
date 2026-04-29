const ollamaUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434/api/chat";
const ollamaModel = process.env.OLLAMA_MODEL || "gemma3:1b";

export const summarizeChat = async (messages) => {
  const chatTranscript = messages.map((message) => {
    const user = message.senderId?.name || "Unknown";
    const text = String(message.text ?? "").trim();
    return `${user}: ${text}`;
  }).join("\n");

  const prompt = `
Summarize the following chat conversation into a concise paragraph.
Focus on the main topics discussed and any decisions made.

Conversation:
${chatTranscript}

Summary:
`;

  try {
    const response = await fetch(ollamaUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: ollamaModel,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that summarizes chat conversations clearly and concisely.",
          },
          { role: "user", content: prompt },
        ],
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Ollama Error:", response.status, errorText);
      return {
        ok: false,
        summary: "Could not generate summary at this time.",
        errorCode: "ollama_request_failed",
        detail: `HTTP ${response.status}: ${errorText}`,
      };
    }

    const data = await response.json();
    const content = data?.message?.content;
    const summary = String(content || "").trim();
    if (!summary) {
      return {
        ok: false,
        summary: "Could not generate summary at this time.",
        errorCode: "empty_ollama_response",
        detail: "Ollama returned an empty summary",
      };
    }

    return {
      ok: true,
      summary,
    };
  } catch (error) {
    console.error("Ollama Error:", error);
    return {
      ok: false,
      summary: "Could not generate summary at this time.",
      errorCode: "ollama_runtime_error",
      detail: error?.message || "Unexpected Ollama runtime error",
    };
  }
};
