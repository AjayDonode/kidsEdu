import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Brain, Target, Map, Trophy, RefreshCw, Zap, BookOpen, Calculator } from 'lucide-react';
import { askKiko, generateMathQuestions, generateReadingQuestions } from '../ai/questionGen';
import { isAIAvailable } from '../ai/gemini';
import { audioSynth } from '../utils/audioSynth';
import type { StudentStats, LearningPlan, Question } from '../types';
import confetti from 'canvas-confetti';

interface AITutorTabProps {
  stats: StudentStats;
  learningPlan: LearningPlan | null;
  isPlanLoading: boolean;
  onUpdateStats: (updates: any) => void;
  setMascotText: (text: string) => void;
  onRefreshPlan: () => void;
}

interface ChatMessage {
  role: 'user' | 'kiko';
  text: string;
  timestamp: Date;
}

// All known topics for mastery map
const MATH_TOPICS = ['addition', 'subtraction', 'multiplication', 'division', 'patterns', 'fractions'];
const READING_TOPICS = ['spelling', 'phonics', 'vocabulary', 'comprehension'];

const TOPIC_EMOJIS: Record<string, string> = {
  addition: '➕', subtraction: '➖', multiplication: '✖️', division: '➗',
  patterns: '🔢', fractions: '🥧', spelling: '✏️', phonics: '🔊',
  vocabulary: '📖', comprehension: '💡',
};

