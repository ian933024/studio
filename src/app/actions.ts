// src/app/actions.ts
'use server';

import type { GenerateQuizOutput } from '@/ai/flows/generate-quiz';

const mockQuiz: GenerateQuizOutput = {
  questions: [
    {
      question: "What is the capital of France?",
      options: ["Berlin", "Madrid", "Paris", "Rome"],
      correctAnswer: "Paris",
    },
    {
      question: "Which planet is known as the Red Planet?",
      options: ["Earth", "Mars", "Jupiter", "Venus"],
      correctAnswer: "Mars",
    },
    {
      question: "What is the largest mammal?",
      options: ["Elephant", "Blue Whale", "Giraffe", "Great White Shark"],
      correctAnswer: "Blue Whale",
    },
    {
      question: "What is 2 + 2 * 2?",
      options: ["4", "6", "8", "10"],
      correctAnswer: "6",
    },
    {
      question: "Who wrote 'Romeo and Juliet'?",
      options: ["Charles Dickens", "William Shakespeare", "Mark Twain", "Jane Austen"],
      correctAnswer: "William Shakespeare",
    },
  ],
};


export async function getQuizAction(studentName: string): Promise<GenerateQuizOutput | { error: string }> {
  try {
    // Return mock data instead of calling the AI
    const quiz = mockQuiz;
    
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
