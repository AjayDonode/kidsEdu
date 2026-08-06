import React, { useState, useEffect, useCallback } from 'react';
import { Home, Castle, Award, Flame, Star, Wrench, Sparkles } from 'lucide-react';
import Login from './components/Login';
import MathCastle from './components/MathCastle';
import WordForest from './components/WordForest';
import ProgressDashboard from './components/ProgressDashboard';
import AdminPortal from './components/AdminPortal';
import AITutorTab from './components/AITutorTab';
import Mascot from './components/Mascot';
import { audioSynth } from './utils/audioSynth';
import { ttsService } from './utils/ttsService';
import { planLearningPath, invalidatePlanCache } from './ai/tutor';
import { isAIAvailable } from './ai/gemini';
import { subscribeToAuthState } from './firebase';
import type { StudentStats, Question, LearningPlan, ParentUser } from './types';

// Image Illustrations for Game Cards
const MathCastleIllustration = () => (
  <img className="game-card-illustration" src="/math%20castle.png" alt="Math Castle" />
);

const WordForestIllustration = () => (
  <img className="game-card-illustration" src="/word%20forest.png" alt="Word Forest" />
);

const STORAGE_KEYS = {
  students: 'kidsedu.students.v1',
  questions: 'kidsedu.questions.v1',
  lastStudent: 'kidsedu.lastStudent.v1',
};

const readSavedValue = <T,>(key: string, fallback: T): T => {
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
};

const saveValue = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can fail in private browsing or if quota is full.
  }
};