export default function AITutorTab({ stats, learningPlan, isPlanLoading, onUpdateStats, setMascotText, onRefreshPlan }: AITutorTabProps) {
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'kiko', text: `Hi ${stats.name}! 👋 I'm Kiko, your AI learning buddy! Ask me anything about math, reading, or how to get better at learning! 🌟`, timestamp: new Date() }
  ]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Daily Challenge state
  const [dailyChallengeQuestions, setDailyChallengeQuestions] = useState<Question[]>([]);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [challengeActive, setChallengeActive] = useState(false);
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challengeAnswered, setChallengeAnswered] = useState(false);
  const [challengeCorrect, setChallengeCorrect] = useState(false);
  const [challengeSelected, setChallengeSelected] = useState<string | null>(null);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [challengeScore, setChallengeScore] = useState(0);
  const aiAvailable = isAIAvailable();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendChat = async () => {
    if (!chatInput.trim() || isChatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    audioSynth.playClick();

    setChatMessages(prev => [...prev, { role: 'user', text: userMsg, timestamp: new Date() }]);
    setIsChatLoading(true);

    try {
      const response = await askKiko(userMsg, stats.age, stats.grade);
      setChatMessages(prev => [...prev, { role: 'kiko', text: response, timestamp: new Date() }]);
      setMascotText(response.slice(0, 120));
    } catch {
      setChatMessages(prev => [...prev, {
        role: 'kiko',
        text: "Oops! I couldn't connect right now 😅 But I know you're doing amazing! Keep practicing! 🌟",
        timestamp: new Date()
      }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const getGradeCode = (g: string): 'K' | '1' | '2' | '3' | '4' => {
    if (g === 'Kindergarten') return 'K';
    if (g.includes('1')) return '1';
    if (g.includes('2')) return '2';
    if (g.includes('3')) return '3';
    return '4';
  };

  const startDailyChallenge = async () => {
    setChallengeLoading(true);
    audioSynth.playClick();
    const topics = learningPlan?.dailyChallengeTopics || ['addition', 'spelling', 'subtraction'];
    const grade = getGradeCode(stats.grade);
    const diff = learningPlan?.nextChallengeDifficulty || stats.currentMathDiff;

    try {
      const mathTopic = topics.find(t => MATH_TOPICS.includes(t)) || 'addition';
      const readTopic = topics.find(t => READING_TOPICS.includes(t)) || 'spelling';
      const [mathQs, readQs] = await Promise.all([
        generateMathQuestions(mathTopic, grade, diff, 2),
        generateReadingQuestions(readTopic, grade, diff, 1),
      ]);
      const combined = [...mathQs.slice(0, 2), ...readQs.slice(0, 1)];
      setDailyChallengeQuestions(combined);
      setChallengeIndex(0);
      setChallengeActive(true);
      setChallengeCompleted(false);
      setChallengeScore(0);
      setChallengeAnswered(false);
      setChallengeSelected(null);
      setMascotText("🌟 Daily Boss Challenge starts now! Show me what you've got! 💪");
    } catch {
      setMascotText("Couldn't load challenge right now. Try again in a moment! 🔄");
    } finally {
      setChallengeLoading(false);
    }
  };

  const handleChallengeAnswer = (option: string) => {
    if (challengeAnswered) return;
    const q = dailyChallengeQuestions[challengeIndex];
    const correct = option.trim() === q.answer.trim();
    setChallengeSelected(option);
    setChallengeAnswered(true);
    setChallengeCorrect(correct);

    if (correct) {
      audioSynth.playCorrect();
      setChallengeScore(s => s + 1);
      confetti({ particleCount: 40, spread: 35, origin: { y: 0.7 } });
    } else {
      audioSynth.playIncorrect();
    }
  };

  const handleChallengeNext = () => {
    audioSynth.playClick();
    if (challengeIndex < dailyChallengeQuestions.length - 1) {
      setChallengeIndex(i => i + 1);
      setChallengeAnswered(false);
      setChallengeSelected(null);
      setChallengeCorrect(false);
    } else {
      // Challenge complete
      setChallengeCompleted(true);
      setChallengeActive(false);
      const score = challengeScore + (challengeCorrect ? 1 : 0);
      const bonusXP = score * 25;
      onUpdateStats({ xp: bonusXP, stars: score });
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.5 } });
      audioSynth.playLevelUp();
      setMascotText(`🎉 Boss Challenge Complete! You scored ${score}/${dailyChallengeQuestions.length} and earned ${bonusXP} bonus XP! Amazing work!`);
    }
  };

  const getMasteryLevel = (topic: string): number => {
    return Math.round(stats.topicAccuracy?.[topic] || 0);
  };

  const getMasteryColor = (level: number): string => {
    if (level >= 80) return '#10b981';
    if (level >= 50) return '#f59e0b';
    if (level >= 20) return '#ef4444';
    return '#cbd5e1';
  };

  const getMasteryLabel = (level: number): string => {
    if (level >= 80) return 'Mastered! ✅';
    if (level >= 50) return 'Practicing 📈';
    if (level >= 20) return 'Learning 🌱';
    return 'Not started';
  };

  const currentChallengeQ = dailyChallengeQuestions[challengeIndex];

  return (
    <div style={styles.container} className="anim-pop">
      {/* Header */}
      <div style={styles.headerBanner} className="glass-panel">
        <div style={styles.headerLeft}>
          <div style={styles.aiOrb}>
            <Sparkles size={28} color="#ffffff" />
          </div>
          <div>
            <h2 style={styles.headerTitle}>🤖 AI Learning Hub</h2>
            <p style={styles.headerSub}>Your personalised AI tutor, daily challenges & learning map</p>
          </div>
        </div>
        {!aiAvailable && (
          <div style={styles.noKeyBadge}>
            ⚠️ Add <code>VITE_GEMINI_API_KEY</code> to <code>.env.local</code> to enable AI
          </div>
        )}
      </div>

      <div style={styles.twoCol}>
        {/* LEFT COLUMN */}
        <div style={styles.leftCol}>

          {/* AI Learning Plan */}
          <div className="glass-panel" style={styles.planCard}>
            <div style={styles.cardHeader}>
              <Map size={22} color="#4f46e5" />
              <h3 style={styles.cardTitle}>📍 Your Learning Path</h3>
              <button onClick={onRefreshPlan} style={styles.refreshBtn} className="btn-kids" title="Refresh plan">
                <RefreshCw size={14} />
              </button>
            </div>

            {isPlanLoading ? (
              <div style={styles.loadingBox}>
                <div style={styles.aiSpinner} />
                <span>Kiko is planning your adventure... 🧠✨</span>
              </div>
            ) : learningPlan ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Motivational message */}
                <div style={styles.motivationBox}>
                  <span style={{ fontSize: '1.75rem' }}>🦜</span>
                  <p style={styles.motivationText}>{learningPlan.motivationalMessage}</p>
                </div>

                {/* Recommended Topics */}
                <div>
                  <p style={styles.planSectionLabel}>🎯 Recommended Topics</p>
                  <div style={styles.chipsRow}>
                    {learningPlan.recommendedTopics.map((topic, i) => (
                      <span key={i} style={{ ...styles.chip, backgroundColor: '#e0e7ff', color: '#4f46e5' }}>
                        {TOPIC_EMOJIS[topic] || '📚'} {topic}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Weak Areas */}
                {learningPlan.weakAreas.length > 0 && (
                  <div>
                    <p style={styles.planSectionLabel}>🔧 Focus Areas</p>
                    <div style={styles.chipsRow}>
                      {learningPlan.weakAreas.map((area, i) => (
                        <span key={i} style={{ ...styles.chip, backgroundColor: '#fef2f2', color: '#b91c1c' }}>
                          ⚠️ {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Strengths */}
                {learningPlan.strengths.length > 0 && (
                  <div>
                    <p style={styles.planSectionLabel}>💪 Strengths</p>
                    <div style={styles.chipsRow}>
                      {learningPlan.strengths.map((s, i) => (
                        <span key={i} style={{ ...styles.chip, backgroundColor: '#ecfdf5', color: '#047857' }}>
                          ✅ {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Next Goal */}
                <div style={styles.nextGoalBox}>
                  <Target size={18} color="#f59e0b" />
                  <span style={styles.nextGoalText}>{learningPlan.nextGoal}</span>
                </div>

                {/* Advanced Unlock */}
                {learningPlan.readyForAdvanced && (
                  <div style={styles.advancedBanner}>
                    <Zap size={20} color="#7c3aed" />
                    <span>🌟 You're ready for <strong>Advanced Challenges!</strong> Visit Math Castle Tower 4!</span>
                  </div>
                )}
              </div>
            ) : (
              <div style={styles.loadingBox}>
                <span>{aiAvailable ? 'Login to activate your AI learning plan! 🚀' : 'Add your Gemini API key to unlock AI features!'}</span>
              </div>
            )}
          </div>

          {/* Topic Mastery Map */}
          <div className="glass-panel" style={styles.masteryCard}>
            <div style={styles.cardHeader}>
              <Brain size={22} color="#0ea5e9" />
              <h3 style={styles.cardTitle}>🗺️ Topic Mastery Map</h3>
            </div>
            <div style={styles.masteryGrid}>
              <div style={styles.masterySection}>
                <div style={styles.masterySectionLabel}><Calculator size={14} /> Math</div>
                {MATH_TOPICS.map(topic => {
                  const level = getMasteryLevel(topic);
                  const color = getMasteryColor(level);
                  return (
                    <div key={topic} style={styles.masteryRow}>
                      <span style={styles.masteryTopicName}>{TOPIC_EMOJIS[topic]} {topic}</span>
                      <div style={styles.masteryBarBg}>
                        <div style={{ ...styles.masteryBarFill, width: `${Math.max(level, 3)}%`, backgroundColor: color }} />
                      </div>
                      <span style={{ ...styles.masteryPct, color }}>{level > 0 ? `${level}%` : getMasteryLabel(0)}</span>
                    </div>
                  );
                })}
              </div>
              <div style={styles.masterySection}>
                <div style={styles.masterySectionLabel}><BookOpen size={14} /> Reading</div>
                {READING_TOPICS.map(topic => {
                  const level = getMasteryLevel(topic);
                  const color = getMasteryColor(level);
                  return (
                    <div key={topic} style={styles.masteryRow}>
                      <span style={styles.masteryTopicName}>{TOPIC_EMOJIS[topic]} {topic}</span>
                      <div style={styles.masteryBarBg}>
                        <div style={{ ...styles.masteryBarFill, width: `${Math.max(level, 3)}%`, backgroundColor: color }} />
                      </div>
                      <span style={{ ...styles.masteryPct, color }}>{level > 0 ? `${level}%` : getMasteryLabel(0)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={styles.masteryLegend}>
              <span style={{ color: '#10b981' }}>● Mastered</span>
              <span style={{ color: '#f59e0b' }}>● Practicing</span>
              <span style={{ color: '#ef4444' }}>● Learning</span>
              <span style={{ color: '#cbd5e1' }}>● Not started</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div style={styles.rightCol}>

          {/* Daily Boss Challenge */}
          <div className="glass-panel" style={styles.challengeCard}>
            <div style={styles.cardHeader}>
              <Trophy size={22} color="#f59e0b" />
              <h3 style={styles.cardTitle}>⚡ Daily Boss Challenge</h3>
              <span style={styles.bonusBadge}>+75 XP Bonus</span>
            </div>

            {challengeCompleted ? (
              <div style={styles.challengeComplete}>
                <div style={{ fontSize: '3rem' }}>🏆</div>
                <h3 style={{ color: '#f59e0b', fontSize: '1.5rem' }}>Challenge Conquered!</h3>
                <p style={{ color: '#475569' }}>You scored <strong>{challengeScore}/{dailyChallengeQuestions.length}</strong> and earned <strong>{challengeScore * 25} bonus XP!</strong></p>
                <button onClick={startDailyChallenge} className="btn-kids btn-kids-math" style={{ marginTop: '12px' }}>
                  <RefreshCw size={16} /> Try Again
                </button>
              </div>
            ) : challengeActive && currentChallengeQ ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Progress */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={styles.progressBarBg}>
                    <div style={{ ...styles.progressBarFill, width: `${((challengeIndex) / dailyChallengeQuestions.length) * 100}%` }} />
                  </div>
                  <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#64748b', whiteSpace: 'nowrap' }}>
                    {challengeIndex + 1}/{dailyChallengeQuestions.length}
                  </span>
                </div>

                {/* AI Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {currentChallengeQ.aiGenerated && <span style={styles.aiBadge}>✨ AI Generated</span>}
                  <span style={styles.topicTag}>{currentChallengeQ.topic}</span>
                </div>

                {/* Paragraph */}
                {currentChallengeQ.paragraph && (
                  <div style={styles.paragraphBox}>
                    <p style={{ margin: 0, lineHeight: '1.6', color: '#1e293b', fontSize: '0.95rem' }}>{currentChallengeQ.paragraph}</p>
                  </div>
                )}

                <h3 style={styles.questionText}>{currentChallengeQ.questionText}</h3>

                <div style={styles.optionsGrid}>
                  {currentChallengeQ.options.map((opt, i) => {
                    const isSelected = challengeSelected === opt;
                    const isCorrectOpt = opt.trim() === currentChallengeQ.answer.trim();
                    let bg = '#ffffff';
                    let border = '#e2e8f0';
                    if (challengeAnswered) {
                      if (isCorrectOpt) { bg = '#ecfdf5'; border = '#10b981'; }
                      else if (isSelected) { bg = '#fef2f2'; border = '#ef4444'; }
                    }
                    return (
                      <button
                        key={i}
                        onClick={() => handleChallengeAnswer(opt)}
                        disabled={challengeAnswered}
                        className="btn-kids"
                        style={{ ...styles.optionBtn, backgroundColor: bg, borderColor: border }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {challengeAnswered && (
                  <div style={{ ...styles.feedbackBar, backgroundColor: challengeCorrect ? '#ecfdf5' : '#fef2f2', borderColor: challengeCorrect ? '#10b981' : '#ef4444' }}>
                    <span style={{ fontWeight: '700', color: challengeCorrect ? '#065f46' : '#991b1b' }}>
                      {challengeCorrect ? '🎉 Correct!' : `💡 The answer was: ${currentChallengeQ.answer}`}
                    </span>
                    <button onClick={handleChallengeNext} className="btn-kids btn-kids-math" style={{ padding: '8px 16px' }}>
                      {challengeIndex < dailyChallengeQuestions.length - 1 ? 'Next →' : 'Finish! 🏆'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={styles.challengeIdle}>
                <div style={{ fontSize: '3rem' }}>⚡</div>
                <p style={{ color: '#475569', textAlign: 'center', lineHeight: '1.5' }}>
                  Take on today's <strong>AI-powered Boss Challenge</strong>!<br />
                  3 personalised questions based on your weak areas.<br />
                  Score big and earn <strong>bonus XP!</strong> 🏆
                </p>
                <button
                  onClick={startDailyChallenge}
                  disabled={challengeLoading || !aiAvailable}
                  className="btn-kids btn-kids-math anim-breathe"
                  style={{ padding: '14px 32px', fontSize: '1.1rem', opacity: !aiAvailable ? 0.5 : 1 }}
                >
                  {challengeLoading ? (
                    <><div style={{ ...styles.aiSpinner, width: '18px', height: '18px', borderWidth: '3px' }} /> Generating...</>
                  ) : '⚡ Start Challenge!'}
                </button>
                {!aiAvailable && <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Requires Gemini API key</span>}
              </div>
            )}
          </div>

          {/* Ask Kiko Chat */}
          <div className="glass-panel" style={styles.chatCard}>
            <div style={styles.cardHeader}>
              <Sparkles size={22} color="#aa3bff" />
              <h3 style={styles.cardTitle}>💬 Ask Kiko</h3>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: '600' }}>AI-powered</span>
            </div>

            <div style={styles.chatMessages}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{ ...styles.chatBubble, alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  {msg.role === 'kiko' && <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>🦜</span>}
                  <div style={{
                    ...styles.chatBubbleText,
                    backgroundColor: msg.role === 'user' ? '#4f46e5' : '#f1f5f9',
                    color: msg.role === 'user' ? '#ffffff' : '#1e293b',
                    borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  }}>
                    {msg.text}
                  </div>
                  {msg.role === 'user' && <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>👦</span>}
                </div>
              ))}
              {isChatLoading && (
                <div style={{ ...styles.chatBubble, alignSelf: 'flex-start' }}>
                  <span style={{ fontSize: '1.5rem' }}>🦜</span>
                  <div style={{ ...styles.chatBubbleText, backgroundColor: '#f1f5f9', color: '#64748b' }}>
                    <div style={styles.typingDots}>
                      <span /><span /><span />
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div style={styles.chatInputRow}>
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                placeholder={aiAvailable ? "Ask me anything! e.g. 'What is multiplication?'" : "Add API key to enable chat"}
                disabled={isChatLoading || !aiAvailable}
                style={styles.chatInput}
              />
              <button
                onClick={handleSendChat}
                disabled={isChatLoading || !chatInput.trim() || !aiAvailable}
                className="btn-kids btn-kids-primary"
                style={{ padding: '12px 16px', borderRadius: '16px', opacity: (!chatInput.trim() || !aiAvailable) ? 0.5 : 1 }}
              >
                <Send size={18} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    maxWidth: '1100px',
    margin: '0 auto',
    paddingBottom: '100px',
  },
  headerBanner: {
    padding: '20px 28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '12px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '24px',
    border: 'none',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  aiOrb: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    background: 'rgba(255,255,255,0.2)',
    backdropFilter: 'blur(10px)',
    border: '2px solid rgba(255,255,255,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: '1.6rem',
    color: '#ffffff',
    margin: 0,
    fontFamily: "'Fredoka', sans-serif",
    fontWeight: '700',
  },
  headerSub: {
    color: 'rgba(255,255,255,0.8)',
    margin: 0,
    fontSize: '0.9rem',
  },
  noKeyBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    color: '#ffffff',
    padding: '8px 14px',
    borderRadius: '12px',
    fontSize: '0.8rem',
    fontWeight: '600',
    border: '1.5px solid rgba(255,255,255,0.3)',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
    alignItems: 'start',
  },
  leftCol: { display: 'flex', flexDirection: 'column', gap: '20px' },
  rightCol: { display: 'flex', flexDirection: 'column', gap: '20px' },
  planCard: { padding: '24px', borderRadius: '24px' },
  masteryCard: { padding: '24px', borderRadius: '24px' },
  challengeCard: { padding: '24px', borderRadius: '24px' },
  chatCard: { padding: '24px', borderRadius: '24px', display: 'flex', flexDirection: 'column', gap: '16px' },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '16px',
  },
  cardTitle: {
    flex: 1,
    fontSize: '1.15rem',
    color: '#1e293b',
    margin: 0,
    fontFamily: "'Fredoka', sans-serif",
    fontWeight: '700',
  },
  refreshBtn: {
    background: '#f1f5f9',
    border: 'none',
    borderRadius: '50%',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: '#64748b',
    boxShadow: '0 2px 0 #e2e8f0',
    padding: '0',
  },
  bonusBadge: {
    backgroundColor: '#fef3c7',
    color: '#d97706',
    padding: '4px 10px',
    borderRadius: '20px',
    fontSize: '0.75rem',
    fontWeight: '800',
    border: '1.5px solid #fde68a',
  },
  loadingBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    padding: '24px',
    color: '#64748b',
    textAlign: 'center',
    fontSize: '0.95rem',
    fontWeight: '600',
  },
  aiSpinner: {
    width: '28px',
    height: '28px',
    border: '4px solid #e0e7ff',
    borderTop: '4px solid #4f46e5',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  motivationBox: {
    display: 'flex',
    gap: '12px',
    backgroundColor: '#f0f9ff',
    borderRadius: '16px',
    padding: '14px 16px',
    alignItems: 'flex-start',
    border: '1.5px solid #bae6fd',
  },
  motivationText: {
    margin: 0,
    fontSize: '0.95rem',
    color: '#0c4a6e',
    lineHeight: '1.5',
    fontWeight: '600',
  },
  planSectionLabel: {
    fontSize: '0.8rem',
    fontWeight: '800',
    color: '#64748b',
    marginBottom: '8px',
    margin: '0 0 8px 0',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  chipsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  chip: {
    padding: '5px 12px',
    borderRadius: '20px',
    fontSize: '0.8rem',
    fontWeight: '700',
  },
  nextGoalBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    backgroundColor: '#fffbeb',
    border: '1.5px solid #fde68a',
    borderRadius: '14px',
    padding: '12px 14px',
  },
  nextGoalText: {
    fontSize: '0.9rem',
    color: '#92400e',
    fontWeight: '700',
    margin: 0,
    lineHeight: '1.4',
  },
  advancedBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: 'linear-gradient(135deg, #f3e8ff 0%, #ede9fe 100%)',
    border: '2px solid #a78bfa',
    borderRadius: '14px',
    padding: '12px 16px',
    fontSize: '0.9rem',
    color: '#5b21b6',
    fontWeight: '700',
  },
  masteryGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  masterySection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  masterySectionLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.8rem',
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '4px',
  },
  masteryRow: {
    display: 'grid',
    gridTemplateColumns: '110px 1fr 70px',
    alignItems: 'center',
    gap: '8px',
  },
  masteryTopicName: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#475569',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  masteryBarBg: {
    height: '8px',
    backgroundColor: '#f1f5f9',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  masteryBarFill: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.6s ease',
  },
  masteryPct: {
    fontSize: '0.7rem',
    fontWeight: '800',
    textAlign: 'right',
  },
  masteryLegend: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    marginTop: '8px',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#64748b',
  },
  challengeIdle: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
  },
  challengeComplete: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    padding: '16px',
    textAlign: 'center',
  },
  progressBarBg: {
    flex: 1,
    height: '8px',
    backgroundColor: '#e2e8f0',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  aiBadge: {
    backgroundColor: '#f3e8ff',
    color: '#7c3aed',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '0.72rem',
    fontWeight: '800',
    border: '1.5px solid #ddd6fe',
  },
  topicTag: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '0.72rem',
    fontWeight: '800',
  },
  paragraphBox: {
    backgroundColor: '#f0fdf4',
    border: '1.5px solid #86efac',
    borderRadius: '12px',
    padding: '12px 14px',
  },
  questionText: {
    fontSize: '1.3rem',
    color: '#1e293b',
    textAlign: 'center',
    margin: 0,
    fontFamily: "'Fredoka', sans-serif",
  },
  optionsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  optionBtn: {
    padding: '14px 10px',
    borderRadius: '16px',
    border: '2.5px solid',
    fontSize: '1rem',
    fontWeight: '800',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    fontFamily: "'Fredoka', sans-serif",
    boxShadow: '0 4px 0 #e2e8f0',
  },
  feedbackBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderRadius: '16px',
    border: '2px solid',
    flexWrap: 'wrap',
    gap: '12px',
  },
  chatMessages: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    maxHeight: '260px',
    overflowY: 'auto',
    padding: '4px 0',
  },
  chatBubble: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '8px',
  },
  chatBubbleText: {
    padding: '10px 14px',
    fontSize: '0.9rem',
    fontWeight: '600',
    lineHeight: '1.4',
    maxWidth: '85%',
  },
  chatInputRow: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    marginTop: '4px',
  },
  chatInput: {
    flex: 1,
    padding: '12px 16px',
    borderRadius: '16px',
    border: '2px solid #e2e8f0',
    fontSize: '0.9rem',
    fontFamily: "'Fredoka', sans-serif",
    fontWeight: '600',
    outline: 'none',
    color: '#1e293b',
    backgroundColor: '#f8fafc',
  },
  typingDots: {
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
    padding: '4px 0',
  },
};
