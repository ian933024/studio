// src/app/actions.ts
'use server';

import { generateQuiz, type GenerateQuizOutput } from '@/ai/flows/generate-quiz';

const fakeQuiz: GenerateQuizOutput = {
  questions: [
    {
      question: 'What is the capital of France?',
      options: ['Berlin', 'Madrid', 'Paris', 'Rome'],
      correctAnswer: 'Paris',
    },
    {
      question: 'Which planet is known as the Red Planet?',
      options: ['Earth', 'Mars', 'Jupiter', 'Venus'],
      correctAnswer: 'Mars',
    },
    {
      question: 'What is the largest mammal?',
      options: ['Elephant', 'Blue Whale', 'Giraffe', 'Hippo'],
      correctAnswer: 'Blue Whale',
    },
    {
      question: 'What is 2 + 2?',
      options: ['3', '4', '5', '6'],
      correctAnswer: '4',
    },
    {
      question: 'Which of these is a fruit?',
      options: ['Carrot', 'Broccoli', 'Tomato', 'Potato'],
      correctAnswer: 'Tomato',
    },
  ],
};


export async function getQuizAction(studentName: string): Promise<GenerateQuizOutput | { error: string }> {
  try {
    // For testing, we use the fake quiz data.
    // To enable AI-generated quizzes, uncomment the following line and comment out the line below it.
    // const quiz = await generateQuiz({ studentName });
    const quiz = fakeQuiz;
    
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
