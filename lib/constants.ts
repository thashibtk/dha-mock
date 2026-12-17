export const EXAM_QUESTION_COUNT = 150;
export const EXAM_DURATION_MINUTES = 180;
export const DEFAULT_PASS_PERCENT = 50;
export const WARNING_THRESHOLD_SECONDS = 5 * 60;

export const EXAM_TOPICS = [
  "Hematology",
  "Clinical Biochemistry",
  "Microbiology",
  "Blood Bank",
  "Immunology and Serology",
  "Safety and Quality Control",
  "Urinalysis and Body Fluids",
  "Parasitology",
] as const;

export type ExamTopic = (typeof EXAM_TOPICS)[number];
