// src/app/actions.ts
'use server';

import { generateQuiz, type GenerateQuizOutput } from '@/ai/flows/generate-quiz';

export async function getQuizAction(studentId: number): Promise<GenerateQuizOutput | { error: string }> {
  try {
    const quiz = await generateQuiz({
      studentName: `學生 ${studentId}`,
      currentActivity: '每日簽到 (Daily Check-in)',
    });
    // Add a small delay to simulate network latency and show loading state
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (!quiz || !quiz.questions || quiz.questions.length < 5) {
      console.error('AI returned invalid quiz format:', quiz);
      throw new Error('AI failed to generate a valid quiz.');
    }
    return quiz;
  } catch (error) {
    console.error('Error generating quiz for student', studentId, ':', error);
    return { error: '無法生成測驗，請稍後再試。' };
  }
}
