// src/ai/flows/generate-quiz.ts
'use server';
/**
 * @fileOverview Generates a dynamic 5-question English quiz relevant to the current time or school activity.
 *
 * - generateQuiz - A function that generates the quiz.
 * - GenerateQuizInput - The input type for the generateQuiz function.
 * - GenerateQuizOutput - The return type for the generateQuiz function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateQuizInputSchema = z.object({
  studentName: z.string().describe('The name of the student taking the quiz.'),
  currentActivity: z
    .string() 
    .optional()   
    .describe('The current school activity or event.'),
});
export type GenerateQuizInput = z.infer<typeof GenerateQuizInputSchema>;

const GenerateQuizOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string().describe('The quiz question.'),
      options: z.array(z.string()).describe('Possible answers for the question.'),
      correctAnswer: z.string().describe('The correct answer to the question.'),
    })
  ).describe('A list of 5 quiz questions with options and correct answers.'),
});
export type GenerateQuizOutput = z.infer<typeof GenerateQuizOutputSchema>;

export async function generateQuiz(input: GenerateQuizInput): Promise<GenerateQuizOutput> {
  return generateQuizFlow(input);
}

const quizPrompt = ai.definePrompt({
  name: 'quizPrompt',
  input: {schema: GenerateQuizInputSchema},
  output: {schema: GenerateQuizOutputSchema},
  prompt: `根據當前時間和學校活動，為學生 { {{studentName}} } 設計一份包含 5 道題目的基礎英語測驗。{ 當前活動是: {{currentActivity}}。} 測驗題目應與學生的日常生活相關， 並且答案是唯一的。

請以JSON格式返回測驗題目，每個題目包含問題、選項和正確答案。
`, // 
})

const generateQuizFlow = ai.defineFlow(
  {
    name: 'generateQuizFlow',
    inputSchema: GenerateQuizInputSchema,
    outputSchema: GenerateQuizOutputSchema,
  },
  async input => {
    const {output} = await quizPrompt(input);
    return output!;
  }
);
