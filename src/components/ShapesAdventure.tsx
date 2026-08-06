// src/components/ShapesAdventure.tsx
// Interactive Shapes learning module for Kindergarten
// Screen 1: Shape Gallery (intro)
// Screen 2+: Identify Shape (MCQ with SVG visuals)
// Screen 3: Drag & Sort (put all triangles in the right box)

import React, { useState, useRef } from 'react';
import { RefreshCw, Star } from 'lucide-react';
import { audioSynth } from '../utils/audioSynth';
import type { StudentStats } from '../types';
import confetti from 'canvas-confetti';

interface ShapesAdventureProps {
  userStats: StudentStats;
  onUpdateStats: (updates: any) => void;
  setMascotText: (text: string) => void;
  onComplete?: () => void;
}

// ─── SVG Shape Renderers ────────────────────────────────────────────────────

const ShapeSVG: React.FC<{ shape: string; size?: number; color?: string; stroke?: string }> = ({
  shape, size = 80, color = '#60a5fa', stroke = '#2563eb'
}) => {
  const s = size;
  const cx = s / 2, cy = s / 2, r = s * 0.42;
  switch (shape) {
    case 'circle':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <circle cx={cx} cy={cy} r={r} fill={color} stroke={stroke} strokeWidth="3" />
      </svg>;
    case 'square':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <rect x={s*0.1} y={s*0.1} width={s*0.8} height={s*0.8} rx="6" fill={color} stroke={stroke} strokeWidth="3" />
      </svg>;
    case 'triangle':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <polygon points={`${cx},${s*0.08} ${s*0.92},${s*0.9} ${s*0.08},${s*0.9}`} fill={color} stroke={stroke} strokeWidth="3" />
      </svg>;
    case 'rectangle':
      return <svg width={s} height={s*0.65} viewBox={`0 0 ${s} ${s*0.65}`}>
        <rect x={s*0.05} y={s*0.1} width={s*0.9} height={s*0.45} rx="6" fill={color} stroke={stroke} strokeWidth="3" />
      </svg>;
    case 'diamond':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <polygon points={`${cx},${s*0.07} ${s*0.93},${cy} ${cx},${s*0.93} ${s*0.07},${cy}`} fill={color} stroke={stroke} strokeWidth="3" />
      </svg>;
    case 'star':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <polygon points={`${cx},${s*0.06} ${s*0.61},${s*0.36} ${s*0.93},${s*0.36} ${s*0.68},${s*0.57} ${s*0.79},${s*0.9} ${cx},${s*0.71} ${s*0.21},${s*0.9} ${s*0.32},${s*0.57} ${s*0.07},${s*0.36} ${s*0.39},${s*0.36}`} fill={color} stroke={stroke} strokeWidth="2" />
      </svg>;
    case 'pentagon':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <polygon
          points={[0,1,2,3,4].map(i => {
            const angle = (i * 72 - 90) * Math.PI / 180;
            return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
          }).join(' ')}
          fill={color} stroke={stroke} strokeWidth="3"
        />
      </svg>;
    case 'hexagon':
      return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <polygon
          points={[0,1,2,3,4,5].map(i => {
            const angle = (i * 60 - 30) * Math.PI / 180;
            return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
          }).join(' ')}
          fill={color} stroke={stroke} strokeWidth="3"
        />
      </svg>;
    default:
      return null;
  }
};

// ─── Shape Data ──────────────────────────────────────────────────────────────

