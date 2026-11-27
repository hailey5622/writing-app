import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { getCoverById } from '../constants/covers';

interface CoverImageProps {
  coverId?: string;
  className?: string;
  altOverride?: string;
}

export const CoverImage: React.FC<CoverImageProps> = ({
  coverId,
  className = '',
  altOverride,
}) => {
  const [failed, setFailed] = useState(false);
  const cover = getCoverById(coverId);

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br ${cover.fallbackGradient} flex flex-col items-center justify-center gap-1.5 text-slate-700 p-4 ${className}`}
      >
        <BookOpen className="w-6 h-6 text-slate-600" />
        <span className="text-xs font-medium text-center">{cover.title}</span>
      </div>
    );
  }

  return (
    <img
      src={cover.imageUrl}
      alt={altOverride || `${cover.title} — ${cover.caption}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};