const INITIAL_QUESTION_DB: Question[] = [
  // Math - Grade K (Kindergarten)
  { id: 'm5_1', subject: 'math', grade: 'K', difficulty: 'easy', topic: 'addition', questionText: 'What is 3 + 2?', options: ['4', '5', '6', '3'], answer: '5', emoji: '🍎', hint: 'Let\'s count the apples!' },
  { id: 'm5_2', subject: 'math', grade: 'K', difficulty: 'medium', topic: 'addition', questionText: 'What is 4 + 2?', options: ['5', '6', '7', '4'], answer: '6', emoji: '🍎', hint: 'Count all the red apples together!' },
  { id: 'm5_3', subject: 'math', grade: 'K', difficulty: 'hard', topic: 'subtraction', questionText: 'What is 5 - 2?', options: ['2', '3', '4', '1'], answer: '3', emoji: '⭐', hint: 'Look at the stars. If you cross out 2, how many are left?' },

  // Math - Grade 1
  { id: 'm5_4', subject: 'math', grade: '1', difficulty: 'easy', topic: 'subtraction', questionText: 'What is 3 - 1?', options: ['2', '3', '1', '4'], answer: '2', emoji: '⭐', hint: 'Take away 1 star!' },
  { id: 'm5_5', subject: 'math', grade: '1', difficulty: 'medium', topic: 'addition', questionText: 'What is 2 + 1?', options: ['3', '4', '2', '5'], answer: '3', emoji: '🍎', hint: 'Super easy addition!' },
  { id: 'm7_1', subject: 'math', grade: '1', difficulty: 'hard', topic: 'addition', questionText: 'What is 12 + 5?', options: ['15', '17', '18', '16'], answer: '17', emoji: '💎', hint: 'Solve the double digit math!' },

  // Math - Grade 2
  { id: 'm7_2', subject: 'math', grade: '2', difficulty: 'easy', topic: 'subtraction', questionText: 'What is 15 - 6?', options: ['8', '9', '7', '10'], answer: '9', emoji: '🎈', hint: 'Count backwards from 15!' },
  { id: 'm7_3', subject: 'math', grade: '2', difficulty: 'medium', topic: 'patterns', questionText: 'Complete the pattern: 2, 4, 6, [?]', options: ['7', '8', '9', '10'], answer: '8', emoji: '🔢', hint: 'Skip counting by 2!' },
  { id: 'm7_4', subject: 'math', grade: '2', difficulty: 'hard', topic: 'patterns', questionText: 'Complete the pattern: 5, 10, 15, [?]', options: ['18', '20', '25', '30'], answer: '20', emoji: '🔢', hint: 'Skip counting by 5!' },

  // Math - Grade 3
  { id: 'm7_5', subject: 'math', grade: '3', difficulty: 'easy', topic: 'subtraction', questionText: 'What is 20 - 8?', options: ['10', '12', '14', '11'], answer: '12', emoji: '💎', hint: 'Subtract 8 from 20!' },
  { id: 'm9_1', subject: 'math', grade: '3', difficulty: 'medium', topic: 'multiplication', questionText: 'What is 6 x 7?', options: ['36', '42', '48', '40'], answer: '42', emoji: '⚔️', hint: 'Climb the castle by multiplying 6 by 7!' },
  { id: 'm9_2', subject: 'math', grade: '3', difficulty: 'hard', topic: 'multiplication', questionText: 'What is 9 x 8?', options: ['72', '81', '64', '80'], answer: '72', emoji: '⚔️', hint: 'Do you know your 9 times tables?' },

  // Math - Grade 4
  { id: 'm9_3', subject: 'math', grade: '4', difficulty: 'easy', topic: 'subtraction', questionText: 'What is 100 - 35?', options: ['60', '65', '55', '75'], answer: '65', emoji: '💎', hint: 'Subtract 35 from 100!' },
  { id: 'm9_4', subject: 'math', grade: '4', difficulty: 'medium', topic: 'division', questionText: 'What is 45 ÷ 5?', options: ['8', '9', '7', '10'], answer: '9', emoji: '🏰', hint: 'Find what number multiplied by 5 equals 45!' },
  { id: 'm9_5', subject: 'math', grade: '4', difficulty: 'hard', topic: 'patterns', questionText: 'Complete the pattern: 1, 3, 9, [?]', options: ['12', '27', '18', '21'], answer: '27', emoji: '🔢', hint: 'Multiply each number by 3 to find the next!' },

  // Reading - Grade K (Kindergarten)
  { id: 'r5_1', subject: 'reading', grade: 'K', difficulty: 'easy', topic: 'spelling', questionText: 'Help spell the word: C _ T', options: ['A', 'E', 'I', 'O'], answer: 'A', emoji: '🐱', hint: 'A furry pet that meows!' },
  { id: 'r5_2', subject: 'reading', grade: 'K', difficulty: 'medium', topic: 'spelling', questionText: 'Help spell the word: F _ O G', options: ['O', 'A', 'I', 'E'], answer: 'O', emoji: '🐸', hint: 'A green animal that jumps!' },
  { id: 'r5_3', subject: 'reading', grade: 'K', difficulty: 'hard', topic: 'vocabulary', questionText: 'Look at the picture! What is this?', options: ['Apple', 'Banana', 'Cherry', 'Pear'], answer: 'Apple', emoji: '🍎', hint: 'A red crunchy fruit!' },

  // Reading - Grade 1
  { id: 'r5_4', subject: 'reading', grade: '1', difficulty: 'easy', topic: 'vocabulary', questionText: 'Look at the picture! What is this?', options: ['Car', 'Train', 'Plane', 'Bike'], answer: 'Car', emoji: '🚗', hint: 'Vroom vroom!' },
  { id: 'r5_5', subject: 'reading', grade: '1', difficulty: 'medium', topic: 'spelling', questionText: 'Help spell the word: D _ G', options: ['O', 'A', 'U', 'I'], answer: 'O', emoji: '🐶', hint: 'A pet that barks!' },
  { id: 'r7_1', subject: 'reading', grade: '1', difficulty: 'hard', topic: 'spelling', questionText: 'Help spell the word: B _ R D', options: ['I', 'R', 'E', 'O'], answer: 'I', emoji: '🐦', hint: 'A colorful animal that flies!' },

  // Reading - Grade 2
  { id: 'r7_2', subject: 'reading', grade: '2', difficulty: 'easy', topic: 'spelling', questionText: 'Help spell the word: L _ O N', options: ['I', 'O', 'A', 'E'], answer: 'I', emoji: '🦁', hint: 'The king of the jungle!' },
  { id: 'r7_3', subject: 'reading', grade: '2', difficulty: 'medium', topic: 'phonics', questionText: 'Listen to Kiko say the word, then select it!', options: ['Jumping', 'Running', 'Sleeping', 'Eating'], answer: 'Jumping', hint: 'Can you find the word jumping?' },
  { id: 'r7_4', subject: 'reading', grade: '2', difficulty: 'hard', topic: 'phonics', questionText: 'Listen to Kiko say the word, then select it!', options: ['Reading', 'Writing', 'Talking', 'Singing'], answer: 'Reading', hint: 'Can you find the word reading?' },

  // Reading - Grade 3
  { id: 'r7_5', subject: 'reading', grade: '3', difficulty: 'easy', topic: 'vocabulary', questionText: 'Look at the picture! What is this?', options: ['Teddy', 'Doll', 'Robot', 'Ball'], answer: 'Teddy', emoji: '🧸', hint: 'A soft cuddle bear!' },
  {
    id: 'r9_1',
    subject: 'reading',
    grade: '3',
    difficulty: 'medium',
    topic: 'comprehension',
    paragraph: 'The blue whale is the largest animal in the world. It lives in the ocean and eats tiny shrimp called krill.',
    questionText: 'What does the blue whale eat?',
    options: ['Krill', 'Fish', 'Seaweed', 'Jellyfish'],
    answer: 'Krill',
    emoji: '🐋',
    hint: 'Read carefully about what they eat in the ocean!'
  },
  {
    id: 'r9_2',
    subject: 'reading',
    grade: '3',
    difficulty: 'hard',
    topic: 'comprehension',
    paragraph: 'Trees are the lungs of our Earth. They clean the air by breathing in carbon dioxide and breathing out clean oxygen.',
    questionText: 'What do trees breathe out?',
    options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'],
    answer: 'Oxygen',
    emoji: '🌳',
    hint: 'Read about what clean air trees breathe out!'
  },

  // Reading - Grade 4
  {
    id: 'r9_3',
    subject: 'reading',
    grade: '4',
    difficulty: 'easy',
    topic: 'comprehension',
    paragraph: 'Astronauts float in space because there is zero gravity. They wear heavy space suits to breathe and stay safe.',
    questionText: 'Why do astronauts float in space?',
    options: ['Zero gravity', 'No air', 'Heavy suits', 'Rocket speed'],
    answer: 'Zero gravity',
    emoji: '👨‍🚀',
    hint: 'Look for why they float in the text!'
  },
  {
    id: 'r9_4',
    subject: 'reading',
    grade: '4',
    difficulty: 'medium',
    topic: 'spelling',
    questionText: 'Select the correct spelling of the word:',
    options: ['Beautiful', 'Beatiful', 'Beautifull', 'Butiful'],
    answer: 'Beautiful',
    emoji: '🌸',
    hint: 'Which spelling looks exactly correct?'
  },
  {
    id: 'r9_5',
    subject: 'reading',
    grade: '4',
    difficulty: 'hard',
    topic: 'vocabulary',
    questionText: 'Select the word that means the opposite of "Huge":',
    options: ['Tiny', 'Giant', 'Large', 'Heavy'],
    answer: 'Tiny',
    emoji: '🐜',
    hint: 'Opposite of very big!'
  }
];

