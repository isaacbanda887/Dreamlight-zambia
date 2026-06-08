import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';
import { Review } from '../types';
import { Star, MessageSquare, Send, Loader2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProductReviewsProps {
  productId: string;
}

export default function ProductReviews({ productId }: ProductReviewsProps) {
  const { user, profile } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const fetchReviews = async () => {
    try {
      const q = query(
        collection(db, 'reviews'),
        where('productId', '==', productId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const fetchedReviews = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Review[];
      setReviews(fetchedReviews);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!comment.trim()) return;

    setSubmitting(true);
    setError('');

    try {
      await addDoc(collection(db, 'reviews'), {
        productId,
        userId: user.uid,
        userName: profile?.fullName || 'Anonymous',
        rating,
        comment: comment.trim(),
        createdAt: serverTimestamp()
      });
      setComment('');
      setRating(5);
      fetchReviews();
    } catch (err: any) {
      console.error('Error submitting review:', err);
      setError('Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-12">
      <div>
        <h3 className="text-xl font-serif mb-6 flex items-center gap-2">
          Customer <span className="italic">Reviews</span>
          <span className="text-xs bg-brand-gold/10 text-brand-gold px-2 py-1 rounded-full font-sans font-bold">
            {reviews.length}
          </span>
        </h3>

        {user ? (
          <form onSubmit={handleSubmit} className="bg-brand-ink/5 p-6 rounded-3xl mb-8">
            <p className="text-[10px] uppercase tracking-widest font-black mb-4">Leave a review</p>
            
            <div className="flex gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    size={24}
                    className={s <= rating ? 'fill-brand-gold text-brand-gold' : 'text-brand-ink/20'}
                  />
                </button>
              ))}
            </div>

            <div className="relative">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your thoughts on this piece..."
                className="w-full bg-white border-none rounded-2xl p-4 text-sm font-light focus:ring-1 focus:ring-brand-gold min-h-[100px] resize-none"
                maxLength={500}
              />
              <button
                type="submit"
                disabled={submitting || !comment.trim()}
                className="absolute bottom-4 right-4 bg-brand-ink text-brand-paper w-10 h-10 rounded-full flex items-center justify-center hover:bg-brand-gold hover:text-brand-ink disabled:opacity-50 transition-all"
              >
                {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
            {error && <p className="text-red-500 text-[10px] uppercase font-bold mt-2">{error}</p>}
          </form>
        ) : (
          <div className="bg-brand-ink/5 p-6 rounded-3xl mb-8 text-center">
            <p className="text-xs font-light text-brand-ink/60">Please login to leave a review.</p>
          </div>
        )}

        <div className="space-y-8">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-brand-ink/20" size={32} />
            </div>
          ) : reviews.length > 0 ? (
            reviews.map((review) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={review.id}
                className="border-b border-brand-ink/5 pb-8 last:border-0"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-ink/5 flex items-center justify-center text-brand-ink/40">
                      <User size={16} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest font-black leading-tight">
                        {review.userName}
                      </p>
                      <p className="text-[8px] opacity-40 uppercase">
                        {review.createdAt?.toDate().toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={12}
                        className={s <= review.rating ? 'fill-brand-gold text-brand-gold' : 'text-brand-ink/10'}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm font-light text-brand-ink/80 leading-relaxed pl-11">
                  {review.comment}
                </p>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-12 border-2 border-dashed border-brand-ink/5 rounded-[40px]">
              <MessageSquare className="mx-auto text-brand-ink/10 mb-4" size={40} />
              <p className="text-xs font-light text-brand-ink/40 italic">No reviews yet. Be the first to share your experience.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
