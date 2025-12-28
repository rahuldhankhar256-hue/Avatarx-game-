
import React, { useState } from 'react';
import { User, Transaction } from '../types';

interface ReferralProps {
  user: User;
  onUpdateUser: (user: User) => void;
  onAddTransaction: (t: Transaction) => void;
}

const Referral: React.FC<ReferralProps> = ({ user, onUpdateUser, onAddTransaction }) => {
  const [copied, setCopied] = useState(false);
  const referralCode = `VX${user.mobile.slice(-6)}`;
  const referralLink = `https://vectorx.game/join?ref=${referralCode}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const simulateReferral = () => {
    const bonus = 35;
    const newBalance = user.balance + bonus;
    onUpdateUser({ ...user, balance: newBalance });

    const newTx: Transaction = {
      id: 'ref-' + Math.random().toString(36).substr(2, 9),
      type: 'referral',
      amount: bonus,
      timestamp: Date.now(),
      status: 'completed'
    };
    onAddTransaction(newTx);
    alert("बधाई हो! एक दोस्त आपके लिंक से जुड़ा। आपको ₹35 कैशबैक मिला है।");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-gradient-to-br from-[#1e2329] to-[#0b0e11] p-8 rounded-3xl border border-gray-800 shadow-2xl relative overflow-hidden">
        {/* Decorative Background Element */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#f0b90b]/5 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="w-32 h-32 bg-[#f0b90b] rounded-3xl rotate-12 flex items-center justify-center shadow-[0_0_50px_rgba(240,185,11,0.3)] shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-black -rotate-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
          </div>
          
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-orbitron font-bold text-white mb-2">REFER & <span className="text-[#f0b90b]">EARN</span></h2>
            <p className="text-gray-400 text-sm mb-4 leading-relaxed">
              अपने दोस्तों को VectorX पर आमंत्रित करें और हर सफल जॉइनिंग पर पाएं <span className="text-white font-bold">₹35 कैशबैक</span> सीधे आपके वॉलेट में!
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-4">
              <div className="bg-black/40 px-4 py-2 rounded-xl border border-gray-800">
                <p className="text-[10px] text-gray-500 uppercase font-bold">Your Code</p>
                <p className="text-lg font-orbitron font-bold text-[#f0b90b]">{referralCode}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#1e2329] p-6 rounded-2xl border border-gray-800">
          <label className="block text-gray-500 text-[10px] font-bold uppercase mb-3 tracking-widest">Share Your Link</label>
          <div className="flex gap-2">
            <input 
              readOnly 
              value={referralLink}
              className="flex-1 bg-black/40 border border-gray-700 rounded-xl px-4 py-3 text-xs text-gray-400 focus:outline-none"
            />
            <button 
              onClick={copyToClipboard}
              className={`px-6 py-3 rounded-xl font-bold text-xs transition-all ${copied ? 'bg-green-500 text-white' : 'bg-[#f0b90b] text-black hover:bg-[#d9a60a]'}`}
            >
              {copied ? 'COPIED!' : 'COPY'}
            </button>
          </div>
        </div>

        <div className="bg-[#1e2329] p-6 rounded-2xl border border-gray-800 flex flex-col justify-center">
           <button 
             onClick={simulateReferral}
             className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-3 group"
           >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#f0b90b] group-hover:scale-125 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
             </svg>
             Simulate Friend Joined
           </button>
           <p className="text-[9px] text-gray-600 text-center mt-2 uppercase font-bold tracking-tighter">Demo purposes only</p>
        </div>
      </div>

      <div className="bg-[#1e2329] p-6 rounded-2xl border border-gray-800">
        <h3 className="text-sm font-bold text-white mb-6 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#f0b90b]" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          How it works?
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="w-8 h-8 bg-[#f0b90b]/20 text-[#f0b90b] rounded-full flex items-center justify-center font-bold text-sm">1</div>
            <p className="text-xs font-bold text-gray-300">Share Link</p>
            <p className="text-[11px] text-gray-500">अपने दोस्तों को अपना यूनिक रेफरल लिंक भेजें।</p>
          </div>
          <div className="space-y-2">
             <div className="w-8 h-8 bg-[#f0b90b]/20 text-[#f0b90b] rounded-full flex items-center justify-center font-bold text-sm">2</div>
             <p className="text-xs font-bold text-gray-300">Friend Joins</p>
             <p className="text-[11px] text-gray-500">आपका दोस्त रजिस्टर करता है और पहला गेम खेलता है।</p>
          </div>
          <div className="space-y-2">
             <div className="w-8 h-8 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center font-bold text-sm">3</div>
             <p className="text-xs font-bold text-gray-300">Get ₹35 Cash</p>
             <p className="text-[11px] text-gray-500">तुरंत ₹35 कैशबैक आपके वॉलेट में क्रेडिट हो जाएगा।</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Referral;
