import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function diagnoseSymptoms(symptoms: string[]) {
  const model = "gemini-3-flash-preview";
  const prompt = `As a medical diagnostic assistant for community health workers in rural Africa, analyze the following symptoms and provide a potential diagnosis, recommended immediate actions, and urgency level. 
  Symptoms: ${symptoms.join(", ")}
  
  Please focus on common illnesses like Malaria, Pneumonia, Diarrhea, and others prevalent in the region. 
  Provide the response in a structured format:
  Diagnosis: [Potential Diagnosis]
  Urgency: [Low/Medium/High/Emergency]
  Actions: [List of immediate actions]
  Explanation: [Brief explanation for the health worker]`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  return response.text;
}

export async function detectMalnutrition(imageBase64: string) {
  const model = "gemini-3-flash-preview";
  const prompt = `Analyze this image of a child for signs of malnutrition (specifically MUAC, edema, or visible wasting). 
  Provide a status (Normal, Moderate Acute Malnutrition - MAM, or Severe Acute Malnutrition - SAM) and a brief analysis of what you see.
  
  Format:
  Status: [Status]
  Analysis: [Brief description of visual indicators]`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: imageBase64.split(",")[1] || imageBase64,
          },
        },
      ],
    },
  });

  return response.text;
}