const SHAPES = [
  { name: 'Circle',    key: 'circle',    color: '#fca5a5', stroke: '#dc2626', emoji: '⭕', fact: 'has NO corners!',     sides: 0 },
  { name: 'Square',    key: 'square',    color: '#86efac', stroke: '#16a34a', emoji: '🟩', fact: 'has 4 equal sides!',  sides: 4 },
  { name: 'Triangle',  key: 'triangle',  color: '#fcd34d', stroke: '#d97706', emoji: '🔺', fact: 'has 3 sides!',       sides: 3 },
  { name: 'Rectangle', key: 'rectangle', color: '#93c5fd', stroke: '#2563eb', emoji: '🔷', fact: 'has 4 sides!',       sides: 4 },
  { name: 'Diamond',   key: 'diamond',   color: '#d8b4fe', stroke: '#7c3aed', emoji: '💜', fact: 'has 4 sides!',       sides: 4 },
  { name: 'Star',      key: 'star',      color: '#fdba74', stroke: '#ea580c', emoji: '⭐', fact: 'has 5 points!',      sides: 5 },
];

// ─── Quiz Questions ──────────────────────────────────────────────────────────

interface QuizQuestion {
  type: 'identify' | 'count-sides' | 'match';
  question: string;
  shapeKey: string;
  options: string[];
  answer: string;
  hint: string;
  emoji: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  { type: 'identify', question: 'What shape is this? 🤔', shapeKey: 'circle', options: ['Square', 'Circle', 'Triangle', 'Diamond'], answer: 'Circle', hint: 'It has NO corners and rolls! 🎱', emoji: '⭕' },
  { type: 'identify', question: 'What shape is this? 🤔', shapeKey: 'triangle', options: ['Triangle', 'Circle', 'Rectangle', 'Star'], answer: 'Triangle', hint: 'It has 3 sides and 3 corners! 🔺', emoji: '🔺' },
  { type: 'count-sides', question: 'How many sides does a square have?', shapeKey: 'square', options: ['2', '3', '4', '5'], answer: '4', hint: 'Count the sides of the shape! Use your finger! 🖐️', emoji: '🟩' },
  { type: 'identify', question: 'What shape is this? 🤔', shapeKey: 'rectangle', options: ['Square', 'Circle', 'Rectangle', 'Pentagon'], answer: 'Rectangle', hint: 'It is like a stretched square! 📏', emoji: '🔷' },
  { type: 'count-sides', question: 'How many corners does a triangle have?', shapeKey: 'triangle', options: ['1', '2', '3', '4'], answer: '3', hint: 'Each pointy end is a corner! 🔺', emoji: '🔺' },
  { type: 'identify', question: 'What shape is this? 🤔', shapeKey: 'diamond', options: ['Rectangle', 'Triangle', 'Diamond', 'Star'], answer: 'Diamond', hint: 'It looks like a tilted square! 💎', emoji: '💜' },
  { type: 'identify', question: 'What shape is this? 🤔', shapeKey: 'star', options: ['Circle', 'Star', 'Pentagon', 'Diamond'], answer: 'Star', hint: 'It has 5 points! Look at the sky at night! ⭐', emoji: '⭐' },
  { type: 'match', question: 'Which shape has ZERO corners?', shapeKey: 'circle', options: ['Square', 'Triangle', 'Circle', 'Rectangle'], answer: 'Circle', hint: 'If it rolls like a ball, it has no corners! 🎱', emoji: '⭕' },
];

// ─── Drag Sort Activity ──────────────────────────────────────────────────────

type DragShape = { id: number; key: string; color: string; stroke: string; isTriangle: boolean };

const SORT_SHAPES: DragShape[] = [
  { id: 1,  key: 'triangle',  color: '#fcd34d', stroke: '#d97706', isTriangle: true  },
  { id: 2,  key: 'circle',    color: '#fca5a5', stroke: '#dc2626', isTriangle: false },
  { id: 3,  key: 'triangle',  color: '#a5f3fc', stroke: '#0891b2', isTriangle: true  },
  { id: 4,  key: 'square',    color: '#86efac', stroke: '#16a34a', isTriangle: false },
  { id: 5,  key: 'triangle',  color: '#c4b5fd', stroke: '#7c3aed', isTriangle: true  },
  { id: 6,  key: 'rectangle', color: '#93c5fd', stroke: '#2563eb', isTriangle: false },
  { id: 7,  key: 'triangle',  color: '#fca5a5', stroke: '#dc2626', isTriangle: true  },
  { id: 8,  key: 'diamond',   color: '#fdba74', stroke: '#ea580c', isTriangle: false },
];

