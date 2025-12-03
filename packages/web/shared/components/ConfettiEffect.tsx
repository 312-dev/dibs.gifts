'use client';

import React, { useEffect, useRef, useCallback } from 'react';

type ConfettiVariant = 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves';
type ShapeType = 'snowflake' | 'leaf' | 'confetti-scrap' | 'square';

interface ConfettiEffectProps {
  variant?: ConfettiVariant;
  duration?: number;
  buttonRect?: DOMRect;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  life: number;
  maxLife: number;
  size: number;
  color?: string;
  shapeType: ShapeType;
  shapeVariant: number;
  swayOffset?: number;
  swayFrequency?: number;
}

export const ConfettiEffect: React.FC<ConfettiEffectProps> = ({
  variant = 'confetti-pink',
  duration,
  buttonRect,
}) => {
  const effectDuration = duration ?? (variant === 'leaves' ? 3000 : 3000);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationIdRef = useRef<number | undefined>(undefined);
  const startTimeRef = useRef<number>(Date.now());

  const getParticleConfig = useCallback(
    (
      variant: ConfettiVariant
    ): {
      colors: string[];
      shapeType: ShapeType;
      gravity: number;
      wind: number;
      spawnRate: number;
    } => {
      switch (variant) {
        case 'confetti-pink':
          return {
            colors: ['#ec4899', '#f472b6', '#fbcfe8', '#fce7f3'],
            shapeType: 'confetti-scrap',
            gravity: 0.3,
            wind: 0.1,
            spawnRate: 0.6,
          };
        case 'confetti-blue':
          return {
            colors: ['#3b82f6', '#60a5fa', '#93c5fd', '#dbeafe'],
            shapeType: 'confetti-scrap',
            gravity: 0.3,
            wind: 0.1,
            spawnRate: 0.6,
          };
        case 'confetti-multi':
          return {
            colors: ['#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f97316', '#06b6d4'],
            shapeType: 'confetti-scrap',
            gravity: 0.3,
            wind: 0.1,
            spawnRate: 0.6,
          };
        case 'snowfall':
          return {
            colors: ['#ffffff', '#f0f9ff', '#f8fafc'],
            shapeType: 'snowflake',
            gravity: 0.05,
            wind: 0.02,
            spawnRate: 0.4,
          };
        case 'leaves':
          return {
            colors: ['#b91c1c', '#c2410c', '#c26f23', '#a16207', '#7c2d12', '#431407', '#92400e'],
            shapeType: 'leaf',
            gravity: 0.04,
            wind: 0.02,
            spawnRate: 0.35,
          };
        default:
          return {
            colors: ['#ec4899'],
            shapeType: 'confetti-scrap',
            gravity: 0.3,
            wind: 0.1,
            spawnRate: 0.6,
          };
      }
    },
    []
  );

  const drawSnowflake = useCallback((ctx: CanvasRenderingContext2D, size: number, variant: number) => {
    const numArms = 6;
    const lines = 3;
    ctx.save();

    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = Math.max(1, size / 12);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let arm = 0; arm < numArms; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      for (let line = 0; line < lines; line++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const lineLength = (size / 2) * (1 - line * 0.3);
        ctx.lineTo(0, lineLength);
        ctx.stroke();

        const branchCount = 4 - line;
        for (let branch = 0; branch < branchCount; branch++) {
          const branchAngle = ((branch + 1) * Math.PI) / (branchCount + 2);
          const branchLength = lineLength * 0.6;
          ctx.beginPath();
          ctx.moveTo(0, lineLength);
          ctx.lineTo(Math.sin(branchAngle) * branchLength, lineLength + Math.cos(branchAngle) * branchLength);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    ctx.restore();
  }, []);

  const drawLeaf = useCallback((ctx: CanvasRenderingContext2D, size: number, variant: number) => {
    ctx.save();

    const leafVariants = [
      () => {
        // Oak leaf shape
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.bezierCurveTo(size / 3, -size / 3, size / 3, 0, 0, size / 2);
        ctx.bezierCurveTo(-size / 3, 0, -size / 3, -size / 3, 0, -size / 2);
        ctx.fill();
        ctx.stroke();
      },
      () => {
        // Maple leaf shape
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        const angle = Math.PI / 5;
        for (let i = 0; i < 5; i++) {
          const x = Math.sin(angle * i - Math.PI / 2) * (size / 2);
          const y = Math.cos(angle * i - Math.PI / 2) * (size / 2);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      },
      () => {
        // Elliptical leaf
        ctx.beginPath();
        ctx.ellipse(0, 0, size / 3, size / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.lineTo(0, size / 2);
        ctx.stroke();
      },
    ];

    ctx.fillStyle = ctx.fillStyle;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = Math.max(0.5, size / 20);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    leafVariants[variant % leafVariants.length]();
    ctx.restore();
  }, []);

  const drawConfettiScrap = useCallback((ctx: CanvasRenderingContext2D, size: number, variant: number) => {
    ctx.save();

    const scrapVariants = [
      () => {
        // Irregular rectangle
        ctx.beginPath();
        ctx.moveTo(-size / 2 + 2, -size / 3);
        ctx.lineTo(size / 2 - 1, -size / 3 + 2);
        ctx.lineTo(size / 2 - 2, size / 3 - 1);
        ctx.lineTo(-size / 2 + 1, size / 3 + 1);
        ctx.closePath();
        ctx.fill();
      },
      () => {
        // Wavy rectangle
        ctx.beginPath();
        ctx.moveTo(-size / 2, -size / 3);
        for (let i = -size / 2; i < size / 2; i += 4) {
          ctx.lineTo(i, -size / 3 + Math.sin(i) * 2);
        }
        ctx.lineTo(size / 2, size / 3);
        for (let i = size / 2; i > -size / 2; i -= 4) {
          ctx.lineTo(i, size / 3 - Math.sin(i) * 2);
        }
        ctx.closePath();
        ctx.fill();
      },
      () => {
        // Triangle
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.lineTo(size / 2, size / 3);
        ctx.lineTo(-size / 2, size / 3);
        ctx.closePath();
        ctx.fill();
      },
      () => {
        // Circle
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.fill();
      },
      () => {
        // Diamond
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.lineTo(size / 2, 0);
        ctx.lineTo(0, size / 2);
        ctx.lineTo(-size / 2, 0);
        ctx.closePath();
        ctx.fill();
      },
      () => {
        // Star
        ctx.beginPath();
        const spikes = 5;
        const outerRadius = size / 2;
        const innerRadius = size / 5;
        for (let i = 0; i < spikes * 2; i++) {
          const radius = i % 2 === 0 ? outerRadius : innerRadius;
          const angle = (i * Math.PI) / spikes - Math.PI / 2;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      },
    ];

    ctx.fillStyle = ctx.fillStyle;
    scrapVariants[variant % scrapVariants.length]();
    ctx.restore();
  }, []);

  const createParticle = useCallback(
    (config: ReturnType<typeof getParticleConfig>, canvas: HTMLCanvasElement): Particle => {
      const x = Math.random() * canvas.width;
      const y = -10;
      const vx = (Math.random() - 0.5) * 4;
      const vy = config.shapeType === 'leaf' ? Math.random() * 0.8 + 0.4 : Math.random() * 2 + 2;
      const rotation = Math.random() * Math.PI * 2;
      const rotationSpeed = (Math.random() - 0.5) * 0.3;
      const color = config.colors[Math.floor(Math.random() * config.colors.length)];
      const shapeVariant = Math.floor(Math.random() * 6);
      const size = config.shapeType === 'leaf' ? Math.random() * 16 + 14 : Math.random() * 12 + 6;
      const swayFrequency = config.shapeType === 'leaf' ? Math.random() * 0.02 + 0.01 : 0;
      const swayOffset = Math.random() * Math.PI * 2;

      return {
        x,
        y,
        vx,
        vy,
        rotation,
        rotationSpeed,
        life: 0,
        maxLife: effectDuration,
        size,
        color,
        shapeType: config.shapeType,
        shapeVariant,
        swayFrequency,
        swayOffset,
      };
    },
    [effectDuration]
  );

  const drawParticle = useCallback(
    (ctx: CanvasRenderingContext2D, particle: Particle) => {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);

      const alpha = 1 - particle.life / particle.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color || '#ec4899';

      if (particle.shapeType === 'snowflake') {
        drawSnowflake(ctx, particle.size, particle.shapeVariant);
      } else if (particle.shapeType === 'leaf') {
        drawLeaf(ctx, particle.size, particle.shapeVariant);
      } else if (particle.shapeType === 'confetti-scrap') {
        drawConfettiScrap(ctx, particle.size, particle.shapeVariant);
      }

      ctx.restore();
    },
    [drawSnowflake, drawLeaf, drawConfettiScrap]
  );

  const updateParticles = useCallback(
    (canvas: HTMLCanvasElement, config: ReturnType<typeof getParticleConfig>) => {
      const particles = particlesRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 16;

        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        p.vy += config.gravity;

        if (p.shapeType === 'leaf' && p.swayFrequency) {
          const swayAmount = Math.sin(p.life * p.swayFrequency + (p.swayOffset || 0)) * 2;
          p.vx = swayAmount + config.wind;
        } else {
          p.vx += config.wind;
        }

        p.vx *= 0.99;

        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;

        if (p.y > canvas.height) {
          particles.splice(i, 1);
        }
      }
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config = getParticleConfig(variant);
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    startTimeRef.current = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTimeRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (elapsed < effectDuration) {
        if (Math.random() < config.spawnRate) {
          particlesRef.current.push(createParticle(config, canvas));
        }
      }

      updateParticles(canvas, config);

      for (const particle of particlesRef.current) {
        drawParticle(ctx, particle);
      }

      if (elapsed < effectDuration || particlesRef.current.length > 0) {
        animationIdRef.current = requestAnimationFrame(animate);
      }
    };

    animationIdRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [variant, effectDuration, getParticleConfig, createParticle, updateParticles, drawParticle]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed left-0 top-0 z-50"
      style={{
        width: '100%',
        height: '100%',
      }}
    />
  );
};
