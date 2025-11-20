import React from 'react';

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-base-200 bg-base-100 py-6 mt-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-base-content/60">
            &copy; {currentYear} dib.gifts. All rights reserved. <span className="text-base-content/50">Happy gifting!</span>
          </p>
          <p className="text-xs text-base-content/40">
            A collaborative wishlist application for families and friends
          </p>
        </div>
      </div>
    </footer>
  );
};
