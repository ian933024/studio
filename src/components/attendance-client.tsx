'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Download, Loader2, BookUser, Check, X, RotateCcw } from 'lucide-react';
import type { Student, Quiz, StudentData } from '@/types/index';
import { getQuizAction } from '@/app/actions';
import { db } from '@/lib/firebase';
import { collection, doc, onSnapshot, setDoc, getDocs, writeBatch } from 'firebase/firestore';


type AnswerStatus = 'unanswered' | 'correct' | 'incorrect';

export function AttendanceClient() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizState, setQuizState] = useState<'idle' | 'loading' | 'active' | 'finished' | 'error'>('idle');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [answerStatus, setAnswerStatus] = useState<AnswerStatus>('unanswered');
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { toast } = useToast();

  const initializeStudents = async () => {
    const studentsCollectionRef = collection(db, 'students');
    const snapshot = await getDocs(studentsCollectionRef);
    if (snapshot.empty) {
      const batch = writeBatch(db);
      const initialStudents: Student[] = Array.from({ length: 30 }, (_, i) => ({
        id: i + 1,
        status: 'pending',
      }));
      initialStudents.forEach((student) => {
        const docRef = doc(db, 'students', String(student.id));
        batch.set(docRef, { status: 'pending' });
      });
      await batch.commit();
    }
    setIsLoading(false);
  };
  
  useEffect(() => {
    initializeStudents();
    const unsubscribe = onSnapshot(collection(db, "students"), (snapshot) => {
        const studentsData: Student[] = snapshot.docs
            .map(doc => ({ id: parseInt(doc.id, 10), ...(doc.data() as StudentData) }))
            .sort((a, b) => a.id - b.id);
        setStudents(studentsData);
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setCurrentTime(new Date());
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const resetQuiz = useCallback(() => {
    setSelectedStudent(null);
    setQuiz(null);
    setQuizState('idle');
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setSelectedAnswer(null);
    setAnswerStatus('unanswered');
  }, []);

  const handleStudentClick = async (student: Student) => {
    if (student.status === 'completed') return;
    setSelectedStudent(student);
    setQuizState('loading');
    const result = await getQuizAction(String(student.id));
    if ('error' in result) {
      setQuizState('error');
      toast({
        title: '錯誤',
        description: result.error,
        variant: 'destructive',
      });
      setTimeout(resetQuiz, 2000);
    } else {
      setQuiz(result);
      setQuizState('active');
    }
  };

  const handleAnswerSelect = (answer: string) => {
    if (answerStatus === 'unanswered') {
      setSelectedAnswer(answer);
    }
  };
  
  const proceedToNextStep = useCallback(() => {
    setAnswerStatus('unanswered');
    setSelectedAnswer(null);
    if (currentQuestionIndex < (quiz?.questions.length ?? 0) - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setQuizState('finished');
    }
  }, [currentQuestionIndex, quiz?.questions.length]);

  const handleNextQuestion = () => {
    if (answerStatus !== 'unanswered') {
      proceedToNextStep();
      return;
    }

    if (!selectedAnswer) {
      toast({
        title: '請選擇答案',
        description: '您必須選擇一個答案才能繼續。',
        variant: 'destructive',
      });
      return;
    }
    
    setUserAnswers([...userAnswers, selectedAnswer]);
    const isCorrect = selectedAnswer === quiz?.questions[currentQuestionIndex].correctAnswer;
    setAnswerStatus(isCorrect ? 'correct' : 'incorrect');

    setTimeout(() => {
      proceedToNextStep();
    }, 1500);
  };
  
  const handleQuizComplete = async () => {
    if (!selectedStudent) return;
    const studentRef = doc(db, 'students', String(selectedStudent.id));
    await setDoc(studentRef, { status: 'completed', timestamp: new Date().toISOString() });

    toast({
      title: '簽到成功！',
      description: `學生 ${selectedStudent.id} 已完成簽到。`,
      className: 'bg-primary text-primary-foreground',
    });
    resetQuiz();
  };

  const handleExport = () => {
    const completedStudents = students.filter(s => s.status === 'completed');
    if (completedStudents.length === 0) {
      toast({
        title: '無資料可匯出',
        description: '目前沒有任何學生完成簽到。',
        variant: 'destructive',
      });
      return;
    }

    const csvHeader = '學號,簽到時間\n';
    const csvRows = completedStudents
      .map(s => `${s.id},${s.timestamp ? new Date(s.timestamp).toLocaleString('zh-TW') : ''}`)
      .join('\n');
    const csvContent = `data:text/csv;charset=utf-8,${csvHeader}${csvRows}`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const date = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `點名紀錄_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleResetAll = async () => {
    const batch = writeBatch(db);
    students.forEach((student) => {
        const docRef = doc(db, 'students', String(student.id));
        batch.set(docRef, { status: 'pending' });
    });
    await batch.commit();

    toast({
      title: '重置成功',
      description: '所有學生的點名狀態已重置。',
    });
  };

  const currentQuestion = useMemo(() => {
    return quiz?.questions[currentQuestionIndex];
  }, [quiz, currentQuestionIndex]);

  if (isLoading) {
    return (
        <div className="flex h-screen w-full flex-col items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">正在連接資料庫並同步資料...</p>
        </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 font-body">
      <header className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <div className="flex items-center gap-3">
            <BookUser className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-bold font-headline text-primary-foreground drop-shadow-sm" style={{color: 'hsl(var(--primary))'}}>每日小測驗</h1>
        </div>
        <div className="flex gap-2">
           <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="lg" variant="outline">
                <RotateCcw className="mr-2 h-5 w-5" /> 重置點名
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>確定要重置點名嗎？</AlertDialogTitle>
                <AlertDialogDescription>
                  這個操作將會清除所有學生的簽到紀錄，此動作無法復原。
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction onClick={handleResetAll} className={cn(
                    'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                )}>確認重置</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button onClick={handleExport} size="lg">
            <Download className="mr-2 h-5 w-5" /> 匯出點名紀錄
          </Button>
        </div>
      </header>
      <main>
        <div className="text-center my-8">
            {currentTime ? (
              <p className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-bold text-primary-foreground drop-shadow-lg tabular-nums" style={{color: 'hsl(var(--primary))'}}>
                {currentTime.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
              </p>
            ) : (
                <div className="h-[96px] w-full flex justify-center items-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            )}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-4">
          {students.map(student => (
            <Button
              key={student.id}
              onClick={() => handleStudentClick(student)}
              disabled={student.status === 'completed'}
              className={cn(
                'aspect-square h-auto text-2xl md:text-3xl font-bold transition-all duration-300 ease-in-out transform hover:scale-105 shadow-lg rounded-lg',
                student.status === 'pending'
                  ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  : 'bg-primary text-primary-foreground cursor-not-allowed',
                'disabled:opacity-100 disabled:cursor-not-allowed'
              )}
            >
              {student.id}
            </Button>
          ))}
        </div>
      </main>

      <Dialog open={quizState !== 'idle'} onOpenChange={(open) => !open && resetQuiz()}>
        <DialogContent className="sm:max-w-[480px] p-0" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-2xl font-bold">學生 {selectedStudent?.id} 英文小測驗</DialogTitle>
             <DialogDescription>
                {quizState === 'active' ? `第 ${currentQuestionIndex + 1} 題 / 共 ${quiz?.questions.length} 題` : '請準備好回答問題。'}
            </DialogDescription>
          </DialogHeader>
          <div className="px-6 py-4 space-y-4">
            {quizState === 'loading' && (
              <div className="flex flex-col items-center justify-center h-48">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">測驗生成中，請稍候...</p>
              </div>
            )}
            {quizState === 'error' && (
                <div className="flex flex-col items-center justify-center h-48">
                    <X className="h-12 w-12 text-destructive" />
                    <p className="mt-4 text-destructive">無法載入測驗</p>
                </div>
            )}
            {quizState === 'active' && currentQuestion && (
              <div className="space-y-4 animate-in fade-in duration-500">
                <Progress value={((currentQuestionIndex + 1) / (quiz?.questions.length ?? 5)) * 100} className="w-full" />
                <p className="text-lg font-semibold text-center py-4">{currentQuestion.question}</p>
                <RadioGroup value={selectedAnswer ?? ''} onValueChange={handleAnswerSelect} className="space-y-2">
                  {currentQuestion.options.map((option, index) => {
                    const isSelected = selectedAnswer === option;
                    const isCorrect = currentQuestion.correctAnswer === option;
                    
                    return (
                        <Label
                          key={index}
                          htmlFor={`option-${index}`}
                          className={cn(
                            "flex items-center justify-between p-4 border rounded-md transition-colors",
                            "cursor-pointer hover:bg-muted/50",
                            isSelected && answerStatus === 'unanswered' && "bg-primary text-primary-foreground",
                            answerStatus !== 'unanswered' && isCorrect && "bg-green-100 border-green-500 text-green-900",
                            answerStatus === 'incorrect' && isSelected && "bg-red-100 border-red-500 text-red-900",
                            answerStatus !== 'unanswered' && "cursor-not-allowed"
                          )}
                        >
                          <div className="flex items-center">
                            <RadioGroupItem 
                              value={option} 
                              id={`option-${index}`} 
                              className="sr-only" 
                              disabled={answerStatus !== 'unanswered'}
                            />
                            <span className="ml-2 text-base">{option}</span>
                          </div>
                          {answerStatus !== 'unanswered' && isCorrect && <Check className="h-5 w-5 text-green-600" />}
                          {answerStatus === 'incorrect' && isSelected && <X className="h-5 w-5 text-red-600" />}
                        </Label>
                    );
                  })}
                </RadioGroup>
              </div>
            )}
            {quizState === 'finished' && (
              <div className="flex flex-col items-center justify-center h-48 animate-in fade-in duration-500">
                <Check className="h-16 w-16 text-green-500 bg-green-100 rounded-full p-2" />
                <p className="mt-4 text-xl font-semibold">測驗完成！</p>
                <p className="text-muted-foreground">您已成功完成簽到測驗。</p>
              </div>
            )}
          </div>
          <DialogFooter className="p-6 pt-0">
            {quizState === 'active' && (
              <Button onClick={handleNextQuestion} className="w-full" size="lg" disabled={answerStatus !== 'unanswered' && answerStatus !== 'finished'}>
                {answerStatus === 'unanswered' 
                  ? (currentQuestionIndex === (quiz?.questions.length ?? 0) - 1 ? '完成測驗' : '下一題')
                  : '下一題'
                }
              </Button>
            )}
            {quizState === 'finished' && (
              <Button onClick={handleQuizComplete} className="w-full" size="lg">確認簽到</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
