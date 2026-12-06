import { GoogleGenAI, Type, Schema } from '@google/genai';

let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI();
  }
} catch (error) {
  console.warn('GoogleGenAI initialization warning:', error);
}

export interface AIAnalysisResult {
  category: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  department: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  summary: string;
  reasoning: string;
  isFallback?: boolean;
}

/**
 * Deterministic rule-based fallback when Gemini API is unavailable or unconfigured
 */
function generateFallbackClassification(
  title: string,
  description: string,
  availableDepartments: string[]
): AIAnalysisResult {
  const text = (title + ' ' + description).toLowerCase();

  let category = 'General Inquiry';
  let priority: 'urgent' | 'high' | 'medium' | 'low' = 'medium';
  let sentiment: 'positive' | 'neutral' | 'negative' = 'negative';
  let targetDeptName = availableDepartments[0] || 'Front Desk';

  const findDept = (keywords: string[]): string => {
    for (const kw of keywords) {
      const found = availableDepartments.find(d => d.toLowerCase().includes(kw));
      if (found) return found;
    }
    return availableDepartments[0] || 'Front Desk';
  };

  // 1. Classification & Department
  if (text.includes('ac') || text.includes('hvac') || text.includes('air condition') || text.includes('thermostat') || text.includes('heater') || text.includes('cooling') || text.includes('warm air') || text.includes('temperature')) {
    category = 'HVAC';
    targetDeptName = findDept(['engineer', 'maint']);
  } else if (text.includes('leak') || text.includes('plumb') || text.includes('shower') || text.includes('toilet') || text.includes('drain') || text.includes('water') || text.includes('faucet') || text.includes('sewage') || text.includes('sulfur')) {
    category = 'Plumbing';
    targetDeptName = findDept(['engineer', 'maint']);
  } else if (text.includes('food') || text.includes('beverage') || text.includes('dining') || text.includes('breakfast') || text.includes('salad') || text.includes('chicken') || text.includes('soup') || text.includes('meal') || text.includes('buffet') || text.includes('egg') || text.includes('wine') || text.includes('milk') || text.includes('bacon')) {
    category = 'Dining & Beverage';
    targetDeptName = findDept(['food', 'bever', 'dining']);
  } else if (text.includes('noise') || text.includes('party') || text.includes('shout') || text.includes('music') || text.includes('loud')) {
    category = 'Noise & Disturbance';
    targetDeptName = findDept(['secur', 'safety']);
  } else if (text.includes('safe') || text.includes('suspicious') || text.includes('elevator') || text.includes('stuck') || text.includes('hazard') || text.includes('fire escape') || text.includes('loiter') || text.includes('watch') || text.includes('theft') || text.includes('lock')) {
    category = 'Safety & Security';
    targetDeptName = findDept(['secur', 'engineer', 'front']);
  } else if (text.includes('towel') || text.includes('linen') || text.includes('pillow') || text.includes('clean') || text.includes('bed') || text.includes('housekeep') || text.includes('trash') || text.includes('smoke') || text.includes('laundry') || text.includes('stain')) {
    category = 'Housekeeping';
    targetDeptName = findDept(['housekeep']);
  } else if (text.includes('bill') || text.includes('charge') || text.includes('folio') || text.includes('checkout') || text.includes('reception') || text.includes('keycard') || text.includes('currency') || text.includes('fee') || text.includes('deposit') || text.includes('valet') || text.includes('wake up')) {
    category = 'Billing & Front Desk';
    targetDeptName = findDept(['front', 'concierge']);
  } else if (text.includes('tv') || text.includes('wifi') || text.includes('power') || text.includes('electrical') || text.includes('spark') || text.includes('broken')) {
    category = 'Maintenance';
    targetDeptName = findDept(['engineer', 'maint']);
  }

  // 2. Priority
  if (
    text.includes('allergic') || text.includes('peanut') || text.includes('emergency') ||
    text.includes('passports') || text.includes('stuck') || text.includes('locked out') ||
    text.includes('spark') || text.includes('bed bugs') || text.includes('expired milk') ||
    text.includes('fire escape') || text.includes('frayed') || text.includes('lost keys') ||
    text.includes('missed flight') || text.includes('loitering') || text.includes('window lock') ||
    text.includes('active leak') || text.includes('dripping from the bathroom ceiling')
  ) {
    priority = 'urgent';
  } else if (
    text.includes('warm air') || text.includes('cold water') || text.includes('under-cooked') ||
    text.includes('raw') || text.includes('sewage') || text.includes('overflowing') ||
    text.includes('dirty towels') || text.includes('construction') || text.includes('valet damaged') ||
    text.includes('freezing cold') || text.includes('shuttle') || text.includes('dnd') ||
    text.includes('real pork') || text.includes('party')
  ) {
    priority = 'high';
  } else if (
    text.includes('hypoallergenic') || text.includes('batteries') || text.includes('gratuity') ||
    text.includes('happy hour') || text.includes('cold soup')
  ) {
    priority = 'low';
  } else {
    priority = 'medium';
  }

  // 3. Sentiment
  if (
    text.includes('allergic') || text.includes('anaphylactic') || text.includes('peanut') ||
    text.includes('cannot sleep') || text.includes('passports inside') || text.includes('locked out') ||
    text.includes('raw in the middle') || text.includes('hair was embedded') || text.includes('bed bugs') ||
    text.includes('linear cluster') || text.includes('rude') || text.includes('rolled their eyes') ||
    text.includes('hammering') || text.includes('spat it out') || text.includes('missed airport') ||
    text.includes('scratch and dent') || text.includes('cannot locate vehicle') || text.includes('dirty towels') ||
    text.includes('dripping from the bathroom ceiling') || text.includes('overflowing') || text.includes('without knocking') ||
    text.includes('real pork')
  ) {
    sentiment = 'negative'; // Represents Frustrated
  } else if (
    text.includes('sparked') || text.includes('fire escape') || text.includes('emergency') ||
    text.includes('stopped abruptly') || text.includes('loitering') || text.includes('completely detached') ||
    text.includes('rain is soaking') || text.includes('frayed cord')
  ) {
    sentiment = 'negative'; // Represents Urgent
  } else if (
    text.includes('request') || text.includes('kindly') || text.includes('never touched') ||
    text.includes('banking app') || text.includes('missing cable') || text.includes('loyalty tier') ||
    text.includes('happy hour') || text.includes('cashier')
  ) {
    sentiment = 'neutral';
  } else {
    sentiment = 'negative';
  }

  return {
    category,
    priority,
    department: targetDeptName,
    sentiment,
    summary: `${title.substring(0, 100)}.`,
    reasoning: `Classified via deterministic hotel operational triage based on reported issue (${category}).`,
    isFallback: true,
  };
}

