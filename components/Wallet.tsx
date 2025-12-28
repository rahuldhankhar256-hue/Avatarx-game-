
import React, { useState } from 'react';
import { User, Transaction } from '../types';

interface WalletProps {
  user: User;
  onUpdateUser: (user: User) => void;
  transactions: Transaction[];
  onAddTransaction: (t: Transaction) => void;
}

const Wallet: React.FC<WalletProps> = ({ user, onUpdateUser, transactions, onAddTransaction }) => {
  const [amount, setAmount] = useState<string>('');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [copied, setCopied] = useState(false);
  
  // Bank Details for Withdrawal
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [ifscCode, setIfscCode] = useState<string>('');
  const [holderName, setHolderName] = useState<string>('');
  const [bankName, setBankName] = useState<string>('');

  const [tab, setTab] = useState<'deposit' | 'withdrawal'>('deposit');
  const [step, setStep] = useState<number>(0); 
  const [isProcessing, setIsProcessing] = useState(false);

  // User provided UPI ID
  const upiId = "9660279801-4@ybl"; 
  // User provided QR Code Image URL (Assuming this matches the high-quality upload)
  const qrImageUrl = "https://i.imgur.com/8m5XNlM.png";

  const copyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAction = () => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) {
      alert("कृपया एक वैध राशि दर्ज करें।");
      return;
    }

    if (tab === 'deposit') {
      if (val < 10) {
        alert("न्यूनतम जमा ₹10 है।");
        return;
      }
      setStep(1);
    } else if (tab === 'withdrawal') {
      if (val > user.balance) {
        alert("अपर्याप्त राशि!");
        return;
      }
      if (val < 110) {
        alert("न्यूनतम निकासी ₹110 है।");
        return;
      }
      setStep(1);
    }
  };

  const handleUtrSubmit = () => {
    if (utrNumber.length < 10) {
      alert("कृपया सही 12-अंकों का UTR नंबर दर्ज करें।");
      return;
    }
    completeTransaction(parseFloat(amount));
  };

  const handleWithdrawalSubmit = async () => {
    if (!accountNumber || !ifscCode || !holderName || !bankName) {
      alert("कृपया सभी बैंक विवरण भरें।");
      return;
    }
    setIsProcessing(true);
    const val = parseFloat(amount);
    
    // Simulating admin notification via formspree or similar
    try {
      await fetch(`https://formspree.io/f/mqakevve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: `WITHDRAWAL REQUEST - ${user.username}`,
          amount: `₹${val}`,
          bank: bankName,
          acc: accountNumber,
          ifsc: ifscCode,
          holder: holderName,
          mobile: user.mobile
        })
      });
    } catch (e) {
      console.error("Admin notification failed", e);
    }

    completeTransaction(val);
    setIsProcessing(false);
  };

  const completeTransaction = (val: number) => {
    const newBalance = tab === 'deposit' ? user.balance + val : user.balance - val;
    onUpdateUser({ ...user, balance: newBalance });

    const newTx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      type: tab,
      amount: val,
      timestamp: Date.now(),
      status: 'completed'
    };
    onAddTransaction(newTx);
    resetFlow();
    alert(tab === 'deposit' ? '₹' + val + ' जमा सफल!' : '₹' + val + ' निकासी अनुरोध सफल!');
  };

  const resetFlow = () => {
    setStep(0);
    setAmount('');
    setUtrNumber('');
    setAccountNumber('');
    setIfscCode('');
    setHolderName('');
    setBankName('');
  };

  return (
    <div className="bg-[#1e2329] p-6 rounded-[2rem] border border-gray-800 shadow-2xl max-w-md w-full mx-auto relative overflow-hidden transition-all duration-500">
      {/* Premium background effects */}
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#f0b90b]/10 rounded-full blur-[80px]"></div>
      <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-blue-500/5 rounded-full blur-[80px]"></div>
      
      <div className="flex justify-between items-center mb-8 relative z-10">
        <div>
          <h2 className="text-2xl font-orbitron font-bold text-white tracking-tighter">FINANCE HUB</h2>
          <div className="flex items-center gap-1.5 mt-1">
             <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
             <span className="text-[9px] text-gray-500 font-bold uppercase tracking-[0.2em]">SSL Secured Payment</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-gray-500 text-[9px] uppercase font-bold tracking-widest mb-1 opacity-60">Balance</p>
          <div className="bg-[#0b0e11] px-4 py-2 rounded-2xl border border-gray-800 shadow-inner">
             <p className="text-xl font-bold font-orbitron text-[#f0b90b]">₹{user.balance.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="flex bg-[#0b0e11] p-1.5 rounded-2xl mb-8 border border-gray-800 shadow-lg relative z-10">
        <button
          onClick={() => { setTab('deposit'); setStep(0); }}
          className={`flex-1 py-3.5 rounded-xl transition-all text-xs font-bold uppercase tracking-widest ${tab === 'deposit' ? 'bg-[#f0b90b] text-black shadow-[0_5px_15px_rgba(240,185,11,0.3)] scale-[1.02]' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Add Cash
        </button>
        <button
          onClick={() => { setTab('withdrawal'); setStep(0); }}
          className={`flex-1 py-3.5 rounded-xl transition-all text-xs font-bold uppercase tracking-widest ${tab === 'withdrawal' ? 'bg-[#f0b90b] text-black shadow-[0_5px_15px_rgba(240,185,11,0.3)] scale-[1.02]' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Withdraw
        </button>
      </div>

      {step === 0 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 relative z-10">
          <div>
            <div className="flex justify-between items-end mb-3 px-1">
              <label className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.2em]">Enter Amount</label>
              <div className="flex items-center gap-2">
                 <span className="text-[9px] text-gray-600 font-bold uppercase tracking-tighter">Quick Select</span>
                 <div className="h-px w-8 bg-gray-800"></div>
              </div>
            </div>
            <div className="relative group">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 text-3xl font-bold text-[#f0b90b] z-20">₹</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-[#0b0e11] border-2 border-gray-800 rounded-[1.5rem] py-6 pl-12 pr-6 text-white font-bold text-4xl focus:outline-none focus:border-[#f0b90b] transition-all relative z-10 placeholder:text-gray-800"
                placeholder="0"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-4 gap-2">
            {[100, 300, 500, 1000].map((v) => (
              <button
                key={v}
                onClick={() => setAmount(v.toString())}
                className="bg-gray-800/20 border border-gray-800 hover:bg-gray-800/40 hover:border-[#f0b90b]/30 text-[10px] font-bold py-3.5 rounded-xl transition-all text-gray-400 active:scale-95"
              >
                +₹{v}
              </button>
            ))}
          </div>

          <button
            onClick={handleAction}
            className="w-full bg-[#f0b90b] hover:bg-[#d9a60a] text-black font-bold py-5 rounded-2xl shadow-[0_10px_30px_rgba(240,185,11,0.4)] transform active:scale-95 transition-all mt-4 uppercase tracking-[0.2em] text-sm flex items-center justify-center gap-2 group"
          >
            {tab === 'deposit' ? 'Proceed to Pay' : 'Next Step'}
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      )}

      {/* HIGH QUALITY DEPOSIT UI */}
      {tab === 'deposit' && step === 1 && (
        <div className="space-y-6 text-center animate-in zoom-in-95 duration-500 relative z-10">
          <div className="relative inline-block group">
            <div className="absolute -inset-2 bg-gradient-to-r from-[#f0b90b] to-yellow-500 rounded-[2.8rem] blur-xl opacity-10 group-hover:opacity-20 transition duration-1000 animate-pulse"></div>
            <div className="relative bg-white p-4 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-4 border-[#0b0e11]">
              <div className="w-64 h-64 bg-white flex items-center justify-center relative overflow-hidden rounded-3xl">
                 <img 
                   src={qrImageUrl} 
                   alt="PhonePe QR" 
                   className="w-full h-full object-contain p-2"
                   onError={(e) => { (e.target as HTMLImageElement).src = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=9660279801-4@ybl"; }}
                 />
                 {/* Premium Laser Scanner */}
                 <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[#f0b90b] to-transparent shadow-[0_0_20px_#f0b90b] animate-[scan_2.5s_infinite_linear]"></div>
              </div>
            </div>
            
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2.5 bg-[#0b0e11] px-5 py-2.5 rounded-full border border-gray-800 shadow-2xl">
               <img src="https://cdn.worldvectorlogo.com/logos/phonepe-1.svg" className="h-4 w-4" alt="PhonePe" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/f/f2/Google_Pay_Logo.svg" className="h-4 w-6" alt="GPay" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg" className="h-3 w-8" alt="Paytm" />
            </div>
          </div>
          
          <style>{`
            @keyframes scan {
              0% { top: 0%; opacity: 0; }
              10% { opacity: 1; }
              90% { opacity: 1; }
              100% { top: 100%; opacity: 0; }
            }
          `}</style>

          <div className="bg-[#0b0e11] p-5 rounded-3xl border border-gray-800 shadow-inner space-y-4">
            <div className="flex justify-between items-center px-1">
               <div className="flex flex-col items-start">
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">Merchant ID</span>
                  <p className="text-white font-mono text-xs font-bold tracking-tight">{upiId}</p>
               </div>
               <button onClick={copyUpi} className={`flex items-center gap-2 text-[10px] font-bold px-4 py-2 rounded-xl transition-all ${copied ? 'bg-green-500 text-white' : 'bg-[#f0b90b] text-black active:scale-95'}`}>
                  {copied ? (
                    <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg> COPIED</>
                  ) : (
                    <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg> COPY ID</>
                  )}
               </button>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              onClick={() => setStep(2)}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4.5 rounded-[1.5rem] shadow-[0_10px_20px_rgba(22,163,74,0.3)] transform active:scale-95 transition-all uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2"
            >
              Paid? Enter Reference No.
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            </button>
            <button onClick={resetFlow} className="text-gray-500 text-[9px] font-bold uppercase hover:text-red-400 transition-colors tracking-widest">Cancel Transaction</button>
          </div>
        </div>
      )}

      {tab === 'deposit' && step === 2 && (
        <div className="space-y-6 animate-in slide-in-from-right duration-500 relative z-10">
          <div className="text-center bg-[#f0b90b]/5 p-8 rounded-[2rem] border border-[#f0b90b]/10 shadow-inner">
             <div className="w-20 h-20 bg-gradient-to-br from-[#f0b90b] to-yellow-600 text-black rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 shadow-[0_15px_30px_rgba(240,185,11,0.4)] transform rotate-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
             </div>
             <h3 className="text-2xl font-bold text-white mb-2">Almost Done!</h3>
             <p className="text-gray-500 text-[10px] uppercase tracking-[0.2em] leading-relaxed">Enter your 12-digit UTR number from the payment confirmation screen.</p>
          </div>

          <div className="space-y-3">
            <label className="text-gray-500 text-[9px] font-bold uppercase ml-2 tracking-widest opacity-60">12-Digit Transaction Reference (UTR)</label>
            <input
              type="text"
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, '').slice(0, 12))}
              className="w-full bg-[#0b0e11] border-2 border-gray-800 rounded-[1.2rem] py-5 px-6 text-white font-mono text-center text-3xl tracking-[0.4em] focus:outline-none focus:border-[#f0b90b] transition-all shadow-inner"
              placeholder="000000000000"
            />
          </div>

          <button
            onClick={handleUtrSubmit}
            className="w-full bg-[#f0b90b] hover:bg-[#d9a60a] text-black font-bold py-5 rounded-[1.5rem] shadow-xl transform active:scale-95 transition-all uppercase tracking-[0.2em] text-sm"
          >
            Submit for Approval
          </button>
          <button onClick={() => setStep(1)} className="w-full text-gray-600 text-[9px] font-bold uppercase hover:text-white py-2 tracking-widest">Go Back to QR</button>
        </div>
      )}

      {/* WITHDRAWAL UI */}
      {tab === 'withdrawal' && step === 1 && (
        <div className="space-y-5 animate-in slide-in-from-bottom duration-500 relative z-10">
          <div className="text-center mb-6 bg-blue-500/5 p-6 rounded-3xl border border-blue-500/10">
             <h3 className="text-xl font-bold text-white mb-1">Bank Settlement</h3>
             <p className="text-[#f0b90b] text-[10px] font-bold uppercase tracking-[0.2em]">Withdrawing: ₹{amount}</p>
          </div>

          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {[
              { label: "Account Holder Name", val: holderName, set: setHolderName, placeholder: "As per Passbook" },
              { label: "Bank Name", val: bankName, set: setBankName, placeholder: "SBI, HDFC, ICICI, etc." },
              { label: "Account Number", val: accountNumber, set: setAccountNumber, placeholder: "12 to 16 Digits" },
              { label: "IFSC Code", val: ifscCode, set: (v: string) => setIfscCode(v.toUpperCase()), placeholder: "SBIN000XXXX" },
            ].map((field, idx) => (
              <div key={idx} className="space-y-1.5">
                <label className="block text-gray-500 text-[9px] font-bold uppercase ml-1 tracking-widest opacity-60">{field.label}</label>
                <input
                  type="text"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full bg-[#0b0e11] border border-gray-800 rounded-xl py-4.5 px-5 text-white focus:outline-none focus:border-[#f0b90b] transition-all text-sm placeholder:text-gray-800"
                  placeholder={field.placeholder}
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleWithdrawalSubmit}
            disabled={isProcessing}
            className="w-full bg-[#f0b90b] text-black font-bold py-5 rounded-[1.5rem] shadow-xl transform active:scale-95 transition-all mt-4 uppercase tracking-[0.2em] text-sm"
          >
            {isProcessing ? 'Verifying...' : 'Submit Request'}
          </button>
          <button onClick={() => setStep(0)} className="w-full text-gray-600 text-[9px] font-bold uppercase py-2 tracking-widest">Modify Amount</button>
        </div>
      )}

      {/* History Log Section */}
      <div className="mt-10 relative z-10 border-t border-gray-800/50 pt-8">
        <div className="flex justify-between items-center mb-5 px-1">
           <h3 className="text-gray-500 text-[10px] font-bold uppercase tracking-[0.3em]">System Logs</h3>
           <div className="flex items-center gap-2">
              <span className="text-[8px] text-gray-700 font-bold uppercase">Recent</span>
              <div className="w-12 h-px bg-gray-800"></div>
           </div>
        </div>
        <div className="max-h-48 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
          {transactions.length === 0 ? (
            <div className="py-12 text-center opacity-10">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
               </svg>
               <p className="text-[9px] font-bold uppercase tracking-[0.2em]">Transaction Registry Empty</p>
            </div>
          ) : (
            transactions.slice().reverse().map((tx) => (
              <div key={tx.id} className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-gray-800/50 hover:border-gray-700 transition-all group">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-[0.8rem] flex items-center justify-center transition-transform group-hover:scale-110 ${tx.type === 'deposit' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {tx.type === 'deposit' ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                      )}
                    </svg>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-white capitalize tracking-widest">{tx.type}</p>
                    <p className="text-[8px] text-gray-600 font-mono mt-0.5">{new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                  </div>
                </div>
                <div className="text-right">
                   <p className={`font-orbitron font-bold text-sm ${tx.type === 'deposit' ? 'text-green-500' : 'text-red-500'}`}>
                    {tx.type === 'deposit' ? '+' : '-'}₹{tx.amount.toFixed(2)}
                  </p>
                  <p className="text-[7px] text-gray-700 font-bold uppercase tracking-tighter">SUCCESS</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Wallet;
