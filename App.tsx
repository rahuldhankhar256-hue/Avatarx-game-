
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, User, Bet, HistoryItem, Transaction } from './types';
import VectorCanvas from './components/VectorCanvas';
import Wallet from './components/Wallet';
import Referral from './components/Referral';
import { getFlightAnalysis } from './services/geminiService';

interface LivePlayerBet {
  username: string;
  amount: number;
  cashedAt?: number;
  isUser?: boolean;
}

type AuthStep = 'form' | 'otp';
type ViewType = 'game' | 'wallet' | 'referral';
type BetMode = 'manual' | 'auto';

const App: React.FC = () => {
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isLogin, setIsLogin] = useState(true);
  const [authForm, setAuthForm] = useState({ mobile: '', password: '', username: '' });
  const [authStep, setAuthStep] = useState<AuthStep>('form');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [showOtpToast, setShowOtpToast] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Game State
  const [gameState, setGameState] = useState<GameState>(GameState.WAITING);
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashValue, setCrashValue] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [aiTip, setAiTip] = useState<string>("Initializing radar...");
  const [countdown, setCountdown] = useState(0);
  
  // Betting State
  const [betMode, setBetMode] = useState<BetMode>('manual');
  const [betAmount, setBetAmount] = useState<number>(100);
  const [autoCashOutValue, setAutoCashOutValue] = useState<number>(2.0);
  const [isAutoBetActive, setIsAutoBetActive] = useState<boolean>(false);
  const [currentBet, setCurrentBet] = useState<Bet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [liveBets, setLiveBets] = useState<LivePlayerBet[]>([]);

  // Sound State
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Navigation
  const [view, setView] = useState<ViewType>('game');

  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  };

  const playTakeOffSound = useCallback(() => {
    if (!soundEnabled || !audioContextRef.current) return;
    const ctx = audioContextRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 2);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 2);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 2);
  }, [soundEnabled]);

  const playCrashSound = () => {
    if (!soundEnabled || !audioContextRef.current) return;
    const ctx = audioContextRef.current;
    
    const bufferSize = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.5);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    
    noise.start();
  };

  const generateLiveBets = useCallback(() => {
    const names = ['Rider_01', 'AceHigh', 'Wolf77', 'SkyKing', 'NeonFlux', 'Z_Pilot', 'CryptoGuru', 'Vortex_X', 'ShadowPlay', 'MaxGains', 'EagleEye', 'BetaTester', 'PixelPro', 'SwiftWin'];
    const count = Math.floor(Math.random() * 8) + 6;
    const newBets: LivePlayerBet[] = [];
    for (let i = 0; i < count; i++) {
      newBets.push({
        username: names[Math.floor(Math.random() * names.length)] + '_' + Math.floor(Math.random() * 99),
        amount: [10, 20, 50, 100, 200, 500, 1000, 5000][Math.floor(Math.random() * 8)],
      });
    }
    setLiveBets(newBets);
  }, []);

  const placeBet = useCallback((amountOverride?: number) => {
    initAudio();
    const finalAmount = amountOverride || betAmount;
    if (!user || user.balance < finalAmount) {
      if (!amountOverride) alert("अपर्याप्त बैलेंस!");
      setIsAutoBetActive(false); // Stop auto bet if balance fails
      return;
    }
    
    const newBalance = user.balance - finalAmount;
    setUser(prev => prev ? { ...prev, balance: newBalance } : null);
    
    const registeredUsers = JSON.parse(localStorage.getItem('v_registered_users') || '{}');
    if (registeredUsers[user.mobile]) {
      registeredUsers[user.mobile].balance = newBalance;
      localStorage.setItem('v_registered_users', JSON.stringify(registeredUsers));
    }

    setCurrentBet({
      amount: finalAmount,
      isCashedOut: false
    });

    setLiveBets(prev => [{
      username: user.username,
      amount: finalAmount,
      isUser: true
    }, ...prev]);
  }, [user, betAmount]);

  const cashOut = useCallback(() => {
    if (!user || !currentBet || currentBet.isCashedOut || gameState !== GameState.FLYING) return;
    
    const winAmount = currentBet.amount * multiplier;
    const newBalance = user.balance + winAmount;
    setUser(prev => prev ? { ...prev, balance: newBalance } : null);

    const registeredUsers = JSON.parse(localStorage.getItem('v_registered_users') || '{}');
    if (registeredUsers[user.mobile]) {
      registeredUsers[user.mobile].balance = newBalance;
      localStorage.setItem('v_registered_users', JSON.stringify(registeredUsers));
    }

    setCurrentBet({
      ...currentBet,
      isCashedOut: true,
      cashedAt: multiplier,
      winAmount
    });

    setLiveBets(prev => prev.map(bet => 
      bet.isUser ? { ...bet, cashedAt: multiplier } : bet
    ));
  }, [user, currentBet, gameState, multiplier]);

  useEffect(() => {
    const savedUser = localStorage.getItem('v_user');
    if (savedUser) setUser(JSON.parse(savedUser));
    
    const savedTxs = localStorage.getItem('v_txs');
    if (savedTxs) setTransactions(JSON.parse(savedTxs));
  }, []);

  useEffect(() => {
    if (user) localStorage.setItem('v_user', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('v_txs', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    let timer: number;
    if (resendTimer > 0) {
      timer = window.setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const sendOtpSimulated = () => {
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(otp);
    setShowOtpToast(true);
    setResendTimer(30);
    setTimeout(() => setShowOtpToast(false), 10000);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    initAudio();

    if (!/^\d{10}$/.test(authForm.mobile)) {
      alert("कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।");
      return;
    }

    const registeredUsersString = localStorage.getItem('v_registered_users');
    const registeredUsers: Record<string, User & { password?: string }> = registeredUsersString 
      ? JSON.parse(registeredUsersString) 
      : {};

    if (!isLogin) {
      if (registeredUsers[authForm.mobile]) {
        alert("यह मोबाइल नंबर पहले से ही रजिस्टर्ड है।");
        return;
      }
      setAuthStep('otp');
      sendOtpSimulated();
    } else {
      const existingUser = registeredUsers[authForm.mobile];
      if (existingUser && existingUser.password === authForm.password) {
        setUser({
          id: existingUser.id,
          mobile: existingUser.mobile,
          username: existingUser.username,
          balance: existingUser.balance
        });
      } else {
        alert("गलत मोबाइल नंबर या पासवर्ड।");
      }
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput === generatedOtp) {
      const registeredUsersString = localStorage.getItem('v_registered_users');
      const registeredUsers: Record<string, User & { password?: string }> = registeredUsersString 
        ? JSON.parse(registeredUsersString) 
        : {};

      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        mobile: authForm.mobile,
        username: authForm.username || `User_${authForm.mobile.slice(-4)}`,
        balance: 25,
      };

      registeredUsers[authForm.mobile] = { ...newUser, password: authForm.password };
      localStorage.setItem('v_registered_users', JSON.stringify(registeredUsers));
      
      setUser(newUser);
      setShowOtpToast(false);
      
      const cashbackTx: Transaction = {
        id: 'cb-' + Date.now(),
        type: 'deposit',
        amount: 25,
        timestamp: Date.now(),
        status: 'completed'
      };
      setTransactions(prev => [...prev, cashbackTx]);
      
      alert("साइन अप सफल! आपको ₹25 कैशबैक बोनस मिला है।");
    } else {
      alert("गलत OTP, कृपया फिर से प्रयास करें।");
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('v_user');
  };

  const startRound = useCallback(() => {
    setGameState(GameState.STARTING);
    setMultiplier(1.0);
    setCurrentBet(null);
    generateLiveBets();
    setCountdown(6); 
    setAiTip("Engines warming up... check systems.");
    
    const randomVal = Math.random();
    // Normal crash distribution
    const crash = Math.max(1.0, 0.99 / (1 - randomVal));
    setCrashValue(crash);

    // Auto Bet Logic
    if (isAutoBetActive) {
      placeBet();
    }

    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimeout(() => {
      setGameState(GameState.FLYING);
      playTakeOffSound();
      setAiTip("We are airborne! Eyes on the radar.");
    }, 6000);
  }, [generateLiveBets, playTakeOffSound, isAutoBetActive, placeBet]);

  useEffect(() => {
    if (gameState === GameState.FLYING) {
      const interval = setInterval(() => {
        setMultiplier(prev => {
          // Adjusting speed to be "normal" and smooth
          // Previously: Math.max(0.01, (prev - 1) * 0.05 + 0.01)
          // New logic for more predictable, "normal" growth:
          const increment = 0.005 + (prev - 1) * 0.008;
          const next = prev + increment;
          
          if (next >= crashValue) {
            clearInterval(interval);
            setGameState(GameState.CRASHED);
            playCrashSound();
            const newHistoryItem: HistoryItem = {
              id: Date.now().toString(),
              multiplier: crashValue,
              timestamp: Date.now()
            };
            setHistory(prevH => [newHistoryItem, ...prevH].slice(0, 20));
            
            getFlightAnalysis(history.map(h => h.multiplier)).then(setAiTip);
            
            setTimeout(startRound, 5000);
            return crashValue;
          }

          setLiveBets(prevBets => prevBets.map(bet => {
            if (!bet.cashedAt && !bet.isUser && Math.random() < 0.015 && next > 1.2) {
              return { ...bet, cashedAt: next };
            }
            return bet;
          }));

          return next;
        });
      }, 50);
      return () => clearInterval(interval);
    }
  }, [gameState, crashValue, history, startRound]);

  // Auto Cash Out Checker
  useEffect(() => {
    if (gameState === GameState.FLYING && 
        currentBet && 
        !currentBet.isCashedOut && 
        multiplier >= autoCashOutValue && 
        autoCashOutValue >= 1.01) {
      cashOut();
    }
  }, [multiplier, gameState, currentBet, autoCashOutValue, cashOut]);

  useEffect(() => {
    if (user && gameState === GameState.WAITING) {
      startRound();
    }
  }, [user, gameState, startRound]);

  if (!user) {
    // Auth screens removed for brevity in this specific file edit, but kept in full context
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0e11] p-4 relative overflow-hidden">
        {showOtpToast && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-sm px-4 animate-in slide-in-from-top duration-500">
             <div className="bg-[#f0b90b] text-black p-4 rounded-2xl shadow-[0_0_30px_rgba(240,185,11,0.4)] border border-yellow-300 flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="bg-black/10 p-2 rounded-xl">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                   </div>
                   <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">System SMS</p>
                      <p className="font-bold text-lg leading-tight">Your VectorX OTP is: <span className="bg-black/10 px-2 rounded-lg">{generatedOtp}</span></p>
                   </div>
                </div>
                <button onClick={() => setShowOtpToast(false)} className="hover:scale-110 transition-transform">
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                   </svg>
                </button>
             </div>
          </div>
        )}

        <div className="bg-[#1e2329] p-8 rounded-3xl border border-gray-800 shadow-2xl w-full max-w-md transform transition-all z-10">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-[#f0b90b] rounded-2xl flex items-center justify-center mb-4 rotate-12 shadow-lg">
              <span className="text-black font-orbitron font-bold text-3xl">VX</span>
            </div>
            <h1 className="text-3xl font-orbitron font-bold tracking-tighter text-white">VECTOR<span className="text-[#f0b90b]">X</span></h1>
            <p className="text-gray-400 text-sm">{authStep === 'otp' ? 'OTP Verification' : 'High-Speed Crash Gaming'}</p>
          </div>

          {authStep === 'form' ? (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Display Name</label>
                  <input
                    type="text"
                    className="w-full bg-[#0b0e11] border border-gray-700 rounded-xl py-4 px-4 text-white focus:outline-none focus:border-[#f0b90b] transition-all"
                    placeholder="sky_walker"
                    value={authForm.username}
                    onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  />
                </div>
              )}
              <div>
                <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Mobile Number</label>
                <div className="relative">
                   <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold border-r border-gray-700 pr-3">+91</div>
                   <input
                    type="tel"
                    required
                    maxLength={10}
                    className="w-full bg-[#0b0e11] border border-gray-700 rounded-xl py-4 pl-16 pr-4 text-white focus:outline-none focus:border-[#f0b90b] transition-all tracking-wider font-bold"
                    placeholder="10 digit number"
                    value={authForm.mobile}
                    onChange={(e) => setAuthForm({ ...authForm, mobile: e.target.value.replace(/\D/g, '') })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Password</label>
                <input
                  type="password"
                  required
                  className="w-full bg-[#0b0e11] border border-gray-700 rounded-xl py-4 px-4 text-white focus:outline-none focus:border-[#f0b90b] transition-all"
                  placeholder="********"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#f0b90b] hover:bg-[#d9a60a] text-black font-bold py-4 rounded-xl shadow-lg transform active:scale-95 transition-all mt-4"
              >
                {isLogin ? 'LOG IN' : 'GET OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
               <div className="bg-[#f0b90b]/5 border border-[#f0b90b]/20 p-4 rounded-xl text-center">
                  <p className="text-gray-400 text-xs">हमने आपके नंबर <b>+91 {authForm.mobile}</b> पर एक 4-अंकों का OTP भेजा है।</p>
               </div>
               <div>
                <label className="block text-gray-400 text-xs font-bold uppercase mb-2 text-center tracking-widest">Enter 4-Digit OTP</label>
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={4}
                  className="w-full bg-[#0b0e11] border border-gray-700 rounded-xl py-5 px-4 text-white text-center text-4xl font-bold tracking-[1.5rem] focus:outline-none focus:border-[#f0b90b] transition-all"
                  placeholder="0000"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#f0b90b] hover:bg-[#d9a60a] text-black font-bold py-4 rounded-xl shadow-lg transform active:scale-95 transition-all"
              >
                VERIFY & SIGN UP
              </button>
              
              <div className="text-center space-y-4">
                 <button
                    type="button"
                    disabled={resendTimer > 0}
                    onClick={sendOtpSimulated}
                    className={`text-sm font-bold uppercase transition-colors ${resendTimer > 0 ? 'text-gray-600 cursor-not-allowed' : 'text-[#f0b90b] hover:text-[#d9a60a]'}`}
                 >
                    {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Resend OTP'}
                 </button>
                 <br />
                 <button
                    type="button"
                    onClick={() => setAuthStep('form')}
                    className="text-gray-500 hover:text-white text-[10px] font-bold uppercase tracking-widest transition-colors"
                  >
                    Change Mobile Number
                  </button>
              </div>
            </form>
          )}

          {authStep === 'form' && (
            <p className="text-center text-gray-500 mt-6 text-sm">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
              <button onClick={() => { setIsLogin(!isLogin); setAuthStep('form'); }} className="text-[#f0b90b] ml-2 font-bold hover:underline">
                {isLogin ? 'Sign Up' : 'Log In'}
              </button>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e11] flex flex-col md:flex-row overflow-hidden">
      <nav className="fixed bottom-0 md:relative md:w-24 bg-[#1e2329] border-t md:border-t-0 md:border-r border-gray-800 flex md:flex-col justify-around md:justify-start items-center p-4 z-50 w-full md:h-screen">
        <div className="hidden md:flex w-12 h-12 bg-[#f0b90b] rounded-xl items-center justify-center mb-12 shadow-lg">
          <span className="text-black font-orbitron font-bold text-xl">VX</span>
        </div>
        
        <button 
          onClick={() => setView('game')}
          className={`flex flex-col items-center gap-1 group transition-all ${view === 'game' ? 'text-[#f0b90b]' : 'text-gray-500 hover:text-white'}`}
        >
          <div className={`p-3 rounded-xl transition-all ${view === 'game' ? 'bg-[#f0b90b]/10' : 'group-hover:bg-white/5'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Play</span>
        </button>

        <button 
          onClick={() => setView('wallet')}
          className={`flex flex-col items-center gap-1 group transition-all mt-0 md:mt-8 ${view === 'wallet' ? 'text-[#f0b90b]' : 'text-gray-500 hover:text-white'}`}
        >
          <div className={`p-3 rounded-xl transition-all ${view === 'wallet' ? 'bg-[#f0b90b]/10' : 'group-hover:bg-white/5'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Wallet</span>
        </button>

        <button 
          onClick={() => setView('referral')}
          className={`flex flex-col items-center gap-1 group transition-all mt-0 md:mt-8 ${view === 'referral' ? 'text-[#f0b90b]' : 'text-gray-500 hover:text-white'}`}
        >
          <div className={`p-3 rounded-xl transition-all ${view === 'referral' ? 'bg-[#f0b90b]/10' : 'group-hover:bg-white/5'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-center">Refer</span>
        </button>

        <button 
          onClick={() => window.location.href = 'mailto:rahuldhankhar256@gmail.com?subject=VectorX Support Request'}
          className="flex flex-col items-center gap-1 group transition-all mt-0 md:mt-8 text-gray-500 hover:text-white"
        >
          <div className="p-3 rounded-xl transition-all group-hover:bg-white/5">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Help</span>
        </button>

        <div className="md:mt-auto">
          <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 p-3">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
             </svg>
          </button>
        </div>
      </nav>

      <main className="flex-1 flex flex-col h-screen overflow-y-auto pb-20 md:pb-0">
        <header className="bg-[#1e2329] px-6 py-4 flex justify-between items-center border-b border-gray-800 shrink-0">
          <div className="flex items-center gap-4">
             <div className="md:hidden w-10 h-10 bg-[#f0b90b] rounded-lg flex items-center justify-center">
                <span className="text-black font-orbitron font-bold text-lg">VX</span>
             </div>
             <div className="hidden sm:block">
                <p className="text-gray-400 text-[10px] uppercase font-bold tracking-widest">Active Player</p>
                <p className="font-bold text-[#f0b90b]">@{user.username}</p>
             </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { initAudio(); setSoundEnabled(!soundEnabled); }}
              className={`p-2 rounded-lg border transition-all ${soundEnabled ? 'text-[#f0b90b] border-[#f0b90b]/20 bg-[#f0b90b]/5' : 'text-gray-500 border-gray-800'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                {soundEnabled ? (
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.982 5.982 0 0115 10a5.982 5.982 0 01-1.414 4.243 1 1 0 11-1.414-1.415A3.987 3.987 0 0013 10a3.987 3.987 0 00-1.172-2.828a1 1 0 010-1.415z" clipRule="evenodd" />
                ) : (
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd" />
                )}
              </svg>
            </button>

            <div className="flex items-center gap-3 bg-[#0b0e11] px-4 py-2 rounded-full border border-gray-800 cursor-pointer hover:border-[#f0b90b] transition-all" onClick={() => setView('wallet')}>
              <div className="w-6 h-6 bg-yellow-500/10 rounded-full flex items-center justify-center text-[#f0b90b]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="font-bold text-white">₹{user.balance.toFixed(2)}</span>
              <div className="bg-[#f0b90b] text-black p-0.5 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
          </div>
        </header>

        {view === 'game' ? (
          <div className="flex-1 p-4 lg:p-8 flex flex-col lg:flex-row gap-6 h-full min-h-0 overflow-hidden">
            <div className="flex-[3] flex flex-col gap-6 overflow-y-auto">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide shrink-0">
                {history.map((h) => (
                  <div key={h.id} className={`shrink-0 px-4 py-1.5 rounded-full font-bold text-xs border ${h.multiplier > 2 ? 'bg-green-500/10 border-green-500/50 text-green-400' : 'bg-red-500/10 border-red-500/50 text-red-400'}`}>
                    {h.multiplier.toFixed(2)}x
                  </div>
                ))}
              </div>

              <div className="relative aspect-video shrink-0">
                <VectorCanvas multiplier={multiplier} gameState={gameState} countdown={countdown} />
                
                <div className="absolute top-4 left-4 flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 max-w-xs">
                  <div className="relative">
                    <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center animate-pulse">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] text-blue-300 font-bold uppercase tracking-widest">Flight AI</p>
                    <p className="text-xs text-white italic">"{aiTip}"</p>
                  </div>
                </div>
              </div>

              <div className="bg-[#1e2329] p-4 lg:p-6 rounded-2xl border border-gray-800 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 shadow-xl shrink-0">
                <div className="space-y-4">
                  <div className="flex bg-[#0b0e11] p-1 rounded-xl border border-gray-700">
                    <button 
                      onClick={() => setBetMode('manual')}
                      className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${betMode === 'manual' ? 'bg-[#f0b90b] text-black shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                      Manual
                    </button>
                    <button 
                      onClick={() => setBetMode('auto')}
                      className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${betMode === 'auto' ? 'bg-[#f0b90b] text-black shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                      Auto
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                       <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Amount</p>
                    </div>
                    <div className="flex items-center gap-2 bg-[#0b0e11] p-1.5 rounded-xl border border-gray-700">
                      <button onClick={() => setBetAmount(prev => Math.max(10, prev - 100))} className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center font-bold text-lg transition-colors">−</button>
                      <div className="flex-1 text-center font-bold text-lg">₹{betAmount}</div>
                      <button onClick={() => setBetAmount(prev => prev + 100)} className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center font-bold text-lg transition-colors">+</button>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[10, 50, 100, 500].map(v => (
                        <button key={v} onClick={() => setBetAmount(v)} className="bg-gray-800/40 hover:bg-gray-700 py-1.5 rounded-lg text-[10px] font-bold transition-colors">₹{v}</button>
                      ))}
                    </div>
                  </div>

                  {betMode === 'auto' && (
                    <div className="space-y-3 pt-2 animate-in slide-in-from-top-2 duration-300">
                      <div className="flex justify-between items-center">
                         <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Auto Cash Out</p>
                      </div>
                      <div className="flex items-center gap-2 bg-[#0b0e11] p-1.5 rounded-xl border border-gray-700">
                        <button onClick={() => setAutoCashOutValue(prev => Math.max(1.01, Number((prev - 0.1).toFixed(2))))} className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center font-bold text-lg transition-colors">−</button>
                        <div className="flex-1 text-center font-bold text-lg">{autoCashOutValue.toFixed(2)}x</div>
                        <button onClick={() => setAutoCashOutValue(prev => Number((prev + 0.1).toFixed(2)))} className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center font-bold text-lg transition-colors">+</button>
                      </div>
                      <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-gray-800/50">
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Enable Auto Bet</span>
                        <button 
                          onClick={() => setIsAutoBetActive(!isAutoBetActive)}
                          className={`w-12 h-6 rounded-full transition-all relative ${isAutoBetActive ? 'bg-green-500' : 'bg-gray-700'}`}
                        >
                          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isAutoBetActive ? 'left-7' : 'left-1'}`}></div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-end">
                  {gameState === GameState.FLYING && currentBet && !currentBet.isCashedOut ? (
                    <button
                      onClick={cashOut}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white font-orbitron font-bold py-10 rounded-2xl shadow-[0_0_30px_rgba(249,115,22,0.4)] flex flex-col items-center group transition-all"
                    >
                      <span className="text-sm opacity-80 group-hover:scale-110 transition-transform uppercase tracking-widest">Cash Out</span>
                      <span className="text-4xl mt-1">₹{(currentBet.amount * multiplier).toFixed(2)}</span>
                    </button>
                  ) : (
                    <button
                      disabled={(gameState !== GameState.WAITING && gameState !== GameState.STARTING) || (currentBet && !currentBet.isCashedOut)}
                      onClick={() => placeBet()}
                      className={`w-full py-10 rounded-2xl font-orbitron font-bold shadow-lg flex flex-col items-center transition-all ${
                        (gameState === GameState.WAITING || gameState === GameState.STARTING) && (!currentBet || currentBet.isCashedOut)
                          ? isAutoBetActive ? 'bg-green-600 text-white border-2 border-green-400 animate-pulse' : 'bg-[#f0b90b] hover:bg-[#d9a60a] text-black animate-pulse'
                          : 'bg-gray-800 text-gray-500 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <span className="text-xs opacity-80 uppercase tracking-widest mb-1">
                        {isAutoBetActive ? 'Auto Bet Enabled' : 'Place Bet'}
                      </span>
                      <span className="text-4xl">₹{betAmount}</span>
                      {betMode === 'auto' && <span className="text-[10px] mt-2 opacity-60">AUTO AT {autoCashOutValue.toFixed(2)}x</span>}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 bg-[#1e2329] rounded-2xl border border-gray-800 overflow-hidden flex flex-col shadow-xl min-w-0">
               <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#161a1e]">
                 <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">All Bets</h3>
                 <span className="flex items-center gap-1.5 text-[10px] text-green-500 font-bold">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
                    {liveBets.length + 120} LIVE
                 </span>
               </div>
               
               <div className="grid grid-cols-4 px-4 py-2 border-b border-gray-800/50 bg-[#1e2329] text-[9px] font-bold text-gray-500 uppercase tracking-tighter">
                  <span className="col-span-1">Player</span>
                  <span className="col-span-1 text-center">Bet (₹)</span>
                  <span className="col-span-1 text-center">Mult</span>
                  <span className="col-span-1 text-right">Win (₹)</span>
               </div>

               <div className="flex-1 overflow-y-auto p-1 space-y-1 custom-scrollbar">
                  {liveBets.map((p, i) => (
                    <div 
                      key={i} 
                      className={`grid grid-cols-4 items-center px-3 py-2 rounded-lg border transition-all ${
                        p.isUser 
                          ? 'bg-[#f0b90b]/10 border-[#f0b90b]/30 shadow-[0_0_10px_rgba(240,185,11,0.1)]' 
                          : 'bg-[#0b0e11] border-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <div className="col-span-1 flex items-center gap-2 min-w-0">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${p.isUser ? 'bg-[#f0b90b] text-black' : 'bg-gray-700 text-gray-300'}`}>
                           <span className="text-[8px] font-bold">{p.username[0].toUpperCase()}</span>
                        </div>
                        <span className={`text-[10px] truncate font-bold ${p.isUser ? 'text-[#f0b90b]' : 'text-gray-300'}`}>
                          {p.isUser ? 'YOU' : p.username}
                        </span>
                      </div>

                      <div className="col-span-1 text-center">
                        <span className="text-[10px] font-bold text-white">₹{p.amount}</span>
                      </div>

                      <div className="col-span-1 text-center">
                        {p.cashedAt ? (
                          <span className="text-[10px] text-green-500 font-bold px-1.5 py-0.5 rounded bg-green-500/10">
                            {p.cashedAt.toFixed(2)}x
                          </span>
                        ) : (
                          <span className="text-[10px] text-gray-600">...</span>
                        )}
                      </div>

                      <div className="col-span-1 text-right">
                        {p.cashedAt ? (
                          <span className="text-[10px] font-bold text-green-400">
                            +₹{(p.amount * p.cashedAt).toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-[9px] text-yellow-500/40 italic">flying</span>
                        )}
                      </div>
                    </div>
                  ))}
               </div>
               
               <div className="p-3 bg-[#161a1e] border-t border-gray-800 flex justify-between items-center shrink-0">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Total Round Bets</span>
                  <span className="text-xs font-bold text-[#f0b90b]">₹{liveBets.reduce((acc, curr) => acc + curr.amount, 0).toLocaleString()}</span>
               </div>
            </div>
          </div>
        ) : view === 'wallet' ? (
          <div className="flex-1 p-8 overflow-y-auto">
            <Wallet 
              user={user} 
              onUpdateUser={setUser} 
              transactions={transactions}
              onAddTransaction={(tx) => setTransactions(prev => [...prev, tx])}
            />
          </div>
        ) : (
          <div className="flex-1 p-8 overflow-y-auto">
             <Referral 
               user={user} 
               onUpdateUser={setUser}
               onAddTransaction={(tx) => setTransactions(prev => [...prev, tx])}
             />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
