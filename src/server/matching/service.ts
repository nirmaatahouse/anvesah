import type { Trip, User } from "@prisma/client";
import { MATCHING_WEIGHTS } from "@/config";
import type { MatchScore, MatchSignal } from "@/types";

export function calculateTripMatch(
  trip: Pick<
    Trip,
    | "startDate"
    | "endDate"
    | "destination"
    | "priceMin"
    | "priceMax"
    | "travelStyles"
    | "activities"
    | "accommodation"
    | "paceDescription"
  >,
  user: Pick<
    User,
    | "travelStyles"
    | "interests"
    | "budgetMin"
    | "budgetMax"
    | "accommodationPreference"
    | "pacePreference"
  >,
  userPreferences?: {
    desiredStartDate?: Date;
    desiredEndDate?: Date;
    desiredDestination?: string;
  }
): MatchScore {
  const signals: MatchSignal[] = [];
  let weightedTotal = 0;

  // ─── DATES (25%) ──────────────────────────────────────────────────────────
  let datesScore = 0;
  if (userPreferences?.desiredStartDate && trip.startDate && trip.endDate) {
    const start = trip.startDate.getTime();
    const end = trip.endDate.getTime();
    const desired = userPreferences.desiredStartDate.getTime();
    const desiredEnd = userPreferences.desiredEndDate?.getTime() ?? desired;

    const overlap = Math.min(end, desiredEnd) - Math.max(start, desired);
    const totalRange = Math.max(end, desiredEnd) - Math.min(start, desired);

    if (overlap > 0 && totalRange > 0) {
      datesScore = Math.min(overlap / totalRange, 1);
    }
  } else if (!trip.startDate) {
    datesScore = 0.5; // flexible dates
  }

  signals.push({
    label: "Dates overlap",
    matched: datesScore > 0.5,
    weight: MATCHING_WEIGHTS.dates,
  });
  weightedTotal += datesScore * MATCHING_WEIGHTS.dates;

  // ─── DESTINATION (20%) ────────────────────────────────────────────────────
  let destScore = 0;
  if (
    userPreferences?.desiredDestination &&
    trip.destination.toLowerCase().includes(
      userPreferences.desiredDestination.toLowerCase()
    )
  ) {
    destScore = 1;
  } else if (!userPreferences?.desiredDestination) {
    destScore = 0.5;
  }

  signals.push({
    label: "Destination match",
    matched: destScore === 1,
    weight: MATCHING_WEIGHTS.destination,
  });
  weightedTotal += destScore * MATCHING_WEIGHTS.destination;

  // ─── BUDGET (15%) ─────────────────────────────────────────────────────────
  let budgetScore = 0;
  if (
    user.budgetMin != null &&
    user.budgetMax != null &&
    trip.priceMin != null &&
    trip.priceMax != null
  ) {
    const tripMin = Number(trip.priceMin);
    const tripMax = Number(trip.priceMax);
    const userMin = user.budgetMin;
    const userMax = user.budgetMax;

    const overlap = Math.min(tripMax, userMax) - Math.max(tripMin, userMin);
    const totalRange = Math.max(tripMax, userMax) - Math.min(tripMin, userMin);

    if (overlap > 0 && totalRange > 0) {
      budgetScore = Math.min(overlap / totalRange, 1);
    }
  } else {
    budgetScore = 0.5;
  }

  signals.push({
    label: "Budget matches",
    matched: budgetScore > 0.5,
    weight: MATCHING_WEIGHTS.budget,
  });
  weightedTotal += budgetScore * MATCHING_WEIGHTS.budget;

  // ─── INTERESTS / ACTIVITIES (15%) ─────────────────────────────────────────
  let interestsScore = 0;
  if (user.interests.length > 0 && trip.activities.length > 0) {
    const userInterestsLower = user.interests.map((i) => i.toLowerCase());
    const tripActivitiesLower = trip.activities.map((a) => a.toLowerCase());
    const matches = tripActivitiesLower.filter((a) =>
      userInterestsLower.some((i) => i.includes(a) || a.includes(i))
    );
    interestsScore = matches.length / Math.max(tripActivitiesLower.length, 1);
  }

  signals.push({
    label: "Activities align",
    matched: interestsScore > 0.4,
    weight: MATCHING_WEIGHTS.interests,
  });
  weightedTotal += interestsScore * MATCHING_WEIGHTS.interests;

  // ─── TRAVEL STYLE (10%) ───────────────────────────────────────────────────
  let styleScore = 0;
  if (user.travelStyles.length > 0 && trip.travelStyles.length > 0) {
    const userStylesLower = user.travelStyles.map((s) => s.toLowerCase());
    const tripStylesLower = trip.travelStyles.map((s) => s.toLowerCase());
    const matches = tripStylesLower.filter((s) => userStylesLower.includes(s));
    styleScore = matches.length / Math.max(tripStylesLower.length, 1);
  }

  signals.push({
    label: "Travel style match",
    matched: styleScore > 0.5,
    weight: MATCHING_WEIGHTS.travelStyle,
  });
  weightedTotal += styleScore * MATCHING_WEIGHTS.travelStyle;

  // ─── ACCOMMODATION (5%) ───────────────────────────────────────────────────
  let accommodationScore = 0;
  if (user.accommodationPreference && trip.accommodation.length > 0) {
    const match = trip.accommodation
      .map((a) => a.toLowerCase())
      .includes(user.accommodationPreference.toLowerCase());
    accommodationScore = match ? 1 : 0;
  } else {
    accommodationScore = 0.5;
  }

  weightedTotal += accommodationScore * MATCHING_WEIGHTS.accommodation;

  // ─── PACE (5%) ────────────────────────────────────────────────────────────
  let paceScore = 0;
  if (user.pacePreference && trip.paceDescription) {
    paceScore = trip.paceDescription
      .toLowerCase()
      .includes(user.pacePreference.toLowerCase())
      ? 1
      : 0.3;
  } else {
    paceScore = 0.5;
  }

  weightedTotal += paceScore * MATCHING_WEIGHTS.pace;

  const total = Math.round(weightedTotal * 100);

  return {
    total,
    breakdown: {
      dates: Math.round(datesScore * 100),
      destination: Math.round(destScore * 100),
      budget: Math.round(budgetScore * 100),
      interests: Math.round(interestsScore * 100),
      travelStyle: Math.round(styleScore * 100),
      activities: Math.round(interestsScore * 100),
      accommodation: Math.round(accommodationScore * 100),
      pace: Math.round(paceScore * 100),
    },
    signals,
  };
}