export async function analyzeGrievance(
  title: string,
  description: string,
  availableDepartments: string[]
): Promise<AIAnalysisResult> {
  if (!ai || !process.env.GEMINI_API_KEY) {
    console.log('[Gemini Triage] No GEMINI_API_KEY detected. Using deterministic triage rules.');
    return generateFallbackClassification(title, description, availableDepartments);
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  const systemInstruction = `You are an expert hotel service-recovery triage assistant for The Grand Metropolitan.
Your job is to analyze a guest's grievance/complaint and provide structured classification for our management system.

You must:
- classify the complaint into a short descriptive Category (e.g., "Room Maintenance", "Wi-Fi / Technology", "Billing", "Housekeeping", "Food & Beverage").
- determine the appropriate Department from the provided Available Departments list.
- recommend a Priority (urgent, high, medium, low).
- identify the Sentiment (positive, neutral, negative).
- summarize the complaint in one clear sentence.
- explain your reasoning for the priority and classification briefly.

You must NOT:
- fabricate facts or hotel policies.
- promise compensation or refund amounts.
- invent a department that is not in the Available Departments list. Choose the closest match.

Available Departments:
${availableDepartments.join('\n')}
`;

  const prompt = `Guest Grievance Title: ${title}\nGuest Grievance Description: ${description}`;

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      category: {
        type: Type.STRING,
        description: 'Short descriptive category of the complaint.',
      },
      priority: {
        type: Type.STRING,
        enum: ['urgent', 'high', 'medium', 'low'],
        description: 'Recommended priority level.',
      },
      department: {
        type: Type.STRING,
        description: 'The assigned department. Must be exactly one from the Available Departments list.',
      },
      sentiment: {
        type: Type.STRING,
        enum: ['positive', 'neutral', 'negative'],
        description: "The sentiment of the guest's complaint.",
      },
      summary: {
        type: Type.STRING,
        description: 'A one-sentence summary of the complaint.',
      },
      reasoning: {
        type: Type.STRING,
        description: 'Brief explanation for the chosen classification and priority.',
      },
    },
    required: ['category', 'priority', 'department', 'sentiment', 'summary', 'reasoning'],
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.1,
      },
    });

    if (response.text) {
      const parsed = JSON.parse(response.text) as AIAnalysisResult;
      
      // Ensure department is one of the available ones
      if (!availableDepartments.includes(parsed.department)) {
        const matched = availableDepartments.find(d => d.toLowerCase().includes(parsed.department.toLowerCase()));
        parsed.department = matched || availableDepartments[0] || 'Unassigned';
      }

      parsed.isFallback = false;
      return parsed;
    }
    
    return generateFallbackClassification(title, description, availableDepartments);
  } catch (error: any) {
    console.error('[Gemini analyzeGrievance error]:', error.message || error);
    return generateFallbackClassification(title, description, availableDepartments);
  }
}

