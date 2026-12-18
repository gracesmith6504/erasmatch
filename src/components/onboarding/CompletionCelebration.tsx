import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Sparkles } from "lucide-react";

type CompletionCelebrationProps = {
  onComplete: () => void;
};

export const CompletionCelebration = ({ onComplete }: CompletionCelebrationProps) => {
  const [showCheckmark, setShowCheckmark] = useState(false);
  const [showText, setShowText] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setShowCheckmark(true), 200);
    const t2 = setTimeout(() => setShowText(true), 600);
    const t3 = setTimeout(() => onComplete(), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19202C] text-white">
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-2xl"
            initial={{
              x: `${50 + (Math.random() - 0.5) * 20}%`,
              y: "110%",
              opacity: 0,
            }}
            animate={{
              y: `${10 + Math.random() * 60}%`,
              x: `${20 + Math.random() * 60}%`,
              opacity: [0, 1, 1, 0],
              rotate: Math.random() * 360,
            }}
            transition={{
              duration: 1.8 + Math.random() * 0.8,
              delay: 0.1 + Math.random() * 0.5,
              ease: "easeOut",
            }}
          >
            {["🎉", "✨", "🌟", "🎊", "💫", "⭐"][i % 6]}
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-6">
        {/* Checkmark circle */}
        <AnimatePresence>
          {showCheckmark && (
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="relative"
            >
              <div className="w-24 h-24 rounded-full bg-[#F6C945] flex items-center justify-center shadow-lg">
                <Check className="h-12 w-12 text-[#19202C]" strokeWidth={3} aria-hidden="true" />
              </div>
              <motion.div
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.8, opacity: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="absolute inset-0 rounded-full bg-[#F6C945]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Text */}
        <AnimatePresence>
          {showText && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="text-center"
            >
              <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-white mb-2 flex items-center gap-2 justify-center">
                You're all set
                <Sparkles className="h-7 w-7 text-[#F6C945]" aria-hidden="true" />
              </h1>
              <p className="text-lg text-white/80">
                Let's find your people.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
