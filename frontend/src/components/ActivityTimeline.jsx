import React from 'react';
import { 
  UserPlus, 
  Edit3, 
  Image as ImageIcon, 
  Star, 
  Tag, 
  FileText, 
  HelpCircle 
} from 'lucide-react';

const getActivityConfig = (type) => {
  switch (type) {
    case 'created':
      return {
        icon: UserPlus,
        bgColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      };
    case 'updated':
      return {
        icon: Edit3,
        bgColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      };
    case 'image_uploaded':
      return {
        icon: ImageIcon,
        bgColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      };
    case 'favorite_toggled':
      return {
        icon: Star,
        bgColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    case 'category_changed':
      return {
        icon: Tag,
        bgColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      };
    case 'notes_updated':
      return {
        icon: FileText,
        bgColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      };
    default:
      return {
        icon: HelpCircle,
        bgColor: 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border-neutral-500/20',
      };
  }
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const ActivityTimeline = ({ activities = [], loading = false }) => {
  if (loading) {
    return (
      <div className="space-y-6 pt-4 animate-pulse">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="flex gap-4">
            <div className="w-9 h-9 bg-neutral-200 dark:bg-neutral-800 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-5/6" />
              <div className="h-2.5 bg-neutral-200 dark:bg-neutral-800 rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-neutral-400 dark:text-neutral-500 text-sm">
        No activities logged for this contact yet.
      </div>
    );
  }

  return (
    <div className="relative border-l border-neutral-100 dark:border-neutral-800 ml-4.5 pl-6 py-2 space-y-8">
      {activities.map((act) => {
        const config = getActivityConfig(act.activity_type);
        const IconComponent = config.icon;

        return (
          <div key={act.id} className="relative group animate-fade-in">
            {/* Timeline node icon */}
            <div className={`absolute -left-[43px] top-0.5 w-9 h-9 rounded-full border flex items-center justify-center bg-white dark:bg-neutral-900 shadow-sm ${config.bgColor}`}>
              <IconComponent className="w-4 h-4" />
            </div>

            {/* Activity Info */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                {act.description}
              </p>
              <span className="block text-xs text-neutral-400 dark:text-neutral-500">
                {formatDate(act.created_at)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ActivityTimeline;