type UserProfile = Pick<User, "travelStyles" | "interests" | "budgetMin" | "budgetMax" | "pacePreference" | "accommodationPreference">;

// Returns 0–100 compatibility between two traveller profiles
export function calculateUserMatch(viewer: UserProfile, member: UserProfile): number {
  let score = 0;

  // Travel style — Jaccard overlap (40 pts)
  if (viewer.travelStyles.length > 0 && member.travelStyles.length > 0) {
    const v = new Set(viewer.travelStyles.map((s) => s.toLowerCase()));
    const m = new Set(member.travelStyles.map((s) => s.toLowerCase()));
    const intersection = [...v].filter((s) => m.has(s)).length;
    const union = new Set([...v, ...m]).size;
    score += (intersection / union) * 40;
  } else {
    score += 20; // both unspecified = neutral
  }

  // Interests — partial substring overlap (30 pts)
  if (viewer.interests.length > 0 && member.interests.length > 0) {
    const v = viewer.interests.map((i) => i.toLowerCase());
    const m = member.interests.map((i) => i.toLowerCase());
    const matched = m.filter((mi) => v.some((vi) => vi.includes(mi) || mi.includes(vi))).length;
    const union = new Set([...v, ...m]).size;
    score += (matched / Math.max(union, 1)) * 30;
  } else {
    score += 15;
  }

  // Budget range overlap (20 pts)
  if (viewer.budgetMin != null && viewer.budgetMax != null && member.budgetMin != null && member.budgetMax != null) {
    const overlap = Math.min(viewer.budgetMax, member.budgetMax) - Math.max(viewer.budgetMin, member.budgetMin);
    const union = Math.max(viewer.budgetMax, member.budgetMax) - Math.min(viewer.budgetMin, member.budgetMin);
    if (overlap > 0 && union > 0) score += (overlap / union) * 20;
  } else {
    score += 10;
  }

  // Pace preference (10 pts)
  if (viewer.pacePreference && member.pacePreference) {
    if (viewer.pacePreference === member.pacePreference) score += 10;
  } else {
    score += 5;
  }

  return Math.round(Math.min(score, 100));
}