const INITIAL_STUDENTS_DB: StudentStats[] = [
  { name: 'Emma', age: 5, grade: 'Kindergarten', xp: 340, stars: 24, streak: 4, mathSolved: 5, readingSolved: 3, badges: ['Letter Scout'], mathStreak: 0, readingStreak: 0, currentMathDiff: 'medium', currentReadingDiff: 'medium', topicsAttempted: ['addition', 'spelling'], topicAccuracy: { addition: 70, spelling: 60 } },
  { name: 'Sophia', age: 6, grade: 'Grade 1', xp: 820, stars: 40, streak: 7, mathSolved: 8, readingSolved: 6, badges: ['Addition Squire', 'Letter Scout'], mathStreak: 0, readingStreak: 0, currentMathDiff: 'medium', currentReadingDiff: 'medium', topicsAttempted: ['addition', 'subtraction', 'spelling'], topicAccuracy: { addition: 80, subtraction: 55, spelling: 65 } },
  { name: 'Leo', age: 7, grade: 'Grade 2', xp: 4750, stars: 98, streak: 12, mathSolved: 12, readingSolved: 9, badges: ['Math Novice', 'Math Defender', 'Spelling Ranger'], mathStreak: 0, readingStreak: 0, currentMathDiff: 'medium', currentReadingDiff: 'medium', topicsAttempted: ['addition', 'subtraction', 'patterns', 'spelling', 'phonics'], topicAccuracy: { addition: 90, subtraction: 75, patterns: 60, spelling: 85, phonics: 70 } },
  { name: 'Sam', age: 9, grade: 'Grade 4', xp: 1250, stars: 65, streak: 8, mathSolved: 10, readingSolved: 8, badges: ['Math Knight', 'Word Ranger'], mathStreak: 0, readingStreak: 0, currentMathDiff: 'medium', currentReadingDiff: 'medium', topicsAttempted: ['multiplication', 'division', 'comprehension', 'vocabulary'], topicAccuracy: { multiplication: 65, division: 45, comprehension: 70, vocabulary: 80 } }
];

