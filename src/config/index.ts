export const APP_CONFIG = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? "ANVESAH",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  tagline: "Find your people. Take the trip.",
  description:
    "Discover travelers going where you're going, build a group, and make the journey together.",
} as const;

export const AI_CONFIG = {
  provider: process.env.AI_PROVIDER ?? "openrouter",
  openrouterBaseUrl: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
  defaultModel: process.env.OPENROUTER_DEFAULT_MODEL ?? "openai/gpt-4o-mini",
  premiumModel: process.env.OPENROUTER_PREMIUM_MODEL ?? "openai/gpt-4o",
  maxTokens: 2048,
  temperature: 0.7,
} as const;

export const PLATFORM_LIMITS = {
  maxTripsPerConsumerUser: 10,
  maxGroupSize: 20,
  maxImagesPerTrip: 10,
  maxMessageLength: 2000,
  maxReviewLength: 1000,
  maxBioLength: 500,
  maxDescriptionLength: 5000,
  paginationDefault: 12,
  paginationMax: 50,
} as const;

export const MATCHING_WEIGHTS = {
  dates: 0.25,
  destination: 0.20,
  budget: 0.15,
  interests: 0.15,
  travelStyle: 0.10,
  activities: 0.05,
  accommodation: 0.05,
  pace: 0.05,
} as const;

export const CONSUMER_TENANT_SLUG = "__consumer__";

export const FEATURE_FLAGS = {
  AI_ASSISTANT: "AI_ASSISTANT",
  AI_ITINERARY: "AI_ITINERARY",
  AI_REVIEW_SUMMARY: "AI_REVIEW_SUMMARY",
  AI_MATCHING: "AI_MATCHING",
  AI_TRIP_COMPARISON: "AI_TRIP_COMPARISON",
  TRIP_BOOST: "TRIP_BOOST",
  WHITE_LABEL: "WHITE_LABEL",
  CUSTOM_DOMAIN: "CUSTOM_DOMAIN",
  ADVANCED_MATCHING: "ADVANCED_MATCHING",
  GROUP_EXPENSES: "GROUP_EXPENSES",
} as const;
