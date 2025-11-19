'use client';

import { useState, useMemo, useEffect } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface DibItem {
  id: string;
  name: string;
  event: string;
  eventId: string;
  purchased: boolean;
  price: number;
}

const mockDibs: DibItem[] = [
  { id: '1', name: 'Blue Wireless Headphones', event: 'Christmas 2024', eventId: 'christmas-2024', purchased: false, price: 79.99 },
  { id: '2', name: 'Coffee Maker', event: 'Birthday - Sarah', eventId: 'birthday-sarah', purchased: true, price: 49.99 },
  { id: '3', name: 'Yoga Mat', event: 'Christmas 2024', eventId: 'christmas-2024', purchased: false, price: 34.99 },
  { id: '4', name: 'Novel - The Midnight Library', event: 'Birthday - Sarah', eventId: 'birthday-sarah', purchased: false, price: 18.99 },
  { id: '5', name: 'Running Shoes', event: 'Mom\'s Birthday', eventId: 'birthday-mom', purchased: true, price: 129.99 },
  { id: '6', name: 'Desk Lamp', event: 'Christmas 2024', eventId: 'christmas-2024', purchased: false, price: 44.99 },
  { id: '7', name: 'Perfume Gift Set', event: 'Mom\'s Birthday', eventId: 'birthday-mom', purchased: false, price: 89.99 },
  { id: '8', name: 'Bluetooth Speaker', event: 'Friend\'s Wedding', eventId: 'wedding-friends', purchased: false, price: 59.99 },
];

