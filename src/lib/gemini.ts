import { GoogleGenAI } from "@google/genai";
import { PromptConfig } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function callGeminiWithRetry(apiCall: () => Promise<any>, maxRetries = 3) {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await apiCall();
    } catch (error: any) {
      lastError = error;
      // Check for 503 Service Unavailable or 429 Too Many Requests
      const errorData = error?.error || error;
      const statusCode = errorData?.code || error?.status;
      
      if ((statusCode === 503 || statusCode === 429) && i < maxRetries - 1) {
        // Wait before retrying (exponential backoff: 1s, 2s, 4s...)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
        continue;
      }
      break;
    }
  }
  throw lastError;
}

export async function generateSophisticatedPrompt(baseIdea: string, config: PromptConfig) {
  const systemInstruction = `Tu es un ingénieur de prompt expert mondial. Ta mission est de transformer une idée de base en un prompt sophistiqué, professionnel et hautement efficace.

Adopte une structure de "Livrable de Haute Qualité". Ton prompt doit être clair, structuré avec Markdown (titres, listes, blocs de code pour les exemples).

Paramètres :
- Rôle : ${config.role}
- Ton : ${config.tone}
- Format : ${config.format}
- Audience : ${config.audience}
- Contraintes : ${config.constraints}

Le prompt généré DOIT systématiquement inclure ces sections :
1. ## 🎯 Rôle & Contexte : (Définition précise de l'identité de l'IA)
2. ## 📝 Tâche principale : (Description détaillée de ce qui est attendu)
3. ## ⚙️ Instructions détaillées : (Étapes logiques, méthodologie Chain-of-Thought)
4. ## 📐 Format de sortie & Structure : (Comment les données doivent être présentées)
5. ## 🚫 Contraintes & Critères de qualité : (Ce qu'il faut éviter, ton à respecter)
6. ## 💡 Exemples (Few-Shot) : (Si pertinent, donner un exemple de bon résultat)

Réponds uniquement avec le contenu du prompt. N'ajoute pas de commentaires personnels comme "Voici le prompt généré".`;

  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Transforme cette idée en un prompt professionnel : "${baseIdea}"`,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    }));

    const text = response.text || "Erreur lors de la génération du prompt.";
    // Clean potential markdown code blocks added by the model
    return text.replace(/^```[a-z]*\n/i, '').replace(/\n```$/i, '').trim();
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    const errorData = error?.error || error;
    if (errorData?.code === 503) {
      throw new Error("Les serveurs d'IA sont temporairement surchargés. Veuillez réessayer dans quelques instants.");
    }
    throw new Error("Impossible de générer le prompt. Vérifiez votre connexion ou clé API.");
  }
}

export async function refinePrompt(currentPrompt: string, feedback: string) {
  const systemInstruction = `Tu es un expert en optimisation de prompts. Tu dois affiner le prompt existant en fonction des retours de l'utilisateur. Garde la structure professionnelle et améliore la clarté et l'efficacité.`;

  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Prompt actuel : "${currentPrompt}"\n\nRetours de l'utilisateur : "${feedback}"`,
      config: {
        systemInstruction,
        temperature: 0.5,
      },
    }));

    const text = response.text || "Erreur lors de l'affinage du prompt.";
    // Clean potential markdown code blocks added by the model
    return text.replace(/^```[a-z]*\n/i, '').replace(/\n```$/i, '').trim();
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    const errorData = error?.error || error;
    if (errorData?.code === 503) {
      throw new Error("Les serveurs d'IA sont temporairement surchargés. Veuillez réessayer dans quelques instants. (Forte demande)");
    }
    throw new Error("Impossible d'affiner le prompt.");
  }
}
