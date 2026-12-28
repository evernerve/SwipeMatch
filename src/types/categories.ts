import { Timestamp } from 'firebase/firestore';

// Category Types
export type CategoryType = 'hikes' | 'movies' | 'tv' | 'restaurants';

// Category Configuration
export interface CategoryConfig {
  id: CategoryType;
  name: string;
  shortName: string;
  description: string;
  enabled: boolean;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: 'hikes',
    name: 'Hiking Trails',
    shortName: 'Hikes',
    description: 'Discover amazing hiking trails',
    enabled: true
  },
  {
    id: 'movies',
    name: 'Movies',
    shortName: 'Movies',
    description: 'Find movies you\'ll love',
    enabled: true
  },
  {
    id: 'tv',
    name: 'TV Shows',
    shortName: 'TV',
    description: 'Explore TV shows to binge',
    enabled: true
  },
  {
    id: 'restaurants',
    name: 'Restaurants',
    shortName: 'Food',
    description: 'Discover great places to eat',
    enabled: true
  }
];

// Category-Specific Data Interfaces

export interface HikeData {
  lengthKm: number;
  durationHours: number;
  difficulty: 'easy' | 'moderate' | 'difficult';
  elevationGainM: number;
  location: string;
  distanceFromMunichKm: number;
  publicTransportTime?: number;  // minutes
  scenery: string;
  pathType: string;
  specialFeature?: string;
  detailedDescription?: string;
  highlights?: string[];
}

export interface MovieData {
  title: string;
  year: number;
  runtime: number;  // minutes
  genres: string[];
  director: string;
  cast: string[];
  rating: number;  // 0-10 (IMDb/TMDb rating)
  voteCount: number;
  plot: string;
  language: string;
  country: string;
  awards?: string;
  streamingPlatforms?: string[];
  tmdbId: number;
  popularity?: number;
}

export interface TVData {
  title: string;
  startYear: number;
  endYear?: number;
  status: 'ongoing' | 'ended' | 'cancelled';
  seasons: number;
  episodes: number;
  genres: string[];
  creator: string;
  cast: string[];
  rating: number;  // 0-10
  voteCount: number;
  plot: string;
  network: string;
  streamingPlatforms?: string[];
  tmdbId: number;
  popularity?: number;
}

export interface RestaurantData {
  restaurantName: string;
  cuisine: string[];
  priceRange?: '€' | '€€' | '€€€' | '€€€€';
  location: string;
  address: string;
  rating: number;  // 0-5
  reviewCount: number;
  phone?: string;
  website?: string;
  hours?: string;
  specialties: string[];
  dietaryOptions: string[];  // vegetarian, vegan, gluten-free, etc.
  ambiance: string[];  // casual, romantic, family-friendly, etc.
  yelpId?: string;
}

/** Where a picture or the facts come from, shown on the back of the card */
export interface Credit {
  text: string;
  url?: string;
}

// Generic Swipe Item Interface
export interface SwipeItem {
  id: string;
  category: CategoryType;
  name: string;  // Universal field
  image: string;  // Universal field (poster for movies, photo for restaurants), empty for a drawn one
  credits?: Credit[];
  description: string;  // Universal short description
  categoryData: HikeData | MovieData | TVData | RestaurantData;
  createdBy?: string;  // userId of creator (for user contributions)
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Type Guards for categoryData
export function isHikeData(data: any): data is HikeData {
  return data && typeof data === 'object' && 'lengthKm' in data && 'difficulty' in data;
}

export function isMovieData(data: any): data is MovieData {
  return data && typeof data === 'object' && 'runtime' in data && 'director' in data && 'tmdbId' in data;
}

export function isTVData(data: any): data is TVData {
  return data && typeof data === 'object' && 'seasons' in data && 'episodes' in data && 'tmdbId' in data;
}

export function isRestaurantData(data: any): data is RestaurantData {
  return data && typeof data === 'object' && 'cuisine' in data && 'address' in data;
}

// Helper to get category from item
export function getCategoryFromItem(item: SwipeItem): CategoryType {
  return item.category;
}
