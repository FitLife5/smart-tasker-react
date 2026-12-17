import cases from "./ai1-cases.json";
import { callOllamaChat, wrapPromptData } from "../services/aiClient";
import ai1Prompt from "../../Prompts/ai1-system.txt?raw";

const DATE_REGEX = /^$|^\d{4}-\d{2}-\d{2}$/;

export async function runAi1Evaluation() {
  const report = [];
  let passed = 0;

  for (const c of cases) {
    let ok = false;
    let details = "";

    try {
      const data = await callOllamaChat({
        feature: "ai-1-eval",
        messages: [
          { role: "system", content: ai1Prompt },
          { role: "user", content: wrapPromptData("user_text", c.input) },
        ],
        maxOutputTokens: 300,
      });

      const content = data?.message?.content || "";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

      const titleOk =
        typeof parsed.title === "string" && parsed.title.trim().length > 0;
      const deadlineOk =
        typeof parsed.deadline === "string" &&
        DATE_REGEX.test(parsed.deadline.trim());

      ok = titleOk && deadlineOk;
      details = JSON.stringify(parsed);
    } catch (e) {
      ok = false;
      details = e.message;
    }

    if (ok) passed++;
    report.push(`${ok ? "PASS" : "FAIL"} ${c.name} -> ${details}`);
  }

  report.push(`Pass rate: ${passed}/${cases.length}`);
  return report;
}