import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'editor' | 'client';
export type AccountStatus = 'active' | 'inactive' | 'suspended';
export type CoverPreset =
  | 'tidal'
  | 'glacier'
  | 'amber'
  | 'sakura'
  | 'midnight'
  | 'aurora'
  | 'prismatic';
export type SampleMediaType = 'video' | 'image' | 'link';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type DashboardTab = 'editors' | 'clients' | 'chats' | 'search';

export interface Profile {
  id: string;
  userId: string;
  role: UserRole;
  fullName: string;
  editingSoftware: string;
  experience: string;
  photoUrl: string;
  videoNeed: string;
  coverPreset: CoverPreset;
  portfolioCount: number;
  primaryReelTitle: string;
  primaryReelUrl: string;
  accountStatus: AccountStatus;
  isPublished: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserPrivate {
  userId: string;
  email: string;
  contactNumber: string;
  role: UserRole;
  fullName: string;
  accountStatus: AccountStatus;
  totalLoginDays: number;
  lastLoginDateKey: string;
  lastLoginAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PortfolioSample {
  id: string;
  editorId: string;
  title: string;
  url: string;
  mediaType: SampleMediaType;
  createdAt: Timestamp | null;
}

export interface Conversation {
  id: string;
  participantIds: [string, string];
  editorId: string;
  clientId: string;
  participantAName: string;
  participantBName: string;
  participantARole: UserRole;
  participantBRole: UserRole;
  lastMessage: string;
  lastMessageAt: Timestamp | null;
  createdAt: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: Timestamp | null;
}

export interface AdminUserRow {
  userId: string;
  fullName: string;
  email: string;
  contactNumber: string;
  role: UserRole;
  photoUrl: string;
  coverPreset: CoverPreset;
  editingSoftware: string;
  experience: string;
  videoNeed: string;
  accountStatus: AccountStatus;
  effectiveStatus: AccountStatus;
  isPublished: boolean;
  totalLoginDays: number;
  lastLoginAt: Date | null;
  createdAt: Date | null;
  daysSinceLastLogin: number | null;
}

export interface AdminStats {
  totalUsers: number;
  totalEditors: number;
  totalClients: number;
  activeUsers: number;
  inactiveUsers: number;
  recentRegistrations: number;
  recentLogins: number;
}

export type AppRoute =
  | { name: 'dashboard' }
  | { name: 'profile'; profileId: string }
  | { name: 'messages'; otherProfile: Profile }
  | { name: 'admin' };
