'use client';

import { useEffect, useState } from 'react';
import { Flame, Clock } from 'lucide-react';
import { TickerNumber } from './TickerNumber';

interface AnimatedCountdownProps {
  targetDate: Date;
  className?: string;
}

interface TimeRemaining {
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function AnimatedCountdown({ targetDate, className = '' }: AnimatedCountdownProps) {
  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining | null>(null);

  useEffect(() => {
    const calculateTimeRemaining = () => {
      const now = new Date();
      const eventDate = new Date(targetDate);
      const diffMs = eventDate.getTime() - now.getTime();

      const isPast = diffMs < 0;
      const absDiffMs = Math.abs(diffMs);

      const totalDays = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));
      const months = Math.floor(totalDays / 30);
      const days = totalDays % 30;
      const hours = Math.floor((absDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((absDiffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((absDiffMs % (1000 * 60)) / 1000);

      setTimeRemaining({ months, days, hours, minutes, seconds, isPast });
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  if (timeRemaining === null) return null;

  const { months, days, hours, minutes, seconds, isPast } = timeRemaining;

  if (months === 0 && days === 0 && hours === 0 && minutes === 0 && seconds === 0 && !isPast) {
    return (
      <span className={`text-xs font-semibold opacity-80 inline-flex items-center gap-1 ${className}`}>
        <Flame className="h-3 w-3" /> Today!
      </span>
    );
  }

  if (isPast && days > 0) {
    return (
      <span className={`text-xs font-semibold opacity-80 inline-flex items-center gap-1 ${className}`}>
        <Clock className="h-3 w-3" /> {days} {days === 1 ? 'day' : 'days'} ago
      </span>
    );
  }

  const parts: React.ReactNode[] = [];

  if (months > 0) {
    parts.push(
      <span key="months">
        <TickerNumber value={months} maxDigits={2} /> {months === 1 ? 'month' : 'months'}
      </span>
    );
  }
  if (days > 0) {
    if (parts.length > 0) parts.push(', ');
    parts.push(
      <span key="days">
        <TickerNumber value={days} maxDigits={2} /> {days === 1 ? 'day' : 'days'}
      </span>
    );
  }
  if (hours > 0) {
    if (parts.length > 0) parts.push(', ');
    parts.push(
      <span key="hours">
        <TickerNumber value={hours} maxDigits={2} /> {hours === 1 ? 'hour' : 'hours'}
      </span>
    );
  }
  if (minutes > 0) {
    if (parts.length > 0) parts.push(', ');
    parts.push(
      <span key="minutes">
        <TickerNumber value={minutes} maxDigits={2} /> {minutes === 1 ? 'minute' : 'minutes'}
      </span>
    );
  }
  if (seconds >= 0) {
    if (parts.length > 0) parts.push(', ');
    parts.push(
      <span key="seconds">
        <TickerNumber value={seconds} maxDigits={2} /> {seconds === 1 ? 'second' : 'seconds'}
      </span>
    );
  }

  return (
    <span className={`text-xs font-semibold opacity-80 ${className}`}>
      {parts}
    </span>
  );
}
