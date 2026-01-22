export enum ScreenName {
  SPLASH = 'SPLASH',
  ONBOARDING = 'ONBOARDING',
  INPUT = 'INPUT',
  PROCESSING = 'PROCESSING',
  CLARIFICATION = 'CLARIFICATION',
  RESULTS = 'RESULTS',
  DETAILS = 'DETAILS',
  INELIGIBLE_DETAILS = 'INELIGIBLE_DETAILS',
  SAVE_SUCCESS = 'SAVE_SUCCESS',
  SAVED = 'SAVED',
  HISTORY = 'HISTORY',
  PROFILE = 'PROFILE'
}

export interface UserProfile {
  rawText: string;
  detectedLanguage: string;
  country?: string;
  region?: string;
  gender?: string; // New field
  occupation?: string; 
  financialStatus?: string; 
  ageGroup?: string;
  techContext?: string; 
  specialConditions?: string[]; 
  missingInfo?: string; 
}

export interface Benefit {
  id: string;
  category: string;
  providerType: 'Government' | 'Private' | 'NGO' | 'Community' | 'Other';
  title: string;
  description: string;
  eligibilityReason: string;
  matchConfidence: 'Highly likely' | 'Likely' | 'Possible';
  isVerified: boolean;
  sourceOrganization: string;
  officialLink: string;
  alternateAccess?: string;
  country: string;
  requirements: string[];
  applicationSteps: string[];
  lastChecked?: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  query: string;
  benefits: Benefit[];
}

export interface ClarificationRequest {
  question: string;
  options: { label: string; value: string }[];
  fieldToUpdate: keyof UserProfile;
}