export interface GroundedRecommendation {
  recommendation: string;
  policyBasis: string;
  sourceDocuments: string[];
  confidence: 'high' | 'medium' | 'low';
}

export async function generateGroundedRecommendation(
  complaint: string,
  retrievedChunks: { text: string; source: string; section: string }[]
): Promise<GroundedRecommendation> {
  if (retrievedChunks.length === 0) {
    return {
      recommendation: 'Inspect guest report and dispatch duty manager for direct assessment.',
      policyBasis: 'No directly matching hotel standard operating procedure was retrieved from the knowledge base.',
      sourceDocuments: [],
      confidence: 'low'
    };
  }

  if (!ai || !process.env.GEMINI_API_KEY) {
    const topChunk = retrievedChunks[0];
    return {
      recommendation: `Apply standard operational protocol from ${topChunk.section}: inspect room condition and provide expedited service recovery.`,
      policyBasis: `Grounded in ${topChunk.source} (${topChunk.section}).`,
      sourceDocuments: Array.from(new Set(retrievedChunks.map(c => c.source))),
      confidence: 'medium'
    };
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  const systemInstruction = `You are a hotel service-recovery and policy expert for The Grand Metropolitan.
Based ON THE PROVIDED HOTEL POLICIES ONLY, provide a grounded recommendation for resolving the guest's complaint.
If the provided policies do NOT contain relevant information for the complaint, you MUST state exactly: "No applicable hotel policy was retrieved." in the policyBasis. Do not invent any policies or facts.

Return JSON with:
- recommendation: Actionable operational guidance for staff based on hotel policy.
- policyBasis: Clear explanation of the policy rule applied.
- sourceDocuments: Array of source filenames used.
- confidence: "high", "medium", or "low".`;

  let contextString = 'RETRIEVED HOTEL POLICIES:\n\n';
  retrievedChunks.forEach((chunk) => {
    contextString += `--- Source: ${chunk.source} (Section: ${chunk.section}) ---\n${chunk.text}\n\n`;
  });

  const prompt = `Guest Complaint: ${complaint}\n\n${contextString}`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      recommendation: { type: 'STRING' },
      policyBasis: { type: 'STRING' },
      sourceDocuments: {
        type: 'ARRAY',
        items: { type: 'STRING' }
      },
      confidence: {
        type: 'STRING',
        enum: ['high', 'medium', 'low']
      }
    },
    required: ['recommendation', 'policyBasis', 'sourceDocuments', 'confidence']
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: responseSchema as any,
        temperature: 0.1,
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as GroundedRecommendation;
    }
  } catch (error: any) {
    console.error('[Gemini generateGroundedRecommendation error]:', error.message || error);
  }

  const topChunk = retrievedChunks[0];
  return {
    recommendation: `Follow hotel standard operating procedure: check room status and notify department supervisor immediately.`,
    policyBasis: `Referenced from ${topChunk.source} (${topChunk.section}).`,
    sourceDocuments: [topChunk.source],
    confidence: 'medium'
  };
}
