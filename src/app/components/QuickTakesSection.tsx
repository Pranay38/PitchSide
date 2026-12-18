"use client";

import { articleShareUrl } from "../lib/shareLinks";
import { trackContentEvent } from "../lib/analytics";
import { useMemo } from "react";
import { Link } from "@/lib/router-compat";
import { Zap, Clock, ArrowRight, Share2, Camera } from "lucide-react";
import type { BlogPost } from "../data/posts";
import { toast } from "sonner";
import { useState } from "react";
import { ImageShareModal } from "./ImageShareModal";

function getTimeAgo(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return dateStr;
  } catch {
    return dateStr;
  }
}

export function QuickTakesSection({ posts, selected = false }: { posts: BlogPost[]; selected?: boolean }) {
  const [sharePost, setSharePost] = useState<BlogPost | null>(null);

  const verdicts = useMemo(() => {
    return posts
      .filter((p) => (selected || p.format === "weekly-verdict") && !p.isDraft)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [posts, selected]);

  if (verdicts.length === 0) return null;

  const single = selected && verdicts.length === 1 && !!verdicts[0].coverImage;
  return (
    <div className={selected ? "" : "mb-16"}>
      {!selected && <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#16A34A] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            Verdict
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-black font-outfit text-[#0F172A] dark:text-white">
            Our Call
          </h2>
        </div>
        <Link
          to={selected ? "/archive?kind=opinion" : "/weekly-verdicts"}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
        >
          View all opinions
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>}

      <div className="relative group/scroll">
        <div className={selected ? (verdicts.length === 3 ? "grid gap-6 md:grid-cols-3" : verdicts.length === 2 ? "grid gap-6 md:grid-cols-2" : "grid") : "flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide -mx-4 px-4"}>
          {verdicts.map((post) => (
            <div
              key={post.id}
              className={selected ? (single ? "min-w-0 md:grid md:grid-cols-[40%_1fr] md:gap-x-9 md:items-center" : "min-w-0 flex flex-col justify-between") : "flex-shrink-0 w-[280px] sm:w-[320px] snap-start rounded-[1.5rem] bg-white dark:bg-[#0f1930]/60 backdrop-blur-md ghost-border-dark dark:ghost-border p-5 ambient-shadow depth-card relative flex flex-col justify-between min-h-[180px]"}
            >
                {selected && post.coverImage && (
                  <Link to={`/post/${post.slug || post.id}`} className={single ? "block overflow-hidden rounded-lg mb-4 md:mb-0 md:row-span-2" : "block overflow-hidden rounded-lg mb-4"} aria-label={post.title}>
                    <img src={post.coverImage} alt="" loading="lazy" className="w-full aspect-video object-cover motion-safe:transition-transform duration-500 hover:scale-105" onError={event => { event.currentTarget.hidden = true }} />
                  </Link>
                )}
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                      {post.club || "General"}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-600 dark:text-gray-300 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {selected ? post.readTime : getTimeAgo(post.date)}
                  </span>
                </div>
                <Link to={`/post/${post.slug || post.id}`} className="group">
                  <h3 className={`${single ? "text-2xl lg:text-4xl" : "text-2xl"} font-bold font-headline text-[#0F172A] dark:text-white group-hover:text-[#16A34A] transition-colors leading-tight`}>
                    {post.title}
                  </h3>
                </Link>
                <p className="text-sm mt-3 text-[#64748B] dark:text-gray-400 line-clamp-3">
                  {post.content?.replace(/<[^>]*>/g, "").replace(/[#*_`>]/g, "")}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-white/5">
                <Link
                  to={`/post/${post.slug || post.id}`}
                  className="text-xs font-bold text-[#16A34A]"
                >
                  Read &rarr;
                </Link>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(articleShareUrl(post, 'reader_share', 'verdict_card')).then(() => toast.success("Link copied!")).catch(() => toast.error("Could not copy the link. Open the article and copy its address."));
                      trackContentEvent('share_click', { article_id: post.id, platform: 'copy', placement: 'verdict_card' });
                    }}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-[#16A34A] hover:bg-[#16A34A]/10 transition-colors"
                    title="Share Verdict"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSharePost(post)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-[#16A34A] hover:bg-[#16A34A]/10 transition-colors"
                    title="Share as Image"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <ImageShareModal 
        isOpen={!!sharePost} 
        onClose={() => setSharePost(null)}
        post={sharePost}
      />
    </div>
  );
}