// ─── Main Component ──────────────────────────────────────────────────────────

type Screen = 'intro' | 'quiz' | 'sort' | 'complete';

export default function ShapesAdventure({ userStats: _userStats, onUpdateStats, setMascotText, onComplete }: ShapesAdventureProps) {
  const [screen, setScreen] = useState<Screen>('intro');
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [shake, setShake] = useState(false);

  // Sort screen state
  const [pool, setPool] = useState<DragShape[]>(SORT_SHAPES);
  const [triangleZone, setTriangleZone] = useState<DragShape[]>([]);
  const [otherZone, setOtherZone] = useState<DragShape[]>([]);
  const [sortChecked, setSortChecked] = useState(false);
  const [sortResult, setSortResult] = useState<'correct' | 'incorrect' | null>(null);
  const dragItem = useRef<DragShape | null>(null);

  const q = QUIZ_QUESTIONS[quizIndex];
  const shapeData = SHAPES.find(s => s.key === q?.shapeKey);

  // ── Quiz Handlers ─────────────────────────────────────────────────────────

  const handleAnswer = (option: string) => {
    if (answered) return;
    setSelected(option);
    setAnswered(true);
    const isCorrect = option === q.answer;
    setCorrect(isCorrect);
    if (isCorrect) {
      audioSynth.playCorrect();
      setQuizScore(s => s + 1);
      confetti({ particleCount: 45, spread: 40, origin: { y: 0.7 } });
      setMascotText(`🎉 Amazing! That's a ${q.answer}! ${shapeData?.fact || ''}`);
    } else {
      audioSynth.playIncorrect();
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setMascotText(`Oops! It was a ${q.answer}! ${q.hint} 💖`);
    }
    onUpdateStats({ xp: isCorrect ? 10 : 0, stars: isCorrect ? 1 : 0, mathSolved: 1, topic: 'shapes', isCorrect });
  };

  const handleNext = () => {
    audioSynth.playClick();
    if (quizIndex < QUIZ_QUESTIONS.length - 1) {
      setQuizIndex(i => i + 1);
      setSelected(null);
      setAnswered(false);
      setCorrect(false);
    } else {
      // Move to sort activity
      setScreen('sort');
      resetSort();
      setMascotText('🎯 Now drag all the TRIANGLES into the right box! Leave the other shapes on the left!');
    }
  };

  // ── Sort Handlers ─────────────────────────────────────────────────────────

  const resetSort = () => {
    setPool(SORT_SHAPES);
    setTriangleZone([]);
    setOtherZone([]);
    setSortChecked(false);
    setSortResult(null);
  };

  const handleDragStart = (shape: DragShape) => {
    dragItem.current = shape;
  };

  const handleDropToTriangle = (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragItem.current) return;
    const item = dragItem.current;
    setPool(p => p.filter(s => s.id !== item.id));
    setTriangleZone(z => [...z, item]);
    setOtherZone(z => z.filter(s => s.id !== item.id));
    audioSynth.playClick();
    dragItem.current = null;
  };

  const handleDropToOther = (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragItem.current) return;
    const item = dragItem.current;
    setPool(p => p.filter(s => s.id !== item.id));
    setOtherZone(z => [...z, item]);
    setTriangleZone(z => z.filter(s => s.id !== item.id));
    audioSynth.playClick();
    dragItem.current = null;
  };

  const handleDropToPool = (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragItem.current) return;
    const item = dragItem.current;
    setTriangleZone(z => z.filter(s => s.id !== item.id));
    setOtherZone(z => z.filter(s => s.id !== item.id));
    setPool(p => p.find(s => s.id === item.id) ? p : [...p, item]);
    audioSynth.playClick();
    dragItem.current = null;
  };

  const handleCheckSort = () => {
    setSortChecked(true);
    // All triangles must be in triangleZone and all non-triangles must NOT be there
    const correctTrianglesPlaced = triangleZone.every(s => s.isTriangle);
    const noMissingTriangles = SORT_SHAPES.filter(s => s.isTriangle).every(
      t => triangleZone.find(z => z.id === t.id)
    );
    const isOk = correctTrianglesPlaced && noMissingTriangles;
    setSortResult(isOk ? 'correct' : 'incorrect');
    if (isOk) {
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.5 } });
      audioSynth.playLevelUp();
      setMascotText('🎉 WOW! You sorted all the triangles perfectly! You are a shapes superstar! ⭐');
      onUpdateStats({ xp: 50, stars: 5, badgeUnlocked: 'Shape Explorer', topic: 'shapes', isCorrect: true });
      setTimeout(() => setScreen('complete'), 1800);
    } else {
      audioSynth.playIncorrect();
      setMascotText('Almost! Triangles have 3 sides. Look for the pointy 3-sided shapes! 🔺');
    }
  };

  const handleRestart = () => {
    audioSynth.playClick();
    setScreen('intro');
    setQuizIndex(0);
    setSelected(null);
    setAnswered(false);
    setCorrect(false);
    setQuizScore(0);
    resetSort();
  };

  // ─── SCREEN: INTRO ────────────────────────────────────────────────────────

  if (screen === 'intro') {
    return (
      <div style={styles.container} className="anim-pop">
        <div style={styles.headerCard} className="glass-panel">
          <h2 style={styles.headerTitle}>🔷 Shapes Adventure</h2>
          <p style={styles.headerSub}>Learn all about shapes — let's explore! (Kindergarten)</p>
        </div>

        {/* Shape Gallery */}
        <div style={styles.introCard} className="glass-panel">
          <h3 style={styles.galleryTitle}>👀 Meet the Shapes!</h3>
          <p style={styles.gallerySubtitle}>Look carefully at each shape and remember its name!</p>

          <div style={styles.shapeGallery}>
            {SHAPES.map((shape, i) => (
              <div
                key={shape.key}
                className="anim-pop"
                style={{ ...styles.shapeCard, animationDelay: `${i * 0.08}s`, background: `${shape.color}22`, borderColor: shape.color }}
              >
                <div style={styles.shapeIconBox}>
                  <ShapeSVG shape={shape.key} size={72} color={shape.color} stroke={shape.stroke} />
                </div>
                <div style={styles.shapeName}>{shape.name}</div>
                <div style={styles.shapeFact}>It {shape.fact}</div>
                {shape.sides > 0 && (
                  <div style={{ ...styles.sidesBadge, backgroundColor: shape.color, borderColor: shape.stroke }}>
                    {shape.sides} sides
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={() => { audioSynth.playClick(); setScreen('quiz'); setMascotText("Great! Now let's test what you learned! 🧠"); }}
            className="btn-kids btn-kids-primary anim-breathe"
            style={{ alignSelf: 'center', padding: '16px 40px', fontSize: '1.2rem', marginTop: '8px' }}
          >
            I'm Ready! Let's Play! 🚀
          </button>
        </div>
      </div>
    );
  }

  // ─── SCREEN: QUIZ ─────────────────────────────────────────────────────────

  if (screen === 'quiz' && q) {
    return (
      <div style={styles.container} className="anim-pop">
        <div style={styles.headerCard} className="glass-panel">
          <h2 style={styles.headerTitle}>🔷 Shapes Adventure</h2>
          <div style={styles.progressRow}>
            <div style={styles.progressBarBg}>
              <div style={{ ...styles.progressBarFill, width: `${(quizIndex / QUIZ_QUESTIONS.length) * 100}%` }} />
            </div>
            <span style={styles.progressText}>Question {quizIndex + 1} / {QUIZ_QUESTIONS.length}</span>
            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#f59e0b' }}>⭐ {quizScore}</span>
          </div>
        </div>

        <div
          className="glass-panel anim-pop"
          style={{ ...styles.quizCard, transform: shake ? 'translateX(10px)' : 'none' }}
        >
          {/* Shape Visual */}
          <div style={styles.shapeDisplayBox}>
            <ShapeSVG shape={q.shapeKey} size={120} color={shapeData?.color || '#60a5fa'} stroke={shapeData?.stroke || '#2563eb'} />
          </div>

          <h2 style={styles.questionText}>{q.question}</h2>
          {q.type === 'match' && (
            <p style={styles.matchHintText}>Think about what you learned on the intro screen! 💡</p>
          )}

          {/* Answer Options */}
          <div style={styles.optionsGrid}>
            {q.options.map((opt, i) => {
              const isSelected = selected === opt;
              const isCorrectOpt = opt === q.answer;
              let bg = '#ffffff';
              let border = '#e2e8f0';
              let color = '#1e293b';
              if (answered) {
                if (isCorrectOpt) { bg = '#ecfdf5'; border = '#10b981'; color = '#065f46'; }
                else if (isSelected) { bg = '#fef2f2'; border = '#ef4444'; color = '#991b1b'; }
                else { bg = '#f8fafc'; color = '#94a3b8'; }
              }
              const optShape = SHAPES.find(s => s.name === opt);
              return (
                <button
                  key={i}
                  onClick={() => handleAnswer(opt)}
                  disabled={answered}
                  className="btn-kids"
                  style={{ ...styles.optionBtn, backgroundColor: bg, borderColor: border, color }}
                >
                  {optShape && <ShapeSVG shape={optShape.key} size={36} color={optShape.color} stroke={optShape.stroke} />}
                  <span>{opt}</span>
                  {answered && isCorrectOpt && <span style={{ marginLeft: 4 }}>✅</span>}
                  {answered && isSelected && !isCorrectOpt && <span style={{ marginLeft: 4 }}>❌</span>}
                </button>
              );
            })}
          </div>

          {/* Hint box */}
          {answered && (
            <div style={{ ...styles.feedbackBar, backgroundColor: correct ? '#ecfdf5' : '#fef2f2', borderColor: correct ? '#10b981' : '#ef4444' }} className="anim-pop">
              <span style={{ fontWeight: '700', fontSize: '1rem', color: correct ? '#065f46' : '#991b1b' }}>
                {correct ? `🎉 Correct! That's a ${q.answer}!` : `💡 It was a ${q.answer}! ${q.hint}`}
              </span>
              <button onClick={handleNext} className="btn-kids btn-kids-primary" style={{ padding: '10px 20px' }}>
                {quizIndex < QUIZ_QUESTIONS.length - 1 ? 'Next →' : 'Sort Activity! 🎯'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── SCREEN: SORT (Drag & Drop) ───────────────────────────────────────────

  if (screen === 'sort') {
    return (
      <div style={styles.container} className="anim-pop">
        <div style={styles.headerCard} className="glass-panel">
          <h2 style={styles.headerTitle}>🎯 Sort the Shapes!</h2>
          <p style={styles.headerSub}>Drag ALL the 🔺 triangles into the right box!</p>
        </div>

        {/* Instructions Banner */}
        <div style={styles.sortInstructions} className="glass-panel">
          <span style={{ fontSize: '2.5rem' }}>🔺</span>
          <div>
            <p style={{ fontWeight: '800', fontSize: '1.1rem', color: '#92400e', margin: 0 }}>
              Put all TRIANGLES in the right box!
            </p>
            <p style={{ fontSize: '0.9rem', color: '#b45309', margin: '4px 0 0' }}>
              Triangles have <strong>3 sides</strong> and <strong>3 corners</strong>. Drag them one by one!
            </p>
          </div>
        </div>

        {/* Shapes Pool */}
        <div
          style={styles.poolZone}
          onDragOver={e => e.preventDefault()}
          onDrop={handleDropToPool}
          className="glass-panel"
        >
          <p style={styles.zoneLabel}>📦 All Shapes — Pick them up!</p>
          <div style={styles.shapePoolGrid}>
            {pool.map(shape => (
              <div
                key={shape.id}
                draggable
                onDragStart={() => handleDragStart(shape)}
                style={styles.draggableShape}
                className="anim-pop"
                title={`Drag me!`}
              >
                <ShapeSVG shape={shape.key} size={56} color={shape.color} stroke={shape.stroke} />
              </div>
            ))}
            {pool.length === 0 && (
              <p style={{ color: '#94a3b8', fontWeight: '700', padding: '16px' }}>All shapes placed! ✅</p>
            )}
          </div>
        </div>

        {/* Two Drop Zones */}
        <div style={styles.dropZonesRow}>
          {/* Triangle Zone */}
          <div
            style={{
              ...styles.dropZone,
              borderColor: sortResult === 'correct' ? '#10b981' : sortResult === 'incorrect' ? '#ef4444' : '#f59e0b',
              background: sortResult === 'correct' ? '#ecfdf5' : sortResult === 'incorrect' ? '#fef2f2' : '#fffbeb',
            }}
            onDragOver={e => e.preventDefault()}
            onDrop={handleDropToTriangle}
          >
            <p style={{ ...styles.dropZoneLabel, color: '#92400e' }}>🔺 Triangles</p>
            <div style={styles.dropZoneShapes}>
              {triangleZone.map(shape => (
                <div
                  key={shape.id}
                  draggable
                  onDragStart={() => handleDragStart(shape)}
                  style={{ ...styles.draggableShape, opacity: sortChecked && !shape.isTriangle ? 0.5 : 1 }}
                  className="anim-pop"
                >
                  <ShapeSVG shape={shape.key} size={52} color={shape.color} stroke={shape.stroke} />
                  {sortChecked && !shape.isTriangle && <span style={styles.wrongBadge}>❌</span>}
                  {sortChecked && shape.isTriangle && <span style={styles.correctBadge}>✅</span>}
                </div>
              ))}
              {triangleZone.length === 0 && (
                <p style={styles.dropPlaceholder}>Drop triangles here! 👇</p>
              )}
            </div>
            <div style={styles.dropCount}>{triangleZone.length} shape{triangleZone.length !== 1 ? 's' : ''}</div>
          </div>

          {/* Other Zone */}
          <div
            style={{ ...styles.dropZone, borderColor: '#93c5fd', background: '#eff6ff' }}
            onDragOver={e => e.preventDefault()}
            onDrop={handleDropToOther}
          >
            <p style={{ ...styles.dropZoneLabel, color: '#1e40af' }}>🔵 Other Shapes</p>
            <div style={styles.dropZoneShapes}>
              {otherZone.map(shape => (
                <div
                  key={shape.id}
                  draggable
                  onDragStart={() => handleDragStart(shape)}
                  style={styles.draggableShape}
                  className="anim-pop"
                >
                  <ShapeSVG shape={shape.key} size={52} color={shape.color} stroke={shape.stroke} />
                </div>
              ))}
              {otherZone.length === 0 && (
                <p style={styles.dropPlaceholder}>Drop other shapes here! 👇</p>
              )}
            </div>
            <div style={styles.dropCount}>{otherZone.length} shape{otherZone.length !== 1 ? 's' : ''}</div>
          </div>
        </div>

        {/* Check / Retry */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {!sortResult || sortResult === 'incorrect' ? (
            <button
              onClick={handleCheckSort}
              disabled={pool.length > 0}
              className="btn-kids btn-kids-primary anim-breathe"
              style={{ padding: '14px 36px', fontSize: '1.1rem', opacity: pool.length > 0 ? 0.5 : 1 }}
            >
              ✅ Check My Sorting!
            </button>
          ) : null}
          {sortResult === 'incorrect' && (
            <button onClick={() => { resetSort(); setMascotText('Try again! Find all the shapes with 3 sides! 🔺'); }} className="btn-kids btn-kids-secondary">
              <RefreshCw size={16} /> Try Again
            </button>
          )}
          {pool.length > 0 && (
            <p style={{ color: '#94a3b8', fontWeight: '700', fontSize: '0.9rem', width: '100%', textAlign: 'center' }}>
              Place all shapes in a box first! ({pool.length} remaining 📦)
            </p>
          )}
        </div>
      </div>
    );
  }

  // ─── SCREEN: COMPLETE ────────────────────────────────────────────────────

  return (
    <div style={styles.container} className="anim-pop">
      <div style={styles.completeCard} className="glass-panel">
        <div style={{ fontSize: '5rem' }} className="anim-bounce">🏆</div>
        <h1 style={styles.completeTitle}>Shapes Superstar! 🌟</h1>
        <p style={styles.completeDesc}>
          You completed the Shapes Adventure! <br />
          You scored <strong>{quizScore} / {QUIZ_QUESTIONS.length}</strong> on the quiz and sorted all the triangles!
        </p>

        <div style={styles.rewardsRow}>
          <div style={styles.rewardChip}>💎 +{quizScore * 10 + 50} XP</div>
          <div style={styles.rewardChip}><Star size={18} fill="#f59e0b" color="#f59e0b" /> +{quizScore + 5} Stars</div>
          <div style={styles.rewardChip}>🏅 Shape Explorer badge!</div>
        </div>

        {/* Shape recap */}
        <div style={{ marginTop: '24px', width: '100%' }}>
          <p style={{ fontWeight: '800', color: '#475569', marginBottom: '12px', textAlign: 'center' }}>You learned these shapes today! 👇</p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {SHAPES.map(shape => (
              <div key={shape.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <ShapeSVG shape={shape.key} size={44} color={shape.color} stroke={shape.stroke} />
                <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#475569' }}>{shape.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '24px' }}>
          {onComplete && (
            <button onClick={onComplete} className="btn-kids btn-kids-math" style={{ padding: '14px 32px' }}>
              Next Tower! →
            </button>
          )}
          <button onClick={handleRestart} className="btn-kids btn-kids-secondary" style={{ padding: '14px 32px' }}>
            <RefreshCw size={18} /> Play Again
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '860px', margin: '0 auto', paddingBottom: '100px' },
  headerCard: { padding: '20px 28px', textAlign: 'center' },
  headerTitle: { fontSize: '1.8rem', color: '#6d28d9', margin: '0 0 4px', fontFamily: "'Fredoka', sans-serif", fontWeight: '800' },
  headerSub: { color: '#64748b', fontSize: '0.95rem', margin: 0 },
  progressRow: { display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px' },
  progressBarBg: { flex: 1, height: '12px', backgroundColor: '#e2e8f0', borderRadius: '6px', overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#8b5cf6', borderRadius: '6px', transition: 'width 0.4s ease' },
  progressText: { fontSize: '0.85rem', fontWeight: '700', color: '#64748b', whiteSpace: 'nowrap' },

  introCard: { padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' },
  galleryTitle: { textAlign: 'center', fontSize: '1.5rem', fontFamily: "'Fredoka', sans-serif", fontWeight: '800', color: '#1e293b', margin: 0 },
  gallerySubtitle: { textAlign: 'center', color: '#64748b', fontWeight: '600', margin: 0 },
  shapeGallery: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '14px' },
  shapeCard: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
    padding: '16px 10px', borderRadius: '20px', border: '2.5px solid',
    background: '#f8fafc', cursor: 'default', transition: 'transform 0.2s',
  },
  shapeIconBox: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px' },
  shapeName: { fontWeight: '800', fontSize: '1rem', color: '#1e293b', fontFamily: "'Fredoka', sans-serif" },
  shapeFact: { fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textAlign: 'center' },
  sidesBadge: { padding: '2px 10px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: '800', border: '1.5px solid', color: '#1e293b' },

  quizCard: { padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', minHeight: '380px', transition: 'transform 0.1s' },
  shapeDisplayBox: { display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#f3e8ff,#e0e7ff)', borderRadius: '24px', padding: '24px', width: '180px', height: '180px' },
  questionText: { fontSize: '1.8rem', fontFamily: "'Fredoka', sans-serif", fontWeight: '800', color: '#1e293b', textAlign: 'center', margin: 0 },
  matchHintText: { color: '#7c3aed', fontSize: '0.9rem', fontWeight: '700', margin: 0 },
  optionsGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', width: '100%', maxWidth: '480px' },
  optionBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
    padding: '14px 12px', borderRadius: '16px', border: '2.5px solid', fontSize: '1.05rem', fontWeight: '800',
    fontFamily: "'Fredoka', sans-serif", cursor: 'pointer', transition: 'all 0.15s', width: '100%',
    boxShadow: '0 4px 0 #e2e8f0',
  },
  feedbackBar: {
    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    gap: '12px', padding: '14px 18px', borderRadius: '16px', border: '2px solid', flexWrap: 'wrap',
  },

  sortInstructions: {
    display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 24px',
    background: 'linear-gradient(135deg,#fffbeb,#fef3c7)', border: '2px solid #fde68a',
  },
  poolZone: { padding: '20px 24px' },
  zoneLabel: { fontWeight: '800', color: '#475569', fontSize: '0.9rem', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' },
  shapePoolGrid: { display: 'flex', flexWrap: 'wrap', gap: '12px', minHeight: '80px', alignItems: 'center' },
  draggableShape: {
    cursor: 'grab', borderRadius: '16px', padding: '10px',
    background: 'rgba(255,255,255,0.8)', border: '2px dashed #cbd5e1',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    position: 'relative', transition: 'transform 0.1s, box-shadow 0.1s',
    boxShadow: '0 4px 8px rgba(0,0,0,0.06)',
  },
  dropZonesRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' },
  dropZone: {
    border: '3px dashed', borderRadius: '20px', padding: '16px',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px',
    minHeight: '180px', transition: 'all 0.2s',
  },
  dropZoneLabel: { fontWeight: '800', fontSize: '1rem', fontFamily: "'Fredoka', sans-serif", margin: 0 },
  dropZoneShapes: { display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', flex: 1, alignItems: 'center' },
  dropPlaceholder: { color: '#94a3b8', fontWeight: '700', fontSize: '0.9rem', textAlign: 'center' },
  dropCount: { fontSize: '0.75rem', fontWeight: '800', color: '#64748b' },
  wrongBadge: { position: 'absolute', top: -6, right: -6, fontSize: '1rem' },
  correctBadge: { position: 'absolute', top: -6, right: -6, fontSize: '1rem' },

  completeCard: { padding: '40px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', textAlign: 'center' },
  completeTitle: { fontSize: '2.5rem', color: '#f59e0b', fontFamily: "'Fredoka', sans-serif", fontWeight: '900', margin: 0 },
  completeDesc: { fontSize: '1.1rem', color: '#475569', lineHeight: '1.6', margin: 0 },
  rewardsRow: { display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' },
  rewardChip: {
    display: 'flex', alignItems: 'center', gap: '6px',
    backgroundColor: '#fef3c7', color: '#92400e', border: '2px solid #fde68a',
    borderRadius: '20px', padding: '8px 16px', fontWeight: '800', fontSize: '0.9rem',
  },
};
