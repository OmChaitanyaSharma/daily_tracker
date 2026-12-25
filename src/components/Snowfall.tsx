import { useEffect, useRef } from 'react';

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const setupCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupCanvas();

    // Subtle crystalline dust / winter motes instead of heavy glyph characters
    const numParticles = 34;
    const particles: Array<{
      x: number;
      y: number;
      radius: number;
      speed: number;
      wind: number;
      opacity: number;
      phase: number;
    }> = [];

    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.4 + 0.5,
        speed: Math.random() * 0.24 + 0.08,
        wind: (Math.random() - 0.5) * 0.14,
        opacity: Math.random() * 0.24 + 0.06,
        phase: Math.random() * Math.PI * 2
      });
    }

    const handleResize = () => {
      setupCanvas();
    };

    window.addEventListener('resize', handleResize);

    let animationFrameId: number;
    let tick = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.008;

      const textMain = getComputedStyle(document.documentElement).getPropertyValue('--text-main').trim();
      const rgbMatch = textMain.startsWith('#') && textMain.length === 7
        ? `${parseInt(textMain.slice(1, 3), 16)}, ${parseInt(textMain.slice(3, 5), 16)}, ${parseInt(textMain.slice(5, 7), 16)}`
        : '192, 202, 245';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const shimmer = 0.75 + 0.25 * Math.sin(tick + p.phase);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgbMatch}, ${(p.opacity * shimmer).toFixed(3)})`;
        ctx.fill();

        p.y += p.speed;
        p.x += p.wind + Math.sin(tick * 0.7 + p.phase) * 0.08;

        if (p.y > height + 6) {
          p.y = -6;
          p.x = Math.random() * width;
        }
        if (p.x > width + 6) p.x = -6;
        if (p.x < -6) p.x = width + 6;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 opacity-70"
      aria-hidden="true"
    />
  );
}
