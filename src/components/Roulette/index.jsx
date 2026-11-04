import React, { useState, useEffect } from 'react';
import RouletteWheel from './RouletteWheel';
import RouletteControls from './RouletteControls';

const DEFAULT_ITEMS = [
  { id: '1', name: '치킨 🍗', weight: 1, votes: 0 },
  { id: '2', name: '피자 🍕', weight: 1, votes: 0 },
  { id: '3', name: '국밥 🍲', weight: 1, votes: 0 }
];

const STORAGE_KEY_ROULETTE = 'cheesepot_roulette_state';

const getInitialRouletteState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_ROULETTE);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load roulette state', e);
  }
  return null;
};

export default function Roulette() {
  const initialSaved = getInitialRouletteState();

  const [mode, setMode] = useState(initialSaved?.mode || 'voting'); // 'voting' | 'add_item'
  const [items, setItems] = useState(initialSaved?.items || DEFAULT_ITEMS);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastWinner, setLastWinner] = useState(initialSaved?.lastWinner || null);
  const [history, setHistory] = useState(initialSaved?.history || []);

  // 룰렛 상태 변경 시 localStorage에 저장
  useEffect(() => {
    try {
      const stateToSave = {
        mode,
        items,
        lastWinner,
        history
      };
      localStorage.setItem(STORAGE_KEY_ROULETTE, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save roulette state', e);
    }
  }, [mode, items, lastWinner, history]);

  const handleSpinEnd = (winner) => {
    setLastWinner(winner);
    setHistory(prev => [
      {
        id: Date.now(),
        name: winner.name,
        time: new Date().toLocaleTimeString('ko-KR')
      },
      ...prev.slice(0, 9)
    ]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-6xl mx-auto animate-fade-in pb-12">
      {/* Left: Interactive Canvas Wheel */}
      <div className="lg:col-span-6 flex flex-col items-center justify-center">
        <RouletteWheel
          items={items}
          isSpinning={isSpinning}
          setIsSpinning={setIsSpinning}
          onSpinEnd={handleSpinEnd}
        />
      </div>

      {/* Right: Controls, Candidate Lists & Live Voting Status */}
      <div className="lg:col-span-6 flex flex-col justify-center">
        <RouletteControls
          mode={mode}
          setMode={setMode}
          items={items}
          setItems={setItems}
          isSpinning={isSpinning}
          lastWinner={lastWinner}
          setLastWinner={setLastWinner}
          history={history}
          setHistory={setHistory}
        />
      </div>
    </div>
  );
}
