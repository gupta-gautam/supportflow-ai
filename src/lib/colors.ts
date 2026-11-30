import type { Category, Priority, Sentiment, Status } from '../types';

export const CATEGORY_COLORS: Record<Category, string> = {
  Billing: '#7c3aed',
  Technical: '#2563eb',
  Account: '#f59e0b',
  General: '#94a3b8',
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  High: '#ef4444',
  Medium: '#f59e0b',
  Low: '#10b981',
};

export const SENTIMENT_COLORS: Record<Sentiment, string> = {
  Positive: '#10b981',
  Neutral: '#94a3b8',
  Negative: '#ef4444',
};

export const STATUS_COLORS: Record<Status, string> = {
  Open: '#2563eb',
  'In Progress': '#7c3aed',
  Resolved: '#10b981',
  Closed: '#94a3b8',
};
