import React from 'react';

export const SkeletonCard = () => {
  return (
    <div className="glass-card p-5 animate-pulse border border-neutral-100 dark:border-neutral-800/40">
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className="w-12 h-12 bg-neutral-200 dark:bg-neutral-800 rounded-full" />
        <div className="flex-1 space-y-2">
          {/* Name */}
          <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-2/3" />
          {/* Category */}
          <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-1/3" />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        {/* Phone / Email */}
        <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />
        <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2" />
      </div>
    </div>
  );
};

export const SkeletonList = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} />
      ))}
    </div>
  );
};

export const SkeletonDetails = () => {
  return (
    <div className="glass-card p-8 max-w-4xl mx-auto animate-pulse">
      <div className="flex flex-col md:flex-row items-center md:items-start gap-8 border-b border-neutral-100 dark:border-neutral-800 pb-8">
        {/* Avatar */}
        <div className="w-32 h-32 bg-neutral-200 dark:bg-neutral-800 rounded-full" />
        <div className="flex-1 space-y-3 w-full md:w-auto text-center md:text-left mt-4 md:mt-0">
          {/* Name */}
          <div className="h-7 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2 mx-auto md:mx-0" />
          {/* Category */}
          <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/4 mx-auto md:mx-0" />
          {/* Actions */}
          <div className="flex gap-3 justify-center md:justify-start pt-2">
            <div className="h-9 bg-neutral-200 dark:bg-neutral-800 rounded-lg w-20" />
            <div className="h-9 bg-neutral-200 dark:bg-neutral-800 rounded-lg w-20" />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8">
        <div className="md:col-span-2 space-y-6">
          {/* Fields */}
          <div className="space-y-2">
            <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/4" />
            <div className="h-5 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/4" />
            <div className="h-5 bg-neutral-200 dark:bg-neutral-800 rounded w-2/3" />
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/4" />
            <div className="h-16 bg-neutral-200 dark:bg-neutral-800 rounded w-full" />
          </div>
        </div>
        <div>
          {/* Timeline Skeleton */}
          <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2 mb-4" />
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex gap-3">
                <div className="w-2 h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full mt-2" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-5/6" />
                  <div className="h-2.5 bg-neutral-200 dark:bg-neutral-800 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const SkeletonStats = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className="glass-card p-6 border border-neutral-100 dark:border-neutral-800/40">
          <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/3 mb-2" />
          <div className="h-8 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2" />
        </div>
      ))}
    </div>
  );
};
