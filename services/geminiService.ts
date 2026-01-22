import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, Benefit, ClarificationRequest } from "../types";

// Removed hardcoded API key fallback as per security guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes the user's raw text to extract profile information.
 */
export const analyzeUserProfile = async (text: string, currentProfile?: UserProfile): Promise<UserProfile & { clarificationNeeded?: ClarificationRequest }> => {
  const modelId = 'gemini-3-flash-preview'; 
  
  const schema = {
    type: Type.OBJECT,
    properties: {
      detectedLanguage: { type: Type.STRING, description: "ISO code (e.g., 'en', 'es', 'hi')" },
      country: { type: Type.STRING },
      region: { type: Type.STRING },
      occupation: { type: Type.STRING },
      gender: { type: Type.STRING },
      financialStatus: { type: Type.STRING },
      ageGroup: { type: Type.STRING },
      techContext: { type: Type.STRING },
      specialConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingCriticalInfo: { type: Type.BOOLEAN },
      clarificationQuestion: { 
        type: Type.OBJECT, 
        nullable: true,
        properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: {type: Type.STRING}, value: {type: Type.STRING} } } },
            fieldToUpdate: { type: Type.STRING }
        }
      }
    },
    required: ["detectedLanguage", "missingCriticalInfo"]
  };

  const prompt = `
    Analyze this user text: "${text}".
    
    Current Saved Profile: 
    ${JSON.stringify(currentProfile || {})}
    
    TASK:
    1. Extract new details.
    2. MERGE with Current Profile. (e.g., "I moved to Delhi" updates Region).
    3. Infer missing fields from context where possible.
    4. If critical info (Country/Occupation) is missing/ambiguous, set 'missingCriticalInfo': true.
    
    Output JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text || '{}');
    
    return {
      rawText: text,
      detectedLanguage: result.detectedLanguage || 'en',
      country: result.country,
      region: result.region,
      occupation: result.occupation,
      gender: result.gender,
      financialStatus: result.financialStatus,
      ageGroup: result.ageGroup,
      techContext: result.techContext,
      specialConditions: result.specialConditions || [],
      clarificationNeeded: result.missingCriticalInfo ? result.clarificationQuestion : undefined
    };

  } catch (error) {
    console.error("Error analyzing profile:", error);
    // Return safe default or existing profile if analysis fails
    return currentProfile ? { ...currentProfile, rawText: text } : {
        rawText: text,
        detectedLanguage: 'en',
        missingInfo: 'error'
    };
  }
};

/**
 * Searches for benefits using Google Search Grounding.
 */
export const findBenefits = async (profile: UserProfile): Promise<Benefit[]> => {
  const modelId = 'gemini-3-flash-preview';

  const userDescription = `
    Language Preference: ${profile.detectedLanguage}
    Country: ${profile.country || 'Global'}
    Region: ${profile.region || 'Unknown'}
    Age/Gender: ${profile.ageGroup || ''} ${profile.gender || ''}
    Status: ${profile.occupation}
    Financial: ${profile.financialStatus}
    Tech: ${profile.techContext}
    Needs: ${profile.specialConditions?.join(', ')}
  `;

  const prompt = `
    Act as a local expert personal assistant.
    
    USER PROFILE:
    ${userDescription}

    TASK:
    Find FREE or SUBSIDIZED benefits for this specific person.
    Think creatively: Government schemes, Private offers (Amazon/Google/Samsung), NGO help, Community support.

    CRITICAL RULES:
    1. **LANGUAGE**: Output all text (titles, descriptions) in the user's detected language (${profile.detectedLanguage}).
    2. **TRUST**: Only include verifiable links. If a link is unstable, provide a Helpline or Address in 'alternateAccess'.
    3. **VARIETY**: Include at least one Private or NGO result if possible.

    Return JSON Array of Benefit objects.
    Each object must have: id, category, providerType, title, description, eligibilityReason, matchConfidence, isVerified, sourceOrganization, officialLink, alternateAccess, country, requirements, applicationSteps.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      },
    });

    const jsonText = response.text || '[]';
    const benefits = JSON.parse(jsonText);
    
    return benefits.map((b: any) => ({
      ...b,
      id: b.id || Math.random().toString(36).substr(2, 9),
      lastChecked: new Date().toLocaleDateString(),
      matchConfidence: ['Highly likely', 'Likely', 'Possible'].includes(b.matchConfidence) ? b.matchConfidence : 'Possible',
      category: b.category || 'Other Support',
      providerType: ['Government', 'Private', 'NGO', 'Community', 'Other'].includes(b.providerType) ? b.providerType : 'Other',
      officialLink: b.officialLink || '',
      alternateAccess: b.alternateAccess || ''
    }));

  } catch (error) {
    console.error("Error finding benefits:", error);
    return [];
  }
};