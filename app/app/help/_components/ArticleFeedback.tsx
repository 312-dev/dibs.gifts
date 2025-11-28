'use client';

import { useState } from 'react';
import { ThumbsUp, ThumbsDown, Send } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Textarea } from '@/shared/ui/textarea';

interface ArticleFeedbackProps {
  articleSlug: string;
}

export function ArticleFeedback({ articleSlug }: ArticleFeedbackProps) {
  const [feedback, setFeedback] = useState<'helpful' | 'unhelpful' | null>(null);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [followUpText, setFollowUpText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitFeedback = async (type: 'helpful' | 'unhelpful', comment?: string) => {
    setIsSubmitting(true);
    try {
      await fetch('/api/help/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleSlug, type, comment }),
      });
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFeedback = async (type: 'helpful' | 'unhelpful') => {
    setFeedback(type);
    if (type === 'unhelpful') {
      setShowFollowUp(true);
    } else {
      await submitFeedback(type);
      setSubmitted(true);
    }
  };

  const handleSubmitFollowUp = async () => {
    await submitFeedback('unhelpful', followUpText);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="border-t border-base-300 pt-6 mt-8">
        <div className="text-center py-4">
          <p className="text-base-content/70">
            Thanks for your feedback! It helps us improve our help articles.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-base-300 pt-6 mt-8">
      {!feedback ? (
        <div className="text-center">
          <p className="text-base-content/70 mb-4 text-lg">Was this article helpful?</p>
          <div className="flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => handleFeedback('helpful')}
              leftIcon={<ThumbsUp className="w-4 h-4" />}
              disabled={isSubmitting}
            >
              Yes, thanks!
            </Button>
            <Button
              variant="outline"
              onClick={() => handleFeedback('unhelpful')}
              leftIcon={<ThumbsDown className="w-4 h-4" />}
              disabled={isSubmitting}
            >
              Not really
            </Button>
          </div>
        </div>
      ) : showFollowUp ? (
        <div className="max-w-md mx-auto">
          <p className="text-base-content/70 mb-3 text-center">
            Sorry to hear that! What were you looking for?
          </p>
          <Textarea
            value={followUpText}
            onChange={(e) => setFollowUpText(e.target.value)}
            placeholder="Tell us what would have helped, or describe your question..."
            className="mb-3"
            minRows={3}
          />
          <div className="flex gap-2 justify-end">
            <Button
              variant="ghost"
              onClick={() => {
                setSubmitted(true);
              }}
              disabled={isSubmitting}
            >
              Skip
            </Button>
            <Button
              onClick={handleSubmitFollowUp}
              rightIcon={<Send className="w-4 h-4" />}
              loading={isSubmitting}
            >
              Send feedback
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
