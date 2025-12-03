/**
 * Family-friendly greetings for the dashboard
 */
const GREETINGS = [
  "Welcome back",
  "Good to see you",
  "Hey there",
  "Great to have you here",
  "Nice to see you again",
  "Glad you're here",
  "Hi there",
  "So glad you stopped by",
  "Happy to see you",
  "Good day",
  "Hello again",
  "Happy wishlist-ing",
  "Ready to make wishes",
  "Let's find some gifts",
  "Time to wishlist",
  "Hope you're having a great day",
] as const;

/**
 * Gets a random greeting for the dashboard
 * Returns a new random greeting on each call
 */
export function getGreeting(): string {
  const randomIndex = Math.floor(Math.random() * GREETINGS.length);
  return GREETINGS[randomIndex];
}
