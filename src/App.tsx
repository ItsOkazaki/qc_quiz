/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Rocket, 
  Cpu, 
  Brain, 
  History, 
  Trophy, 
  Play, 
  Info, 
  ChevronRight, 
  RotateCcw, 
  Timer,
  Zap,
  Code,
  MapPin,
  Lightbulb,
  Users
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { QuantumBackground } from './components/QuantumBackground';
import questionsData from './data/questions.json';

// Types
interface Question {
  id: number;
  topic: string;
  category: string;
  question: string;
  options: string[];
  answer: string;
}

type GameMode = 'classic' | 'speedrun' | 'hardcore';
type GameTopic = 'IT' | 'History & Science' | 'Coding' | 'Riddles' | 'Mix';
type GameState = 'splash' | 'menu' | 'setup' | 'topic_selection' | 'quiz' | 'result' | 'about' | 'leaderboard';

interface LeaderboardEntry {
  firstName: string;
  lastName: string;
  score: number;
  mode: GameMode;
  topic: GameTopic;
  date: string;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('splash');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [gameTopic, setGameTopic] = useState<GameTopic>('Mix');
  const [sessionLength, setSessionLength] = useState(10);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [round, setRound] = useState(1);
  const questionsPerRound = 4;

  // Initialize leaderboard
  useEffect(() => {
    const savedLeaderboard = localStorage.getItem('quantum_leaderboard');
    if (savedLeaderboard) {
      setLeaderboard(JSON.parse(savedLeaderboard));
    }
  }, []);

  // Save leaderboard
  useEffect(() => {
    localStorage.setItem('quantum_leaderboard', JSON.stringify(leaderboard));
  }, [leaderboard]);

  // Splash screen timeout
  useEffect(() => {
    if (gameState === 'splash') {
      const timer = setTimeout(() => setGameState('menu'), 3500);
      return () => clearTimeout(timer);
    }
  }, [gameState]);

