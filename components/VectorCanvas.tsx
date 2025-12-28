
import React, { useEffect, useRef } from 'react';
import { GameState } from '../types';

interface VectorCanvasProps {
  multiplier: number;
  gameState: GameState;
  countdown?: number;
}

const VectorCanvas: React.FC<VectorCanvasProps> = ({ multiplier, gameState, countdown }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const padding = 50;

      // Draw Grid
      ctx.strokeStyle = '#1e2329';
      ctx.lineWidth = 1;
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (height / 10) * i);
        ctx.lineTo(width, (height / 10) * i);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo((width / 10) * i, 0);
        ctx.lineTo((width / 10) * i, height);
        ctx.stroke();
      }

      // Draw Heading Compass (HUD) - Top Right
      const compassX = width - 80;
      const compassY = 80;
      const compassSize = 50;

      // Outer Circle
      ctx.strokeStyle = 'rgba(240, 185, 11, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(compassX, compassY, compassSize, 0, Math.PI * 2);
      ctx.stroke();

      // Rotation calculation based on multiplier
      const rotation = (multiplier - 1) * 20; // 20 degrees per multiplier unit
      
      // Draw Compass Rose
      ctx.save();
      ctx.translate(compassX, compassY);
      ctx.rotate((rotation * Math.PI) / 180);
      
      // North Marker (Uttar)
      ctx.fillStyle = '#f0b90b';
      ctx.font = 'bold 12px Orbitron';
      ctx.textAlign = 'center';
      ctx.fillText('N', 0, -compassSize + 15);
      
      // Markers every 90 degrees
      ctx.strokeStyle = 'rgba(240, 185, 11, 0.5)';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -compassSize);
        ctx.lineTo(0, -compassSize + 10);
        ctx.stroke();
      }
      ctx.restore();

      // Heading Readout
      ctx.fillStyle = '#f0b90b';
      ctx.font = 'bold 10px Orbitron';
      ctx.textAlign = 'center';
      ctx.fillText(`${(rotation % 360).toFixed(0)}° HEADING`, compassX, compassY + compassSize + 15);

      if (gameState === GameState.FLYING || gameState === GameState.CRASHED) {
        // Draw the curve
        const curveProgress = Math.min(1, (multiplier - 1) / 10);
        const endX = padding + (width - padding * 2) * curveProgress;
        const endY = height - padding - (height - padding * 2) * Math.pow(curveProgress, 1.5);

        // Gradient for the trail
        const gradient = ctx.createLinearGradient(padding, height - padding, endX, endY);
        gradient.addColorStop(0, 'rgba(240, 185, 11, 0)');
        gradient.addColorStop(1, 'rgba(240, 185, 11, 0.4)');

        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        const cpX = padding + (endX - padding) / 2;
        const cpY = height - padding;
        ctx.quadraticCurveTo(cpX, cpY, endX, endY);
        ctx.lineTo(endX, height - padding);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        ctx.quadraticCurveTo(cpX, cpY, endX, endY);
        
        ctx.strokeStyle = gameState === GameState.CRASHED ? '#ff3b30' : '#f0b90b';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Draw Glow
        if (gameState !== GameState.CRASHED) {
          ctx.shadowBlur = 15;
          ctx.shadowColor = '#f0b90b';
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Draw Vector Icon (Rocket/Plane)
        ctx.fillStyle = gameState === GameState.CRASHED ? '#ff3b30' : '#f0b90b';
        ctx.beginPath();
        ctx.arc(endX, endY, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Flight Vector Line
        if (gameState === GameState.FLYING) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = 'rgba(240, 185, 11, 0.3)';
          ctx.beginPath();
          ctx.moveTo(endX, endY);
          ctx.lineTo(width, endY - (height - endY) * 0.5);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      animationFrame = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrame);
  }, [multiplier, gameState]);

  return (
    <div className="relative w-full h-full bg-[#161a1e] rounded-xl overflow-hidden border border-gray-800">
      <canvas
        ref={canvasRef}
        width={800}
        height={400}
        className="w-full h-full"
      />
      
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        {gameState === GameState.WAITING && (
          <div className="text-gray-400 font-orbitron text-xl animate-pulse">WAITING FOR NEXT ROUND...</div>
        )}
        {gameState === GameState.STARTING && (
          <div className="flex flex-col items-center">
             <div className="text-yellow-500 font-orbitron text-2xl mb-4 animate-pulse uppercase tracking-widest">Takeoff in</div>
             <div className="text-white font-orbitron text-8xl drop-shadow-[0_0_30px_rgba(240,185,11,0.6)]">
                {countdown}
             </div>
          </div>
        )}
        {(gameState === GameState.FLYING || gameState === GameState.CRASHED) && (
          <div className={`font-orbitron text-6xl md:text-8xl transition-colors duration-300 ${gameState === GameState.CRASHED ? 'text-red-500' : 'text-white'}`}>
            {multiplier.toFixed(2)}x
          </div>
        )}
        {gameState === GameState.CRASHED && (
          <div className="text-red-500 font-orbitron text-2xl mt-4 bg-red-500/10 px-6 py-2 rounded-full border border-red-500/50">
            CRASHED!
          </div>
        )}
      </div>
      
      {/* HUD Info Bottom Left */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-1">
         <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Signal Stable</span>
         </div>
         <div className="text-[10px] text-gray-600 font-mono">LAT: 28.6139° N | LON: 77.2090° E</div>
      </div>
    </div>
  );
};

export default VectorCanvas;
