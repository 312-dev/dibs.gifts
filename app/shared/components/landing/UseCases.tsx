'use client';

import React from 'react';
import { Card, CardContent } from '@/shared/ui/card';
import { Cake, TreePine, Baby, Heart, type LucideIcon } from 'lucide-react';

interface UseCase {
  icon: LucideIcon;
  title?: string;
  description: string;
  gradient: string;
}

const useCases: UseCase[] = [
  {
    icon: Cake,
    title: 'Birthday Wishlists',
    description: 'Share a simple list of things you would be happy to receive, so your group can pick without guessing.',
    gradient: 'from-pink-500/20 via-purple-500/20 to-indigo-500/20',
  },
  {
    icon: TreePine,
    title: 'Holiday Gift Exchanges',
    description: 'Keep track of who is giving to whom at Christmas, Hanukkah, or any other holiday—without long email threads across the group.',
    gradient: 'from-green-500/20 via-red-500/20 to-green-500/20',
  },
  {
    icon: Baby,
    title: 'Baby Registries',
    description: 'Make a list for a new baby so everyone can see what is most useful right now.',
    gradient: 'from-blue-300/20 via-pink-300/20 to-purple-300/20',
  },
  {
    icon: Heart,
    description: 'Share your wedding wishlist with guests and coordinate gifts across overlapping groups.',
    gradient: 'from-amber-500/20 via-rose-500/20 to-pink-500/20',
  },
];

export const UseCases = () => {
  return (
    <section className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-heading text-base-content mb-4">
            Perfect for Every Occasion
          </h2>
          <p className="text-lg text-base-content/60 max-w-2xl mx-auto">
            From birthdays to holidays, dib.gifts has you covered
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {useCases.map((useCase, index) => (
            <Card key={index} hover className="overflow-hidden group">
              {/* Gradient header */}
              <div className={`h-24 bg-linear-to-br ${useCase.gradient} flex items-center justify-center transition-transform group-hover:scale-105`}>
                <useCase.icon className="h-12 w-12 text-base-content opacity-70" />
              </div>

              <CardContent className="pt-4">
                <h3 className="text-lg font-heading text-base-content mb-2">
                  {useCase.title}
                </h3>
                <p className="text-base-content/60 text-sm leading-relaxed">
                  {useCase.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
