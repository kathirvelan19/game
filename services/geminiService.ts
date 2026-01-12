import { GoogleGenAI } from "@google/genai";
import { GameState } from "../types";

const GEMINI_MODEL = 'gemini-3-flash-preview';

export const geminiService = {
  async mergeClues(secretWord: string, clues: string[]): Promise<string> {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `The secret word is "${secretWord}". My teammates have given these individual clues: "${clues.join(', ')}".
    Combine these clues into a single, evocative, and slightly ambiguous clue (a short phrase or 1-3 words) that would guide someone to guess "${secretWord}" without directly revealing it. The merged clue should capture the essence of the individual clues.
    Example:
    Secret Word: "Ocean"
    Individual Clues: "blue", "water", "deep"
    Merged Clue: "Vast Blue Depths"

    Now, generate the merged clue for the given secret word and clues:
    `;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: "You are a creative wordsmith, merging multiple concise clues into a single, evocative, and slightly ambiguous clue that guides a guesser towards a secret word without directly revealing it. The merged clue should be a short phrase or one to three words.",
          temperature: 0.7,
          maxOutputTokens: 50,
        },
      });

      const mergedClue = response.text?.trim();
      if (!mergedClue) {
        throw new Error("Gemini API returned an empty or invalid merged clue.");
      }
      return mergedClue;
    } catch (error) {
      console.error("Error merging clues with Gemini API:", error);
      throw new Error(`Failed to generate merged clue: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  async evaluateGuess(secretWord: string, guess: string): Promise<boolean> {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `The secret word is "${secretWord}". The player's guess is "${guess}".
    Determine if the guess is essentially correct, ignoring minor pluralization or tense differences, and slight variations in wording that convey the same core meaning.
    Respond with ONLY "true" or "false".

    Examples:
    Secret: "apple", Guess: "apples" -> true
    Secret: "river", Guess: "rivers" -> true
    Secret: "forest", Guess: "a forest" -> true
    Secret: "computer", Guess: "computers" -> true
    Secret: "car", Guess: "vehicle" -> false
    Secret: "sun", Guess: "moon" -> false
    Secret: "mountain", Guess: "mountains" -> true
    `;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: "You are a strict guess evaluator. Your only output should be 'true' or 'false'.",
          temperature: 0, // Deterministic response
          maxOutputTokens: 10,
        },
      });

      const result = response.text?.trim().toLowerCase();
      return result === 'true';
    } catch (error) {
      console.error("Error evaluating guess with Gemini API:", error);
      throw new Error(`Failed to evaluate guess: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
};
