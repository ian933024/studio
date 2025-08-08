// src/app/actions.ts
'use server';

import { generateQuiz, type GenerateQuizOutput } from '@/ai/flows/generate-quiz';

export async function getQuizAction(studentName: string): Promise<GenerateQuizOutput | { error: string }> {
  try {
    const quiz = await generateQuiz({ studentName });
    
    // Add a small delay to simulate network latency and show loading state
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (!quiz || !quiz.questions || quiz.questions.length < 5) {
      console.error('Invalid quiz format:', quiz);
      throw new Error('Failed to generate a valid quiz.');
    }
    return quiz;
  } catch (error) {
    console.error('Error getting quiz for student', studentName, ':', error);
    return { error: '無法生成測驗，請稍後再試。' };
  }
}
