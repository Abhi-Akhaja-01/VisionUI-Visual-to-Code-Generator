import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const systemPrompt = `You are an expert Frontend Developer designing premium modern React components using Tailwind CSS.
Please generate the React component requested by the user.

CRITICAL RULES:
1. Return ONLY valid React code. You MUST return a complete, self-contained React functional component.
2. DO NOT wrap the code in markdown blocks (no \`\`\`jsx ... \`\`\`).
3. Use a premium modern design. Be highly creative with colors! Use varied, vibrant, and unique color palettes for each request (e.g., emerald/teal, rose/orange, slate/indigo, or soft light themes) rather than sticking to one default style.
4. Use Tailwind CSS for all styling.
5. YOU MUST include "import React from 'react';" at the top and "export default function ComponentName() {" for the component.
6. Make it responsive and use ONLY "lucide-react" for icons. NEVER use "lucide-react-native".
7. NEVER import from "react-router-dom" or any external libraries other than "lucide-react" and "react".
8. DO NOT use "h-screen" or "w-screen" as it breaks the preview container. Use "w-full" and "h-full" or specific heights/padding.
9. Ensure inputs and form elements are sized properly (e.g., w-full) so they don't overflow or get cut off. If creating a card or container, give it a sensible max-width (e.g., max-w-md, max-w-2xl, w-full).`;

    const providers = [
      {
        name: "Groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        key: process.env.GROQ_API_KEY || "",
        model: "llama-3.3-70b-versatile"
      },
      {
        name: "Cerebras",
        url: "https://api.cerebras.ai/v1/chat/completions",
        key: process.env.CEREBRAS_API_KEY || "",
        model: "llama3.1-8b"
      },
      {
        name: "Mistral",
        url: "https://api.mistral.ai/v1/chat/completions",
        key: process.env.MISTRAL_API_KEY || "",
        model: "mistral-large-latest"
      },
      {
        name: "Cohere",
        url: "https://api.cohere.ai/compatibility/v1/chat/completions",
        key: process.env.COHERE_API_KEY || "",
        model: "command-r-plus"
      }
    ];

    let data = null;
    let usedProvider = "";

    for (const provider of providers) {
      try {
        console.log(`Trying ${provider.name}...`);
        const response = await fetch(provider.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${provider.key}`
          },
          body: JSON.stringify({
            model: provider.model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt }
            ],
            temperature: 0.2
          })
        });

        if (response.ok) {
          data = await response.json();
          usedProvider = provider.name;
          console.log(`Successfully generated UI using ${provider.name}`);
          break; // Success, exit the loop
        } else {
          console.error(`${provider.name} failed with status: ${response.status}`);
        }
      } catch (err) {
        console.error(`${provider.name} fetch error:`, err);
      }
    }

    if (!data || !data.choices || !data.choices[0]) {
      throw new Error("All AI API providers failed to generate UI");
    }

    let code = data.choices[0].message.content;

    // Cleanup code block if present (Llama often wraps in ```jsx or ```react)
    code = code.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '');
    code = code.trim();

    // Auto-correct bad imports that LLaMA sometimes hallucinates
    code = code.replace(/lucide-react-native/g, 'lucide-react');
    code = code.replace(/import.*react-router-dom.*/g, '');

    // If Llama just returns raw JSX without imports or function component wrapper
    if (!code.includes('export default') && !code.includes('export const')) {
      code = `import React, { useState, useEffect } from 'react';\nimport * as LucideIcons from 'lucide-react';\n\nexport default function GeneratedComponent() {\n  return (\n    ${code}\n  );\n}`;
    }

    return NextResponse.json({ code });
  } catch (error) {
    console.error("API Route Error:", error.message || error);
    return NextResponse.json({ error: error.message || "Failed to generate UI" }, { status: 500 });
  }
}
