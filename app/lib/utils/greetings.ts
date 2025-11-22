/**
 * Family-friendly greetings for the dashboard
 */
const GREETINGS = [
  "Welcome back",
  "Good to see you",
  "Hey there",
  "Howdy",
  "Look who's back",
  "Well, hello",
  "Great to have you here",
  "Nice to see you again",
  "You're here",
  "Back again",
  "Welcome",
  "Hey",
  "Glad you're here",
  "Hi there",
  "Hello, hello",
  "There you are",
  "So glad you stopped by",
  "Happy to see you",
  "What's up",
  "Good day",
  "Greetings",
  "Hello again",
  "Look who it is",
  "Fancy seeing you here",
  "Well, well, well",
  "Ready to make some wishes",
  "Let's do this",
  "Here we go",
  "Time to wishlist",
  "What a treat",
] as const;

/**
 * Gets a greeting based on user activity timing
 * Returns the same greeting if user was active within the last hour,
 * otherwise returns a new random greeting
 */
export function getGreeting(): string {
  if (typeof window === 'undefined') {
    return GREETINGS[0]; // Default for SSR
  }

  const now = Date.now();
  const lastActivity = localStorage.getItem('lastActivity');
  const currentGreeting = localStorage.getItem('currentGreeting');

  const ONE_HOUR = 60 * 60 * 1000; // 1 hour in milliseconds

  // Check if user was inactive for more than an hour
  if (lastActivity) {
    const lastActivityTime = parseInt(lastActivity, 10);
    const timeSinceLastActivity = now - lastActivityTime;

    // If less than an hour has passed and we have a greeting, use it
    if (timeSinceLastActivity < ONE_HOUR && currentGreeting) {
      // Update last activity time
      localStorage.setItem('lastActivity', now.toString());
      return currentGreeting;
    }
  }

  // Generate a new greeting
  const randomIndex = Math.floor(Math.random() * GREETINGS.length);
  const newGreeting = GREETINGS[randomIndex];

  // Store the new greeting and activity time
  localStorage.setItem('currentGreeting', newGreeting);
  localStorage.setItem('lastActivity', now.toString());

  return newGreeting;
}

/**
 * Updates the last activity timestamp
 * Call this periodically to keep the user "active"
 */
export function updateActivity(): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('lastActivity', Date.now().toString());
  }
}
