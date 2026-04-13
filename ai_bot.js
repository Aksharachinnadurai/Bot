const fs = require("fs");
const readline = require("readline");
const fetch = (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));

// ✅ Load dataset
const data = JSON.parse(fs.readFileSync("data.json", "utf-8"));

// ✅ Smart search function
function searchKnowledge(input, data) {
  const words = input.toLowerCase().split(" ");

  return data
    .map(item => {
      const text = (
        item.Defect + " " +
        item["Cause of Defect"] + " " +
        item.Solution
      ).toLowerCase();

      // 🔥 scoring
      let score = 0;

      words.forEach(word => {
        if (text.includes(word)) score += 2;

        // handle small typos
        if (text.includes(word.slice(0, -1))) score += 1;
      });

      return { item, score };
    })
    .filter(entry => entry.score > 0) // remove irrelevant
    .sort((a, b) => b.score - a.score) // highest score first
    .map(entry => entry.item);
}

// ✅ CLI setup
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log("🤖 AI Truck Assistant Ready!");

// ✅ Main logic
rl.on("line", async (input) => {
  try {
    console.log("Thinking... 🤖");

    // 🔍 Step 1: Search dataset
    const matches = searchKnowledge(input, data);

    let context;

    if (matches.length === 0) {
      context = "No relevant data found.";
    } else {
      // ✅ Remove duplicate causes
      const uniqueMatches = [
        ...new Map(matches.map(item => [item["Cause of Defect"], item])).values()
      ];

      // ✅ Build context
      context = uniqueMatches
        .slice(0, 1)
        .map(item => `
Defect: ${item.Defect}
Cause: ${item["Cause of Defect"]}
Solution: ${item.Solution}
`)
        .join("\n");
    }

    // 🧠 Step 2: Build prompt
    const prompt = `
You are a truck diagnostic expert.

Use ONLY the data below.

Relevant Data:
${context}

User Problem:
${input}

Instructions:
- Choose the MOST relevant cause
- Do not combine unrelated causes
- Be precise and concise

Respond ONLY in this format:

Cause:
Solution:
Confidence:
`;

    // 🔎 Debug
    console.log("\n--- DEBUG: PROMPT SENT ---\n");
    console.log(prompt);
    console.log("\n-------------------------\n");

    // 🚀 Step 3: Call Ollama API
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama3",
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.2,
          num_predict: 80
        }
      })
    });

    const result = await response.json();

    // 🔍 Debug full result
    console.log("FULL RESULT:", result);

    // ✅ Handle response properly
    let output;

    if (result.response) {
      output = result.response;
    } else if (result.message && result.message.content) {
      output = result.message.content;
    } else {
      console.log("❌ Unexpected response:", result);
      return;
    }

    // ✅ Final output
    console.log("\n🤖 AI Response:");
    console.log(output);
    console.log("-------------------------\n");

  } catch (err) {
    console.error("❌ Error:", err.message);
  }
});