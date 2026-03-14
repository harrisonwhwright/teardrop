'use client';

import { useState } from 'react';
import { saveUser } from '@/lib/storage';

const EMOJI_OPTIONS = ['😢', '🥺', '💧', '🌸', '🌙', '🦋', '🎭', '🌊', '🎵', '💜', '🌧️', '✨'];

export default function OnboardingModal({ onComplete }) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('😢');
  const [step, setStep] = useState(0);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    const user = { name: name.trim(), emoji, createdAt: new Date().toISOString() };
    await saveUser(user);
    onComplete(user);
  };

  if (step === 0) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center z-50 p-6">
        <div className="text-center max-w-sm animate-fade-in">
          <span className="text-7xl block mb-6">💧</span>
          <h1 className="text-4xl font-bold text-white mb-3">Teardrop</h1>
          <p className="text-lg text-indigo-200 mb-2">Every tear tells a story.</p>
          <p className="text-sm text-indigo-300/70 mb-10">
            Log your cries, track your emotions, and know you&apos;re never alone.
          </p>
          <button
            onClick={() => setStep(1)}
            className="w-full py-4 bg-white text-indigo-900 font-semibold rounded-2xl hover:bg-indigo-50 transition-all shadow-xl text-lg"
          >
            Get Started
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center z-50 p-6">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl animate-fade-in">
        <h2 className="text-xl font-bold text-slate-800 mb-1">Welcome to Teardrop</h2>
        <p className="text-sm text-slate-500 mb-6">Let&apos;s set up your profile.</p>

        <div className="mb-5">
          <label className="block text-sm font-medium text-slate-700 mb-2">Your Name</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Enter your name..."
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
            autoFocus
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">Pick an avatar</label>
          <div className="grid grid-cols-6 gap-2">
            {EMOJI_OPTIONS.map(e => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                  emoji === e
                    ? 'bg-indigo-100 ring-2 ring-indigo-400 scale-110'
                    : 'bg-slate-50 hover:bg-slate-100'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={!name.trim()}
          className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 hover:shadow-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Let&apos;s Go 💧
        </button>
      </div>
    </div>
  );
}