  // Quiz timer logic
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (gameState === 'quiz' && !selectedAnswer && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && !selectedAnswer && gameState === 'quiz') {
      handleAnswer(null);
    }
    return () => clearInterval(timer);
  }, [gameState, timeLeft, selectedAnswer]);

  const startSetup = () => {
    setGameState('setup');
  };

  const startTopicSelection = () => {
    if (!firstName.trim() || !lastName.trim()) return;
    
    const isDuplicate = leaderboard.some(
      entry => entry.firstName.toLowerCase() === firstName.trim().toLowerCase() && 
               entry.lastName.toLowerCase() === lastName.trim().toLowerCase()
    );
    
    if (isDuplicate) {
      // Optional: append a random number or just warn
      // For now, we'll just proceed but we could add a warning state
    }
    
    setGameState('topic_selection');
  };

  const startQuiz = (topic: GameTopic) => {
    setGameTopic(topic);
    
    // Filter questions based on topic
    let filteredQuestions = [...questionsData] as Question[];
    if (topic !== 'Mix') {
      filteredQuestions = filteredQuestions.filter(q => q.topic === topic);
    }

    // Shuffle and pick questions
    const shuffled = filteredQuestions.sort(() => Math.random() - 0.5);
    setQuestions(shuffled.slice(0, sessionLength));
    setCurrentQuestionIndex(0);
    setScore(0);
    setRound(1);
    
    // Adjust time based on mode
    const initialTime = gameMode === 'speedrun' ? 5 : gameMode === 'hardcore' ? 10 : 15;
    setTimeLeft(initialTime);
    setGameState('quiz');
  };

  const saveToLeaderboard = (finalScore: number) => {
    if (!firstName.trim()) return;
    const newEntry: LeaderboardEntry = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      score: finalScore * 100,
      mode: gameMode,
      topic: gameTopic,
      date: new Date().toLocaleDateString()
    };
    setLeaderboard(prev => {
      // Check if user already has a score for this specific mode/topic to prevent spam
      const filtered = prev.filter(e => !(e.firstName === firstName && e.lastName === lastName && e.mode === gameMode && e.topic === gameTopic));
      return [...filtered, newEntry].sort((a, b) => b.score - a.score).slice(0, 10);
    });
  };

  const handleExit = () => {
    if (gameState === 'quiz') {
      saveToLeaderboard(score);
    }
    resetGame();
  };

  const handleAnswer = (answer: string | null) => {
    if (selectedAnswer) return;
    
    setSelectedAnswer(answer || 'TIMEOUT');
    const correct = answer === questions[currentQuestionIndex].answer;
    setIsAnswerCorrect(correct);
    
    if (correct) {
      setScore((prev) => prev + 1);
    }

    // Move to next question after delay
    setTimeout(() => {
      const isLastQuestion = currentQuestionIndex === questions.length - 1;

      if (!isLastQuestion) {
        const isLastInRound = (currentQuestionIndex + 1) % questionsPerRound === 0;
        if (isLastInRound) {
          setRound(prev => prev + 1);
        }
        setCurrentQuestionIndex((prev) => prev + 1);
        setSelectedAnswer(null);
        setIsAnswerCorrect(null);
        const initialTime = gameMode === 'speedrun' ? 5 : gameMode === 'hardcore' ? 10 : 15;
        setTimeLeft(initialTime);
      } else {
        const finalScore = score + (correct ? 1 : 0);
        setGameState('result');
        saveToLeaderboard(finalScore);

        if (finalScore >= questions.length * 0.8) {
          triggerConfetti();
        }
      }
    }, 1500);
  };

  const triggerConfetti = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  const splitBilingual = (text: string) => {
    const parts = text.split('|').map(p => p.trim());
    return {
      en: parts[0] || '',
      ar: parts[1] || ''
    };
  };

  const resetGame = () => {
    setGameState('menu');
    setCurrentQuestionIndex(0);
    setScore(0);
    setRound(1);
    setSelectedAnswer(null);
    setIsAnswerCorrect(null);
    setFirstName('');
    setLastName('');
    setSessionLength(10);
  };

  const getRank = () => {
    const totalPossible = questions.length || 1;
    const ratio = score / totalPossible;
    if (ratio === 1) return { title: 'Code Master | سيد الكود 🚀', color: 'text-primary' };
    if (ratio >= 0.75) return { title: 'Quantum Thinker | مفكر كوانتوم 💜', color: 'text-accent' };
    if (ratio >= 0.5) return { title: 'Logic Explorer | مستكشف المنطق ⚪', color: 'text-gray-300' };
    return { title: 'Rookie Coder | مبرمج مبتدئ 🟣', color: 'text-purple-200' };
  };

  return (
    <div className="relative min-h-screen w-full font-sans overflow-x-hidden flex flex-col">
      <div className="quantum-grid" />
      <QuantumBackground />

      {/* HEADER - Even more compact */}
      <header className="w-full px-6 md:px-[60px] pt-2 md:pt-4 z-20 flex flex-col items-start">
        <div className="text-[7px] md:text-[10px] tracking-[0.2em] md:tracking-[0.3em] uppercase text-accent font-bold">
          University Center El Bayadh | المركز الجامعي البيض
        </div>
        <h1 className="text-[28px] md:text-[42px] font-black leading-[0.8] tracking-[-1px] uppercase">
          QUANTUM<span className="text-primary drop-shadow-[0_0_8px_rgba(107,56,251,0.6)]">CODE</span>
        </h1>
      </header>

      {/* TOP STATS - Even more compact */}
      <div className="absolute top-2 md:top-4 right-6 md:right-[60px] flex gap-2 md:gap-6 items-center z-20">
        <div className="text-right">
          <div className="stat-label text-[6px] md:text-[9px]">Session | الجلسة</div>
          <div className="stat-value text-[10px] md:text-lg">
            {gameState === 'quiz' ? `${currentQuestionIndex + 1} / ${questions.length}` : '-- / --'}
          </div>
        </div>
        <div className="text-right">
          <div className="stat-label text-[6px] md:text-[9px]">XP | نقاط</div>
          <div className="stat-value text-[10px] md:text-lg">{score * 100}</div>
        </div>
      </div>

      <main className="flex-1 relative z-10 w-full flex items-center justify-center px-4 md:px-[60px] py-4 md:py-8 overflow-y-auto">
        <div className="w-full max-w-5xl mx-auto flex items-center justify-center min-h-0">
        <AnimatePresence mode="wait">
        {/* SPLASH SCREEN */}
        {gameState === 'splash' && (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
            className="flex flex-col items-center text-center space-y-8 md:space-y-12"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5, type: 'spring' }}
              className="relative"
            >
              <div className="absolute inset-0 bg-primary/30 blur-3xl rounded-full" />
              <div className="relative w-32 h-32 md:w-40 md:h-40 bg-white/5 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center">
                <Rocket className="w-16 h-16 md:w-20 md:h-20 text-primary drop-shadow-[0_0_15px_rgba(107,56,251,0.6)]" />
              </div>
            </motion.div>
            <div className="space-y-4">
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1 }}
                className="text-[10px] md:text-[14px] tracking-[0.3em] md:tracking-[0.5em] uppercase text-accent font-bold"
              >
                Quantum Code Club Presents | يقدم نادي كوانتوم كود
              </motion.p>
              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2 }}
                className="text-[48px] md:text-[80px] font-black leading-[0.9] tracking-[-1px] md:tracking-[-3px] uppercase"
              >
                QUANTUM<span className="text-primary drop-shadow-[0_0_20px_rgba(107,56,251,0.8)]">CODE</span>
              </motion.h1>
            </div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: 200 }}
              transition={{ delay: 1.5, duration: 1.5 }}
              className="h-1 bg-gradient-to-r from-transparent via-primary to-transparent"
            />
          </motion.div>
        )}

        {/* MAIN MENU */}
        {gameState === 'menu' && (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-2xl"
          >
            <div className="glass-panel p-8 md:p-14 space-y-8 md:space-y-12 text-center relative overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary/10 rounded-full -mt-32 blur-3xl" />
              
              <div className="space-y-4 md:space-y-6 relative z-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] md:text-xs font-black uppercase tracking-widest mb-2">
                  <Zap className="w-3 h-3 fill-current" /> Exhibition Special Edition
                </div>
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter uppercase leading-none">
                  Scientific Showpiece<br />
                  <span className="text-primary">العرض العلمي</span>
                </h2>
                <p className="text-accent/60 max-w-lg mx-auto text-sm md:text-lg font-medium">
                  Innovating through logic, code & curiosity. Test your knowledge in the Quantum Realm.
                </p>
              </div>

              <div className="grid gap-4 max-w-md mx-auto relative z-10">
                <button onClick={startSetup} className="btn-quantum btn-quantum-primary text-lg md:text-2xl py-4 md:py-6 group">
                  <Play className="w-5 h-5 md:w-6 md:h-6 fill-current group-hover:scale-110 transition-transform" /> Start Challenge | ابدأ التحدي
                </button>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setGameState('leaderboard')} className="btn-quantum text-xs md:text-base py-3 md:py-4 bg-white/5 border-white/10">
                    <Trophy className="w-4 h-4 md:w-5 md:h-5 text-yellow-500" /> Leaderboard
                  </button>
                  <button onClick={() => setGameState('about')} className="btn-quantum text-xs md:text-base py-3 md:py-4 bg-white/5 border-white/10">
                    <Info className="w-4 h-4 md:w-5 md:h-5 text-blue-400" /> About Club
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* SETUP SCREEN */}
        {gameState === 'setup' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="w-full max-w-lg"
          >
            <div className="glass-panel p-8 md:p-12 space-y-8 relative overflow-hidden">
              <button 
                onClick={() => setGameState('menu')}
                className="absolute top-4 left-4 p-2 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:border-white/20 transition-all z-20"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl" />
              <div className="text-center space-y-2 relative z-10">
                <h2 className="text-2xl md:text-4xl font-black uppercase tracking-tight">Identity Verification</h2>
                <p className="text-accent/60 text-sm md:text-base">Enter your credentials to access the quantum network.</p>
              </div>

              <div className="space-y-6 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="stat-label ml-1 text-[10px] md:text-xs">First Name | الاسم الأول</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First Name..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-lg focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="stat-label ml-1 text-[10px] md:text-xs">Last Name | اللقب</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last Name..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-lg focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-white/10"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="stat-label ml-1 text-[10px] md:text-xs">Select Mode | اختر الوضع</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['classic', 'speedrun', 'hardcore'] as GameMode[]).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setGameMode(mode)}
                        className={`py-3 rounded-xl border transition-all uppercase text-[10px] font-black tracking-widest ${
                          gameMode === mode 
                            ? 'bg-primary border-primary text-white shadow-[0_0_15px_rgba(107,56,251,0.4)]' 
                            : 'bg-white/5 border-white/10 text-white/40 hover:border-white/30'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={startTopicSelection}
                disabled={!firstName.trim() || !lastName.trim()}
                className="btn-quantum btn-quantum-primary w-full py-4 md:py-5 text-lg md:text-xl disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next Step | التالي
              </button>
              <button 
                onClick={() => setGameState('menu')} 
                className="w-full flex items-center justify-center gap-2 text-white/60 text-xs md:text-sm uppercase font-bold hover:text-white transition-colors py-2"
              >
                <RotateCcw className="w-4 h-4" /> Back to Menu
              </button>
            </div>
          </motion.div>
        )}

        {/* TOPIC SELECTION SCREEN */}
        {gameState === 'topic_selection' && (
          <motion.div
            key="topic_selection"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="w-full max-w-2xl"
          >
            <div className="glass-panel p-8 md:p-12 space-y-8 relative overflow-hidden">
              <button 
                onClick={() => setGameState('setup')}
                className="absolute top-4 left-4 p-2 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:border-white/20 transition-all z-20"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl" />
              <div className="text-center space-y-2 relative z-10">
                <h2 className="text-2xl md:text-4xl font-black uppercase tracking-tight">Select Topic</h2>
                <p className="text-accent/60 text-sm md:text-base">Choose your field of expertise to begin the challenge.</p>
              </div>

              <div className="space-y-4 relative z-10 bg-white/5 p-4 rounded-2xl border border-white/5">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="stat-label text-[10px] md:text-xs">Session Length</span>
                    <span className="text-[8px] md:text-[10px] text-accent/40 uppercase font-bold">طول الجلسة</span>
                  </div>
                  <div className="flex gap-2">
                    {[5, 10, 15, 20].map(num => (
                      <button
                        key={num}
                        onClick={() => setSessionLength(num)}
                        className={`w-10 h-10 md:w-12 md:h-12 rounded-xl text-xs md:text-sm font-black transition-all flex items-center justify-center ${sessionLength === num ? 'bg-primary text-white shadow-[0_0_15px_rgba(107,56,251,0.5)] border-primary' : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'}`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { id: 'IT', label: 'IT & Tech | تكنولوجيا المعلومات', icon: <Cpu className="w-6 h-6" />, desc: 'AI, Cybersecurity, Computing', color: 'from-blue-500/20 to-blue-600/20' },
                  { id: 'History & Science', label: 'History & Science | التاريخ والعلوم', icon: <History className="w-6 h-6" />, desc: 'Algerian History, Physics', color: 'from-amber-500/20 to-amber-600/20' },
                  { id: 'Coding', label: 'Coding | البرمجة', icon: <Code className="w-6 h-6" />, desc: 'Languages, Web, Logic', color: 'from-emerald-500/20 to-emerald-600/20' },
                  { id: 'Riddles', label: 'Riddles & Puzzles | ألغاز ومنطق', icon: <Brain className="w-6 h-6" />, desc: 'Logic, Mind Games', color: 'from-purple-500/20 to-purple-600/20' },
                  { id: 'Mix', label: 'Mix & Club | مزيج ونادي', icon: <Zap className="w-6 h-6" />, desc: 'All topics + Club info', color: 'from-primary/20 to-primary/40' }
                ].map((topic) => (
                  <button
                    key={topic.id}
                    onClick={() => startQuiz(topic.id as GameTopic)}
                    className={`flex items-start gap-4 p-6 rounded-2xl border border-white/10 bg-gradient-to-br ${topic.color} hover:scale-[1.02] hover:border-primary/50 transition-all text-left group relative overflow-hidden`}
                  >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-12 -mt-12 blur-2xl group-hover:bg-primary/10 transition-colors" />
                    <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform relative z-10">
                      {topic.icon}
                    </div>
                    <div className="relative z-10">
                      <div className="font-black text-sm md:text-lg uppercase tracking-tight">{topic.label}</div>
                      <div className="text-xs text-accent/60 mt-1 font-medium">{topic.desc}</div>
                    </div>
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setGameState('setup')} 
                className="w-full flex items-center justify-center gap-2 text-white/60 text-xs md:text-sm uppercase font-bold hover:text-white transition-colors py-2"
              >
                <RotateCcw className="w-4 h-4" /> Back to Identity
              </button>
            </div>
          </motion.div>
        )}

        {/* QUIZ SCREEN */}
        {gameState === 'quiz' && questions.length > 0 && (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 md:gap-8"
          >
            <section className="glass-panel p-5 md:p-10 flex flex-col min-h-[400px]">
              <div className="space-y-4 md:space-y-6 mb-6">
                <div className="flex justify-between items-center">
                  <button 
                    onClick={handleExit}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] md:text-xs uppercase font-bold text-white/60 hover:text-red-400 hover:border-red-400/30 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Exit & Save
                  </button>
                  <span className="text-primary font-black text-[10px] md:text-sm uppercase tracking-widest">
                    {gameTopic} • {currentQuestionIndex + 1} / {questions.length}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-xl md:text-3xl font-bold leading-tight">
                    {splitBilingual(questions[currentQuestionIndex].question).en}
                  </h2>
                  <h2 className="text-lg md:text-2xl font-medium leading-tight text-accent/70 text-right" dir="rtl">
                    {splitBilingual(questions[currentQuestionIndex].question).ar}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {questions[currentQuestionIndex].options.map((option, idx) => {
                  const isSelected = selectedAnswer === option;
                  const isCorrect = option === questions[currentQuestionIndex].answer;
                  const showResult = selectedAnswer !== null;
                  const opt = splitBilingual(option);

                  let buttonClass = "btn-quantum text-left justify-start py-5 md:py-6 px-6 md:px-8 h-auto min-h-[80px] flex flex-col items-start gap-1";
                  if (showResult) {
                    if (isCorrect) buttonClass += " bg-green-500/20 border-green-500/50 text-green-400";
                    else if (isSelected) buttonClass += " bg-red-500/20 border-red-500/50 text-red-400";
                    else buttonClass += " opacity-40";
                  }

                  return (
                    <motion.button
                      key={idx}
                      whileHover={!showResult ? { scale: 1.01, x: 4 } : {}}
                      whileTap={!showResult ? { scale: 0.99 } : {}}
                      onClick={() => handleAnswer(option)}
                      disabled={showResult}
                      className={buttonClass}
                    >
                      <div className="flex items-center gap-3 w-full">
                        <span className="text-primary font-black text-base md:text-xl shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-sm md:text-base font-semibold">{opt.en}</span>
                          <span className="text-xs md:text-sm text-accent/60 text-right w-full" dir="rtl">{opt.ar}</span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            <aside className="flex flex-col gap-4 md:gap-6">
              <div className="glass-panel flex-1 flex flex-col items-center justify-center relative p-6 min-h-[200px]">
                <div className="relative w-[100px] h-[100px] md:w-[140px] md:h-[140px] rounded-full border-[6px] md:border-[8px] border-white/5 flex items-center justify-center">
                  <svg className="absolute inset-[-6px] md:inset-[-8px] w-[100px] h-[100px] md:w-[140px] md:h-[140px] transform -rotate-90">
                    <motion.circle
                      cx="50%"
                      cy="50%"
                      r="45%"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="283"
                      initial={{ strokeDashoffset: 0 }}
                      animate={{ strokeDashoffset: 283 - (283 * timeLeft) / (gameMode === 'speedrun' ? 5 : gameMode === 'hardcore' ? 10 : 15) }}
                      className={timeLeft < 3 ? 'text-red-500' : 'text-primary drop-shadow-[0_0_15px_rgba(107,56,251,0.6)]'}
                    />
                  </svg>
                  <span className={`text-2xl md:text-[36px] font-extrabold ${timeLeft < 3 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
                    {timeLeft}s
                  </span>
                </div>
                <div className="stat-label mt-3 md:mt-5">Time | الوقت</div>
              </div>

              <div className="glass-panel p-4 md:p-6 flex items-center gap-3 md:gap-4">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-primary to-bg flex items-center justify-center text-xl md:text-2xl">
                  🚀
                </div>
                <div className="flex-1">
                  <div className="stat-label text-[8px] md:text-[11px]">Rank | الرتبة</div>
                  <div className="stat-value text-xs md:text-sm uppercase">{getRank().title}</div>
                </div>
              </div>

              <div className="glass-panel p-4 md:p-6 flex items-center gap-3 md:gap-4 bg-transparent border-dashed opacity-50 hidden md:flex">
                <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl">
                  ?
                </div>
                <div className="flex-1">
                  <div className="stat-label">Mode | الوضع</div>
                  <div className="stat-value text-sm uppercase">{gameMode}</div>
                </div>
              </div>
            </aside>
          </motion.div>
        )}

        {/* LEADERBOARD SCREEN */}
        {gameState === 'leaderboard' && (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-lg"
          >
            <div className="glass-panel p-6 md:p-10 space-y-6">
              <div className="text-center space-y-1">
                <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight">Leaderboard | المتصدرون</h2>
                <p className="text-accent/60 text-xs md:text-sm">Top 10 Quantum Coders of the Exhibition.</p>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {leaderboard.length > 0 ? (
                  leaderboard.map((entry, idx) => (
                    <div key={idx} className="glass-panel bg-white/5 p-3 flex items-center justify-between border-white/5 hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${idx < 3 ? 'bg-primary text-white' : 'bg-white/10 text-white/40'}`}>
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-sm md:text-base">{entry.firstName} {entry.lastName}</div>
                          <div className="text-[8px] md:text-[10px] uppercase tracking-widest text-accent/50">{entry.mode} • {entry.topic} • {entry.date}</div>
                        </div>
                      </div>
                      <div className="text-lg md:text-xl font-black text-primary">{entry.score}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-white/20 italic text-xs">No entries yet. Be the first!</div>
                )}
              </div>

              <button onClick={() => setGameState('menu')} className="btn-quantum w-full py-3 md:py-4 text-base">
                Back to Menu
              </button>
            </div>
          </motion.div>
        )}

        {/* RESULT SCREEN */}
        {gameState === 'result' && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-xl text-center"
          >
            <div className="glass-panel p-8 md:p-12 space-y-6 md:space-y-10 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-transparent via-primary to-transparent" />
              
              <div className="space-y-4">
                <Trophy className="w-16 h-16 md:w-20 md:h-20 text-yellow-500 mx-auto drop-shadow-[0_0_20px_rgba(234,179,8,0.5)]" />
                <h2 className="text-2xl md:text-4xl font-black uppercase tracking-tighter">Quiz Completed | اكتملت المسابقة</h2>
                <p className="text-primary font-bold text-lg md:text-2xl uppercase tracking-widest">{firstName} {lastName}</p>
              </div>

              <div className="py-4 md:py-6 space-y-4">
                <div className="text-6xl md:text-8xl font-black text-primary drop-shadow-[0_0_20px_rgba(107,56,251,0.4)]">
                  {score}<span className="text-2xl md:text-3xl text-white/20">/{questions.length}</span>
                </div>
                <div className="text-lg md:text-2xl font-bold uppercase tracking-[0.1em] md:tracking-[0.2em] text-accent">
                  {getRank().title}
                </div>
              </div>

              <div className="grid gap-3 md:gap-4">
                <button onClick={resetGame} className="btn-quantum btn-quantum-primary text-base md:text-lg py-4 md:py-5">
                  <RotateCcw className="w-5 h-5 md:w-6 md:h-6" /> Try Again | حاول مرة أخرى
                </button>
                <button onClick={() => setGameState('menu')} className="btn-quantum text-sm md:text-base">
                  Main Menu | القائمة الرئيسية
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ABOUT CLUB */}
        {gameState === 'about' && (
          <motion.div
            key="about"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="w-full max-w-3xl"
          >
            <div className="glass-panel p-6 md:p-12 space-y-6 md:space-y-10 overflow-y-auto max-h-[80vh]">
              <div className="flex items-center gap-4 md:gap-6 border-b border-white/10 pb-6 md:pb-8">
                <div className="p-3 md:p-4 bg-primary/20 rounded-2xl border border-primary/30">
                  <Rocket className="w-8 h-8 md:w-10 md:h-10 text-primary drop-shadow-[0_0_10px_rgba(107,56,251,0.6)]" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-4xl font-black uppercase tracking-tight">Quantum Code Club</h2>
                  <p className="text-accent text-xs md:text-sm font-bold tracking-[0.2em] md:tracking-[0.3em] uppercase">C.S CLUB | EL BAYADH | نادي علوم الحاسوب</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                <div className="space-y-6 md:space-y-8">
                  <div className="space-y-2 md:space-y-3 text-left">
                    <h4 className="stat-label flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-primary" /> Our Mission | مهمتنا
                    </h4>
                    <p className="text-white/80 leading-relaxed text-sm md:text-lg">
                      Empowering the next generation of tech minds through logic, code, and curiosity. 
                      We bridge the gap between theory and innovation.
                      <br />
                      <span className="text-xs md:text-sm opacity-60">تمكين الجيل القادم من العقول التقنية من خلال المنطق والكود والفضول. نحن نسد الفجوة بين النظرية والابتكار.</span>
                    </p>
                  </div>
                  <div className="space-y-2 md:space-y-3 text-left">
                    <h4 className="stat-label flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-primary" /> Location | الموقع
                    </h4>
                    <p className="text-white/80 text-sm md:text-lg">University Center El Bayadh, Algeria | المركز الجامعي البيض، الجزائر</p>
                  </div>
                </div>

                <div className="space-y-3 md:space-y-4">
                  <div className="glass-panel bg-white/5 p-4 md:p-5 flex items-center gap-3 md:gap-4 border-primary/20">
                    <Code className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                    <span className="font-bold uppercase tracking-wide text-xs md:text-sm">Innovating through logic | الابتكار بالمنطق</span>
                  </div>
                  <div className="glass-panel bg-white/5 p-4 md:p-5 flex items-center gap-3 md:gap-4 border-primary/20">
                    <Lightbulb className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                    <span className="font-bold uppercase tracking-wide text-xs md:text-sm">Fostering curiosity | تعزيز الفضول</span>
                  </div>
                  <div className="glass-panel bg-white/5 p-4 md:p-5 flex items-center gap-3 md:gap-4 border-primary/20">
                    <Users className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                    <span className="font-bold uppercase tracking-wide text-xs md:text-sm">Community driven | مدفوع بالمجتمع</span>
                  </div>
                </div>
              </div>

              <button onClick={() => setGameState('menu')} className="btn-quantum w-full mt-4 md:mt-6 py-4 md:py-5 text-base md:text-lg">
                Back to Menu | العودة للقائمة
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
      </main>

      {/* FOOTER INFO - Even more compact */}
      <footer className="w-full px-6 md:px-[60px] pb-2 md:pb-4 flex flex-col md:flex-row justify-between items-center gap-1 text-[6px] md:text-[8px] uppercase text-accent/50 font-bold z-20">
        <div className="flex items-center gap-2">
          <div className="w-1 h-1 rounded-full bg-primary shadow-[0_0_6px_rgba(107,56,251,0.6)]" />
          QUANTUM CODE CLUB — SCIENTIFIC SHOWPIECE 2024
        </div>
        <div className="text-center md:text-right">ALGERIAN SCIENCE DAY EXHIBITION • CENTER EL BAYADH | معرض يوم العلم</div>
      </footer>
    </div>
  );
}