export default function App() {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
  const isDev = import.meta.env.DEV;
  const isPWA = isStandalone || isDev;

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [parentUser, setParentUser] = useState<ParentUser | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'math' | 'reading' | 'progress' | 'admin' | 'ai'>(() => {
    if (window.location.pathname === '/admin') {
      return 'admin';
    }
    return 'home';
  });

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      setParentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const [learningPlan, setLearningPlan] = useState<LearningPlan | null>(null);
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth < 768);

  const [questionDb, setQuestionDb] = useState<Question[]>(() => readSavedValue(STORAGE_KEYS.questions, INITIAL_QUESTION_DB));
  const [studentsDb, setStudentsDb] = useState<StudentStats[]>(() => readSavedValue(STORAGE_KEYS.students, INITIAL_STUDENTS_DB));

  const [stats, setStats] = useState<StudentStats>({
    name: '',
    age: 7,
    grade: '',
    xp: 0,
    stars: 0,
    streak: 1,
    mathSolved: 0,
    readingSolved: 0,
    badges: [],
    mathStreak: 0,
    readingStreak: 0,
    currentMathDiff: 'medium',
    currentReadingDiff: 'medium',
    topicsAttempted: [],
    topicAccuracy: {},
  });
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [mascotText, setMascotText] = useState<string>(() => {
    if (window.location.pathname === '/admin') {
      if (isStandalone || isDev) {
        return "Welcome Admin! Here you can add new lessons and track how all children are progressing! 🛠️";
      } else {
        return "Oops! Secure area! 🔐 The Admin Portal is only for teachers and parents!";
      }
    }
    return "Welcome to KidsEdu! 🌟";
  });

  // Track viewport sizes for iOS responsive layout
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    saveValue(STORAGE_KEYS.questions, questionDb);
  }, [questionDb]);

  useEffect(() => {
    saveValue(STORAGE_KEYS.students, studentsDb);
  }, [studentsDb]);

  useEffect(() => {
    if (!isLoggedIn || !stats.name) return;

    setStudentsDb((prev) => {
      const studentIndex = prev.findIndex((student) => student.name.toLowerCase() === stats.name.toLowerCase());
      const nextStudents = studentIndex >= 0 ? [...prev] : [...prev, stats];

      if (studentIndex >= 0) {
        nextStudents[studentIndex] = stats;
      }

      return nextStudents;
    });
    saveValue(STORAGE_KEYS.lastStudent, {
      name: stats.name,
      age: stats.age,
      grade: stats.grade
    });
  }, [isLoggedIn, stats]);

  // Listen to popstate event to synchronize activeTab and pathname
  useEffect(() => {
    const handleLocationChange = () => {
      if (window.location.pathname === '/admin') {
        setActiveTab('admin');
      } else {
        setActiveTab('home');
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const handleLogin = ({ name, age, grade }: { name: string; age: number; grade: string }) => {
    if (name.toLowerCase() === 'leo') {
      const leoData = studentsDb.find(s => s.name.toLowerCase() === 'leo') || INITIAL_STUDENTS_DB.find(s => s.name === 'Leo')!;
      setStats({
        name: 'Leo',
        age: leoData.age || age,
        grade: leoData.grade || grade,
        xp: leoData.xp,
        stars: leoData.stars,
        streak: leoData.streak,
        mathSolved: leoData.mathSolved,
        readingSolved: leoData.readingSolved,
        badges: leoData.badges,
        mathStreak: leoData.mathStreak,
        readingStreak: leoData.readingStreak,
        currentMathDiff: leoData.currentMathDiff,
        currentReadingDiff: leoData.currentReadingDiff,
        topicsAttempted: leoData.topicsAttempted || [],
        topicAccuracy: leoData.topicAccuracy || {},
      });
    } else {
      const existing = studentsDb.find(s => s.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        setStats({
          name: existing.name,
          age: existing.age,
          grade: existing.grade,
          xp: existing.xp,
          stars: existing.stars,
          streak: existing.streak,
          mathSolved: existing.mathSolved,
          readingSolved: existing.readingSolved,
          badges: existing.badges,
          mathStreak: existing.mathStreak,
          readingStreak: existing.readingStreak,
          currentMathDiff: existing.currentMathDiff,
          currentReadingDiff: existing.currentReadingDiff,
          topicsAttempted: existing.topicsAttempted || [],
          topicAccuracy: existing.topicAccuracy || {},
        });
      } else {
        const newStudent: StudentStats = {
          name, age, grade,
          xp: 0, stars: 0, streak: 1,
          mathSolved: 0, readingSolved: 0, badges: [],
          mathStreak: 0, readingStreak: 0,
          currentMathDiff: 'medium', currentReadingDiff: 'medium',
          topicsAttempted: [], topicAccuracy: {},
        };
        setStudentsDb(prev => [...prev, newStudent]);
        setStats(newStudent);
      }
    }
    setIsLoggedIn(true);
    setMascotText(`Nice to meet you, ${name}! Let's select an adventure below to start learning! 🚀`);

    // Trigger AI learning plan in background
    if (isAIAvailable()) {
      setIsPlanLoading(true);
      const existing2 = studentsDb.find(s => s.name.toLowerCase() === name.toLowerCase());
      const studentForPlan: StudentStats = existing2 || INITIAL_STUDENTS_DB.find(s => s.name === name) || {
        name, age, grade, xp: 0, stars: 0, streak: 1,
        mathSolved: 0, readingSolved: 0, badges: [],
        mathStreak: 0, readingStreak: 0,
        currentMathDiff: 'medium', currentReadingDiff: 'medium',
        topicsAttempted: [], topicAccuracy: {},
      };
      planLearningPath(studentForPlan)
        .then(plan => {
          setLearningPlan(plan);
          if (plan.motivationalMessage) {
            setMascotText(plan.motivationalMessage);
          }
        })
        .catch(() => { })
        .finally(() => setIsPlanLoading(false));
    }
  };

  const handleUpdateStats = (updates: any) => {
    setStats((prev) => {
      const newBadges = [...prev.badges];
      if (updates.badgeUnlocked && !newBadges.includes(updates.badgeUnlocked)) {
        newBadges.push(updates.badgeUnlocked);
      }

      // Update topic accuracy tracking
      let newTopicsAttempted = [...(prev.topicsAttempted || [])];
      let newTopicAccuracy = { ...(prev.topicAccuracy || {}) };
      if (updates.topic) {
        if (!newTopicsAttempted.includes(updates.topic)) {
          newTopicsAttempted = [...newTopicsAttempted, updates.topic];
        }
        if (updates.isCorrect !== undefined) {
          const existing = newTopicAccuracy[updates.topic];
          if (existing === undefined) {
            newTopicAccuracy[updates.topic] = updates.isCorrect ? 100 : 0;
          } else {
            // Rolling average
            newTopicAccuracy[updates.topic] = Math.round(existing * 0.7 + (updates.isCorrect ? 100 : 0) * 0.3);
          }
        }
      }

      return {
        ...prev,
        xp: prev.xp + (updates.xp || 0),
        stars: prev.stars + (updates.stars || 0),
        mathSolved: prev.mathSolved + (updates.mathSolved || 0),
        readingSolved: prev.readingSolved + (updates.readingSolved || 0),
        badges: newBadges,
        mathStreak: updates.mathStreak !== undefined ? updates.mathStreak : prev.mathStreak,
        readingStreak: updates.readingStreak !== undefined ? updates.readingStreak : prev.readingStreak,
        currentMathDiff: updates.currentMathDiff !== undefined ? updates.currentMathDiff : prev.currentMathDiff,
        currentReadingDiff: updates.currentReadingDiff !== undefined ? updates.currentReadingDiff : prev.currentReadingDiff,
        topicsAttempted: newTopicsAttempted,
        topicAccuracy: newTopicAccuracy,
      };
    });
  };

  // Refresh AI learning plan
  const handleRefreshPlan = useCallback(() => {
    if (!isAIAvailable() || !stats.name) return;
    invalidatePlanCache(stats.name);
    setIsPlanLoading(true);
    planLearningPath(stats)
      .then(plan => {
        setLearningPlan(plan);
        if (plan.motivationalMessage) {
          setMascotText(plan.motivationalMessage);
        }
      })
      .catch(() => { })
      .finally(() => setIsPlanLoading(false));
  }, [stats]);

  const handleToggleMute = () => {
    const muted = audioSynth.toggleMute();
    setIsMuted(muted);
    if (muted) {
      ttsService.stop();
    }
  };

  const navigateTo = (tab: 'home' | 'math' | 'reading' | 'progress' | 'admin' | 'ai') => {
    audioSynth.playClick();
    setActiveTab(tab);
    if (tab === 'admin') {
      window.history.pushState({}, '', '/admin');
      if (isPWA) {
        setMascotText("Welcome Admin! Here you can add new lessons and track how all children are progressing! 🛠️");
      } else {
        setMascotText("Oops! Secure area! 🔐 The Admin Portal is only for teachers and parents!");
      }
    } else {
      window.history.pushState({}, '', '/');
      if (tab === 'home') {
        setMascotText("Welcome back to your dashboard! Which adventure shall we choose today? 🌟");
      } else if (tab === 'math') {
        setMascotText("Welcome to the Math Castle! Let's climb towers by solving math puzzles! 🏰");
      } else if (tab === 'reading') {
        setMascotText("Welcome to the Word Forest! Help the forest animals by spelling words! 🌳");
      } else if (tab === 'progress') {
        setMascotText("Look at all your achievements and stars! You're doing amazing! 🏆");
      } else if (tab === 'ai') {
        setMascotText(learningPlan?.motivationalMessage || "Welcome to your AI Learning Hub! I'm Kiko, your personal AI tutor! 🤖✨");
      }
    }
  };

  const currentLevel = Math.floor(stats.xp / 500) + 1;
  const xpInCurrentLevel = ((stats.xp % 500) / 500) * 100;

  const showAdmin = activeTab === 'admin';

  if (!isLoggedIn && !showAdmin) {
    return (
      <div style={{ display: 'flex', width: '100vw', minHeight: '100vh', justifyContent: 'center', alignItems: 'center' }}>
        <Login
          onLogin={handleLogin}
          setMascotText={setMascotText}
          parentUser={parentUser}
          onParentLogin={(user) => {
            setParentUser(user);
          }}
          onParentLogout={() => {
            setParentUser(null);
          }}
          onOpenAdminPortal={() => navigateTo('admin')}
        />
        <Mascot text={mascotText} isMuted={isMuted} onToggleMute={handleToggleMute} />
      </div>
    );
  }

  return (
    <div className={`app-layout ${isMobile ? 'mobile-view' : ''}`}>
      {/* Sidebar - Desktop Only */}
      {!isMobile && (
        <aside className="floating-sidebar">
          <div className="sidebar-logo">
            <span>Kids</span>
            <br />
            <span>Edu</span>
          </div>

          <nav className="sidebar-menu">
            {isLoggedIn ? (
              <>
                <button
                  onClick={() => navigateTo('home')}
                  className={`sidebar-item ${activeTab === 'home' ? 'sidebar-item-active' : ''}`}
                >
                  <Home size={24} />
                  <span>Home</span>
                </button>

                <button
                  onClick={() => navigateTo('math')}
                  className={`sidebar-item ${activeTab === 'math' ? 'sidebar-item-active' : ''}`}
                >
                  <Castle size={24} />
                  <span>Games</span>
                </button>

                <button
                  onClick={() => navigateTo('progress')}
                  className={`sidebar-item ${activeTab === 'progress' ? 'sidebar-item-active' : ''}`}
                >
                  <Award size={24} />
                  <span>Progress</span>
                </button>

                <button
                  onClick={() => navigateTo('ai')}
                  className={`sidebar-item ${activeTab === 'ai' ? 'sidebar-item-active' : ''}`}
                  style={{ position: 'relative' }}
                >
                  <Sparkles size={24} color={activeTab === 'ai' ? '#7c3aed' : '#aa3bff'} />
                  <span style={{ color: activeTab === 'ai' ? '#7c3aed' : '#aa3bff' }}>AI Tutor</span>
                  {isPlanLoading && (
                    <span style={{ position: 'absolute', top: 4, right: 8, width: 8, height: 8, borderRadius: '50%', backgroundColor: '#f59e0b', animation: 'breathe 1s ease-in-out infinite' }} />
                  )}
                </button>
              </>
            ) : (
              <button
                onClick={() => navigateTo('home')}
                className="sidebar-item"
              >
                <Home size={24} />
                <span>Student Login</span>
              </button>
            )}

            {isPWA && !isLoggedIn && (
              <button
                onClick={() => navigateTo('admin')}
                className={`sidebar-item ${activeTab === 'admin' ? 'sidebar-item-active' : ''}`}
                style={{ marginTop: '24px', borderTop: '2px dashed #cbd5e1', paddingTop: '16px', height: '80px' }}
              >
                <Wrench size={24} color="#aa3bff" />
                <span style={{ color: '#aa3bff' }}>Admin</span>
              </button>
            )}
          </nav>
        </aside>
      )}

      {/* Main Panel Wrapper */}
      <div style={{ ...styles.mainWrapper, paddingLeft: isMobile ? '0' : '130px' }}>
        {/* Floating Top Stats Headers */}
        {activeTab !== 'admin' && isLoggedIn && (
          <div className="top-stats-container" style={{ padding: isMobile ? '16px 16px 10px' : '24px 40px 10px' }}>
            {/* Profile Card */}
            <div className="profile-widget" style={{ width: isMobile ? '100%' : '320px' }}>
              <div className="profile-avatar-box">👦</div>
              <div className="profile-info">
                <div className="profile-name-row">
                  <span className="profile-name">{stats.name}</span>
                  <span className="level-indicator">{currentLevel}</span>
                </div>
                <div className="xp-container">
                  <span>{stats.xp} XP • {stats.grade}</span>
                  <div className="xp-bar-bg">
                    <div className="xp-bar-fill" style={{ width: `${xpInCurrentLevel}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats & Streak Card */}
            <div className="stats-widget" style={{ width: isMobile ? '100%' : '340px' }}>
              <div className="stats-values-row">
                <div className="stat-item" style={{ color: '#b45309' }}>
                  <Star size={20} fill="#f59e0b" color="#f59e0b" />
                  <span>Points: {stats.xp.toLocaleString()} XP</span>
                </div>
                <div className="stat-item" style={{ color: '#b91c1c' }}>
                  <Flame size={20} fill="#ef4444" color="#ef4444" />
                  <span>Streak: {stats.streak} Days</span>
                </div>
              </div>
              <div className="streak-bar-bg">
                <div className="streak-bar-fill" style={{ width: `${Math.min((stats.streak / 20) * 100, 100)}%` }}></div>
              </div>
            </div>
          </div>
        )}

        {/* Central Workspace */}
        <main style={{
          ...styles.mainContent,
          padding: isMobile ? '10px 16px 120px' : '10px 40px 40px',
        }}>
          {activeTab === 'home' && (
            <div style={styles.homeDashboard}>
              <h1 style={styles.dashboardTitle}>Dashboard</h1>

              {/* AI Plan Banner on Home */}
              {learningPlan && (
                <div style={styles.aiBanner} className="anim-pop">
                  <span style={{ fontSize: '1.5rem' }}>🤖</span>
                  <div style={{ flex: 1 }}>
                    <p style={styles.aiBannerText}>{learningPlan.motivationalMessage}</p>
                    <p style={styles.aiBannerSubText}>Next goal: {learningPlan.nextGoal}</p>
                  </div>
                  <button onClick={() => navigateTo('ai')} className="btn-kids btn-kids-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                    <Sparkles size={14} /> View Plan
                  </button>
                </div>
              )}
              {isPlanLoading && !learningPlan && (
                <div style={{ ...styles.aiBanner, justifyContent: 'center', gap: '12px' }}>
                  <div style={{ width: '20px', height: '20px', border: '3px solid #e0e7ff', borderTop: '3px solid #4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  <span style={{ color: '#4f46e5', fontWeight: '700', fontSize: '0.9rem' }}>Kiko is preparing your personalised learning plan... 🧠</span>
                </div>
              )}

              <div style={styles.dashboardGrid}>
                {/* Math Castle Card */}
                <div className="game-card-mockup math-border anim-pop" style={{ width: isMobile ? '100%' : '320px' }}>
                  <div className="illustration-box">
                    <MathCastleIllustration />
                  </div>
                  <h2 className="bubble-title-math">Math Castle</h2>
                  <div className="card-level-text">Level {stats.mathSolved}</div>
                  <button
                    onClick={() => navigateTo('math')}
                    className="btn-kids btn-play-math anim-breathe"
                    style={{ width: '170px' }}
                  >
                    Play Now!
                  </button>
                </div>

                {/* Word Forest Card */}
                <div className="game-card-mockup reading-border anim-pop" style={{ animationDelay: '0.1s', width: isMobile ? '100%' : '320px' }}>
                  <div className="illustration-box reading-bg">
                    <WordForestIllustration />
                  </div>
                  <h2 className="bubble-title-reading">Word Forest</h2>
                  <div className="card-level-text">Level {stats.readingSolved}</div>
                  <button
                    onClick={() => navigateTo('reading')}
                    className="btn-kids btn-play-reading anim-breathe"
                    style={{ width: '170px' }}
                  >
                    Play Now!
                  </button>
                </div>
              </div>

            </div>
          )}

          {activeTab === 'ai' && (
            <AITutorTab
              stats={stats}
              learningPlan={learningPlan}
              isPlanLoading={isPlanLoading}
              onUpdateStats={handleUpdateStats}
              setMascotText={setMascotText}
              onRefreshPlan={handleRefreshPlan}
            />
          )}

          {activeTab === 'math' && (
            <MathCastle
              userStats={stats}
              onUpdateStats={handleUpdateStats}
              setMascotText={setMascotText}
              questionDb={questionDb}
            />
          )}

          {activeTab === 'reading' && (
            <WordForest
              userStats={stats}
              onUpdateStats={handleUpdateStats}
              setMascotText={setMascotText}
              questionDb={questionDb}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressDashboard
              stats={stats}
              setMascotText={setMascotText}
            />
          )}

          {activeTab === 'admin' && (
            isPWA ? (
              <AdminPortal
                questionDb={questionDb}
                setQuestionDb={setQuestionDb}
                studentsDb={studentsDb}
                activeStudent={stats}
              />
            ) : (
              <div style={styles.restrictedContainer} className="glass-panel anim-pop">
                <div style={styles.lockIcon} className="anim-bounce">🔐</div>
                <h1 style={styles.restrictedTitle}>Restricted Access</h1>
                <p style={styles.restrictedText}>
                  The Admin Portal is only accessible when running the installed **KidsEdu** Progressive Web App (PWA) or in local development.
                </p>
                <div style={styles.restrictedHint}>
                  <strong>To access this page:</strong>
                  <br />
                  1. Click the install button in your browser address bar to install **KidsEdu**.
                  <br />
                  2. Launch the app from your home screen or applications menu.
                </div>
                <button onClick={() => navigateTo('home')} className="btn-kids btn-kids-secondary" style={{ marginTop: '16px' }}>
                  Return to Dashboard
                </button>
              </div>
            )
          )}
        </main>
      </div>

      {/* Floating Bottom Nav Bar - Mobile Only */}
      {isMobile && (
        <nav className="mobile-tab-bar">
          {isLoggedIn ? (
            <>
              <button
                onClick={() => navigateTo('home')}
                className={`mobile-tab-item ${activeTab === 'home' ? 'mobile-tab-item-active' : ''}`}
              >
                <Home size={22} />
                <span>Home</span>
              </button>

              <button
                onClick={() => navigateTo('math')}
                className={`mobile-tab-item ${activeTab === 'math' ? 'mobile-tab-item-active' : ''}`}
              >
                <Castle size={22} />
                <span>Games</span>
              </button>

              <button
                onClick={() => navigateTo('progress')}
                className={`mobile-tab-item ${activeTab === 'progress' ? 'mobile-tab-item-active' : ''}`}
              >
                <Award size={22} />
                <span>Progress</span>
              </button>

              <button
                onClick={() => navigateTo('ai')}
                className={`mobile-tab-item ${activeTab === 'ai' ? 'mobile-tab-item-active' : ''}`}
              >
                <Sparkles size={22} color={activeTab === 'ai' ? '#7c3aed' : undefined} />
                <span>AI Tutor</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => navigateTo('home')}
              className={`mobile-tab-item ${activeTab === 'home' ? 'mobile-tab-item-active' : ''}`}
            >
              <Home size={22} />
              <span>Login</span>
            </button>
          )}

          {isPWA && !isLoggedIn && (
            <button
              onClick={() => navigateTo('admin')}
              className={`mobile-tab-item ${activeTab === 'admin' ? 'mobile-tab-item-active' : ''}`}
            >
              <Wrench size={22} />
              <span>Admin</span>
            </button>
          )}
        </nav>
      )}

      {/* Mascot Narrator */}
      <Mascot
        text={mascotText}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  mainWrapper: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    height: '100vh',
    position: 'relative',
    boxSizing: 'border-box'
  },
  mainContent: {
    flex: 1,
    boxSizing: 'border-box'
  },
  homeDashboard: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    maxWidth: '900px',
    margin: '0 auto',
  },
  dashboardTitle: {
    fontFamily: "'Fredoka', sans-serif",
    fontSize: '2.5rem',
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: '20px',
    textAlign: 'left',
  },
  dashboardGrid: {
    display: 'flex',
    gap: '40px',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    marginTop: '10px',
  },
  aiBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    background: 'linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%)',
    border: '2px solid #a5b4fc',
    borderRadius: '20px',
    padding: '14px 20px',
    marginBottom: '16px',
    flexWrap: 'wrap',
  },
  aiBannerText: {
    margin: 0,
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#3730a3',
    lineHeight: '1.4',
  },
  aiBannerSubText: {
    margin: '4px 0 0 0',
    fontSize: '0.78rem',
    color: '#6366f1',
    fontWeight: '600',
  },
  restrictedContainer: {
    maxWidth: '500px',
    margin: '40px auto',
    padding: '40px 32px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    borderRadius: '24px',
    border: '3px solid #f87171',
    backgroundColor: '#fffbeb',
  },
  lockIcon: {
    fontSize: '4.5rem',
    marginBottom: '8px',
  },
  restrictedTitle: {
    fontFamily: "'Fredoka', sans-serif",
    fontSize: '2.2rem',
    fontWeight: '800',
    color: '#dc2626',
  },
  restrictedText: {
    fontSize: '1.1rem',
    color: '#475569',
    lineHeight: '1.6',
    fontWeight: '600',
  },
  restrictedHint: {
    fontSize: '0.9rem',
    color: '#64748b',
    lineHeight: '1.6',
    textAlign: 'left',
    backgroundColor: '#ffffff',
    padding: '16px',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
    width: '100%',
    boxSizing: 'border-box',
  }
};
