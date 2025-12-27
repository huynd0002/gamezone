
import { GoogleGenAI, Type } from "@google/genai";
import { Question } from "../types";

/**
 * Generates questions using the Gemini API.
 * Uses gemini-3-flash-preview for basic text task as per guidelines.
 */
export const generateQuestions = async (topic: string, count: number = 5): Promise<Question[]> => {
  // Access process.env.API_KEY directly as per guidelines
  if (!process.env.API_KEY) {
    console.warn("API Key not found. Returning mock data.");
    return getMockQuestions();
  }

  try {
    // Initialize GoogleGenAI with a named parameter as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", // Optimal model for basic text/Q&A tasks
      contents: `Generate ${count} fun, simple multiple-choice trivia questions for young children (ages 4-8) about "${topic}". 
      Provide 3 options for each question. The correct answer must be one of the options.
      Language: Vietnamese.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "The question text in Vietnamese" },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Array of 3 possible answers" 
              },
              correctAnswer: { type: Type.STRING, description: "The correct answer string (must match one of the options)" }
            },
            required: ["text", "options", "correctAnswer"],
            // propertyOrdering is recommended for Type.OBJECT in schemas
            propertyOrdering: ["text", "options", "correctAnswer"]
          }
        }
      }
    });

    // Access .text property directly and trim before parsing
    const jsonStr = response.text?.trim() || '[]';
    const data = JSON.parse(jsonStr);
    
    return data.map((item: any, index: number) => ({
      id: `gemini-${Date.now()}-${index}`,
      text: item.text,
      options: item.options,
      correctAnswer: item.correctAnswer
    }));

  } catch (error) {
    console.error("Error generating questions:", error);
    return getMockQuestions();
  }
};

const getMockQuestions = (): Question[] => [
  { 
    id: 'm1', 
    text: 'Con gà kêu như thế nào?', 
    options: ['Gâu gâu', 'Ò ó o', 'Meo meo'], 
    correctAnswer: 'Ò ó o' 
  },
  { 
    id: 'm2', 
    text: 'Mặt trời mọc ở hướng nào?', 
    options: ['Hướng Tây', 'Hướng Bắc', 'Hướng Đông'], 
    correctAnswer: 'Hướng Đông' 
  },
  { 
    id: 'm3', 
    text: 'Con gì có cái vòi dài?', 
    options: ['Con Hổ', 'Con Voi', 'Con Chuột'], 
    correctAnswer: 'Con Voi' 
  },
  { 
    id: 'm4', 
    text: '1 cộng 1 bằng mấy?', 
    options: ['1', '2', '3'], 
    correctAnswer: '2' 
  },
  { 
    id: 'm5', 
    text: 'Quả chuối có màu gì khi chín?', 
    options: ['Màu Đỏ', 'Màu Tím', 'Màu Vàng'], 
    correctAnswer: 'Màu Vàng' 
  },
];
