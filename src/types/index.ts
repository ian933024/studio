import type { GenerateQuizOutput } from '@/ai/flows/generate-quiz';

export type StudentStatus = 'pending' | 'completed';

export interface Student {
  id: number;
  status: StudentStatus;
  timestamp?: string;
}

export interface StudentData {
  status: StudentStatus;
  timestamp?: string;
}

export interface Quiz extends GenerateQuizOutput {}