const events = [
  { id: 'all', name: 'All Events' },
  { id: 'christmas-2024', name: 'Christmas 2024' },
  { id: 'birthday-sarah', name: 'Birthday - Sarah' },
  { id: 'birthday-mom', name: 'Mom\'s Birthday' },
  { id: 'wedding-friends', name: 'Friend\'s Wedding' },
];

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export function DibsChecklist() {
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [showPurchased, setShowPurchased] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState('all');
  const [isDark, setIsDark] = useState(false);
  const [isPriceHovered, setIsPriceHovered] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    // Initialize checked items with purchased items
    const initialChecked = new Set(mockDibs.filter(d => d.purchased).map(d => d.id));
    setCheckedItems(initialChecked);
  }, []);

  useEffect(() => {
    // Detect initial theme - check data-theme attribute first, then fall back to class
    const checkTheme = () => {
      const dataTheme = document.documentElement.getAttribute('data-theme');
      const hasClass = document.documentElement.classList.contains('dark');
      return dataTheme === 'dark' || hasClass;
    };

    setIsDark(checkTheme());

    // Listen for theme changes
    const observer = new MutationObserver(() => {
      setIsDark(checkTheme());
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme']
    });

    return () => observer.disconnect();
  }, []);

  const filteredDibs = useMemo(() => {
    return mockDibs.filter(dib => {
      const matchesEvent = selectedEvent === 'all' || dib.eventId === selectedEvent;
      const matchesPurchased = showPurchased || !dib.purchased;

      // Simple date filtering - check if event name contains the date or matches
      let matchesDate = true;
      if (startDate || endDate) {
        // For demo purposes, we're filtering by event name since mock data doesn't have real dates
        // In a real scenario, you'd compare against dib.date or similar
        const eventName = dib.event.toLowerCase();
        if (startDate && startDate.includes('2024')) {
          matchesDate = eventName.includes('2024') || eventName.includes('christmas') || eventName.includes('birthday');
        }
      }

      return matchesEvent && matchesPurchased && matchesDate;
    });
  }, [selectedEvent, showPurchased, startDate, endDate]);

  const purchasedTotal = useMemo(() => {
    return filteredDibs
      .filter(dib => checkedItems.has(dib.id))
      .reduce((sum, dib) => sum + dib.price, 0);
  }, [filteredDibs, checkedItems]);

  const unpurchasedTotal = useMemo(() => {
    return filteredDibs
      .filter(dib => !checkedItems.has(dib.id))
      .reduce((sum, dib) => sum + dib.price, 0);
  }, [filteredDibs, checkedItems]);

  const grandTotal = purchasedTotal + unpurchasedTotal;

  const purchasedCount = useMemo(() => {
    return filteredDibs.filter(dib => checkedItems.has(dib.id)).length;
  }, [filteredDibs, checkedItems]);

  const unpurchasedCount = useMemo(() => {
    return filteredDibs.filter(dib => !checkedItems.has(dib.id)).length;
  }, [filteredDibs, checkedItems]);

  const toggleCheck = (id: string) => {
    const newChecked = new Set(checkedItems);
    if (newChecked.has(id)) {
      newChecked.delete(id);
    } else {
      newChecked.add(id);
    }
    setCheckedItems(newChecked);
  };

  const strikethroughStyle = `
    @keyframes strikethrough {
      from {
        background-size: 0 2px;
      }
      to {
        background-size: 100% 2px;
      }
    }
    .strikethrough-animated {
      display: inline-block;
      width: fit-content;
      background-image: linear-gradient(to right, currentColor, currentColor);
      background-repeat: no-repeat;
      background-position: 0 50%;
      background-size: 100% 2px;
      animation: strikethrough 0.6s ease-out forwards;
    }
  `;

  return (
    <div className="card shadow-sm overflow-hidden" style={{
      background: isDark
        ? 'linear-gradient(135deg, #1a3a52 0%, #2d4563 50%, #1e3f57 100%)'
        : 'linear-gradient(135deg, #fafbfc 0%, #f5f7fa 50%, #fafbfc 100%)'
    }}>
      <style>{strikethroughStyle}</style>
      {/* Header */}
      <div className="card-body pb-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="card-title text-2xl font-bold mb-2">My Dibs List</h2>
            <p className="text-base-content/60 text-sm">Items you've claimed (dibs)</p>
          </div>
          <div
            className="text-right text-sm"
            onMouseEnter={() => setIsPriceHovered(true)}
            onMouseLeave={() => setIsPriceHovered(false)}
          >
            <p className="text-base-content/60">Purchased <span className="font-semibold text-base-content">({purchasedCount})</span>: <span style={{ filter: isPriceHovered ? 'none' : 'blur(6px)' }} className="transition-all duration-200">{formatCurrency(purchasedTotal)}</span></p>
            <p className="text-base-content/60">Unpurchased <span className="font-semibold text-base-content">({unpurchasedCount})</span>: <span style={{ filter: isPriceHovered ? 'none' : 'blur(6px)' }} className="transition-all duration-200">{formatCurrency(unpurchasedTotal)}</span></p>
            <p className="text-base font-bold text-base-content border-t border-base-content/20 mt-2 pt-2">Total: <span style={{ filter: isPriceHovered ? 'none' : 'blur(6px)' }} className="transition-all duration-200">{formatCurrency(grandTotal)}</span></p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="px-6 pb-6 flex gap-4 items-center justify-between flex-wrap">
        <div className="flex gap-3 items-center">
          <button
            onClick={() => setShowPurchased(!showPurchased)}
            className="btn btn-sm btn-ghost gap-2"
            aria-label={showPurchased ? 'Hide purchased items' : 'Show purchased items'}
          >
            {showPurchased ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            <span className="text-xs">
              {showPurchased ? 'Hide' : 'Show'} Purchased
            </span>
          </button>
        </div>

        <div className="flex gap-3 items-center">
          <div className="dropdown dropdown-end">
            <button className="btn btn-sm btn-outline gap-2">
              <span className="text-xs font-medium">
                {events.find(e => e.id === selectedEvent)?.name || 'Filter'}
              </span>
              <ChevronDown className="h-3 w-3" />
            </button>
            <ul className="dropdown-content menu bg-base-100 rounded-box z-50 w-52 p-2 shadow">
              {events.map(event => (
                <li key={event.id}>
                  <button
                    onClick={() => setSelectedEvent(event.id)}
                    className={selectedEvent === event.id ? 'active' : ''}
                  >
                    {event.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex gap-2 items-center">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input input-sm input-bordered w-32"
              placeholder="Start date"
              title="Start date"
            />
            <span className="text-xs text-base-content/60">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input input-sm input-bordered w-32"
              placeholder="End date"
              title="End date"
            />
          </div>
        </div>
      </div>

      {/* Checklist - Lined Note Style */}
      <div className="relative">
        {/* Background lined pattern */}
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: filteredDibs.length }).map((_, i) => (
            <div
              key={i}
              className="h-20 border-b border-base-content/10"
            />
          ))}
        </div>

        {/* Vertical ruler line */}
        <div
          className="absolute left-14 top-0 w-0.5 bg-gradient-to-b from-error via-error/50 to-base-content/10"
          style={{ height: `${filteredDibs.length * 80}px` }}
        />

        {/* Content */}
        <div className="relative z-10">
          {filteredDibs.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-base-content/50 text-sm">No items to show</p>
            </div>
          ) : (
            filteredDibs.map((dib, index) => {
              const isChecked = checkedItems.has(dib.id);
              return (
              <div
                key={dib.id}
                className="relative h-20 flex items-center px-6 group hover:bg-base-content/5 transition-colors cursor-pointer"
                onClick={() => toggleCheck(dib.id)}
              >
                {/* Checkbox on the ruler line */}
                <div className="absolute -left-0 w-14 flex items-center justify-center pointer-events-none">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleCheck(dib.id)}
                    className="checkbox checkbox-sm checkbox-primary pointer-events-auto"
                  />
                </div>

                {/* Item details */}
                <div className="ml-12 flex-1 min-w-0">
                  <div
                    className={cn(
                      'transition-colors duration-200',
                      isChecked && 'text-base-content/50 strikethrough-animated'
                    )}
                    style={{ fontFamily: 'Caveat, cursive' }}
                  >
                    <p className="text-2xl font-semibold leading-snug text-base-content">
                      {dib.name}
                    </p>
                  </div>
                  <p className="text-xs text-base-content/60 mt-1">
                    {dib.event}
                  </p>
                </div>

                {/* Price on far right */}
                <div className="ml-4 text-right">
                  <p className="text-xl font-semibold text-base-content">
                    {formatCurrency(dib.price)}
                  </p>
                </div>
              </div>
            );
            })
          )}

          {/* Footer stats - inside the relative content area */}
          {filteredDibs.length > 0 && (
            <div className="px-6 pt-4 pb-6 border-t border-base-content/10 bg-base-100/50">
              <div className="flex justify-end">
                <div
                  className="text-right text-sm"
                  onMouseEnter={() => setIsPriceHovered(true)}
                  onMouseLeave={() => setIsPriceHovered(false)}
                >
                  <p className="text-base-content/60">Purchased <span className="font-semibold text-base-content">({purchasedCount})</span>: <span style={{ filter: isPriceHovered ? 'none' : 'blur(6px)' }} className="transition-all duration-200">{formatCurrency(purchasedTotal)}</span></p>
                  <p className="text-base-content/60">Unpurchased <span className="font-semibold text-base-content">({unpurchasedCount})</span>: <span style={{ filter: isPriceHovered ? 'none' : 'blur(6px)' }} className="transition-all duration-200">{formatCurrency(unpurchasedTotal)}</span></p>
                  <p className="text-base font-bold text-base-content border-t border-base-content/20 mt-2 pt-2">Total: <span style={{ filter: isPriceHovered ? 'none' : 'blur(6px)' }} className="transition-all duration-200">{formatCurrency(grandTotal)}</span></p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
