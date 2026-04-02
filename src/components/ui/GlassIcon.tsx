import { cn } from '../../lib/utils';
import { LucideIcon } from 'lucide-react';

interface GlassIconProps {
  icon: LucideIcon;
  className?: string;
  size?: number;
  color?: "blue" | "orange" | "green" | "red" | "purple";
}

export const GlassIcon = ({ icon: Icon, className, size = 18, color = "blue" }: GlassIconProps) => {
  const colors = {
    blue: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20 shadow-blue-500/10",
    orange: "text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20 shadow-orange-500/10",
    green: "text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20 shadow-green-500/10",
    red: "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20 shadow-red-500/10",
    purple: "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20 shadow-purple-500/10",
  };

  return (
    <div className={cn(
      "relative p-2 rounded-xl border backdrop-blur-md transition-all duration-500 group/glass-icon overflow-hidden",
      "shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]",
      colors[color],
      className
    )}>
      {/* Internal shine */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover/glass-icon:opacity-100 transition-opacity duration-500" />
      
      {/* Corner reflections */}
      <div className="absolute inset-0 opacity-0 group-hover/glass-icon:opacity-100 transition-opacity duration-700 pointer-events-none">
        <div className="absolute -top-1 -left-1 w-4 h-4 bg-white/40 blur-sm rounded-full" />
        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white/20 blur-sm rounded-full" />
        <div className="absolute top-0 left-0 w-1/2 h-px bg-gradient-to-r from-white/0 via-white/40 to-white/0" />
        <div className="absolute top-0 left-0 w-px h-1/2 bg-gradient-to-b from-white/0 via-white/40 to-white/0" />
      </div>
      
      <Icon size={size} className="relative z-10 transition-transform duration-500 group-hover/glass-icon:scale-110" />
    </div>
  );
};
