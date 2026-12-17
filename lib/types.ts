export type UserRole = "student" | "admin";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
}

export interface AttemptSummary {
  id: string;
  user_id: string;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  score: number | null;
}

export interface ExamOption {
  key: number; // 1..4 original option index
  text: string;
}

export interface ExamQuestion {
  position: number; // 1..150
  stem: string;
  options: ExamOption[];
  selected: number | null;
  marked: boolean;
}

export interface ExamPayload {
  expires_at: string;
  server_now: string;
  questions: ExamQuestion[];
}

export interface ResultTopicRow {
  topic: string;
  total: number;
  correct: number;
}

export interface ResultReviewItem {
  position: number;
  stem: string;
  options: [string, string, string, string];
  selected: number | null;
  correct: number;
  explanation: string | null;
}

export interface ResultPayload {
  score: number;
  total: number;
  pass_percent: number;
  submitted_at: string;
  topics: ResultTopicRow[] | null;
  review: ResultReviewItem[] | null;
}

export interface QuestionRow {
  id: number;
  topic: string;
  stem: string;
  options: [string, string, string, string];
  correct: number;
  explanation: string | null;
  active: boolean;
}
