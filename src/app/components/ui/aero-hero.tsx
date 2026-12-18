"use client";

import { useState } from "react";
import { ArrowRight, Clock } from "@phosphor-icons/react";
import { Link } from "@/lib/router-compat";
import type { BlogPost } from "../../data/posts";
import styles from "./kickoff.module.css";

export default function AeroHero({ post, href }: { post: BlogPost; href?: string }) {
  const [failed, setFailed] = useState("");
  const cover = post.coverImage && post.coverImage !== failed;
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 md:pt-8">
      <Link to={href || `/post/${post.slug || post.id}`} className={styles.feature}>
        <div className={styles.copy}>
          <div className={styles.label}>
            <span>0′</span> Kick-off
            {post.readTime && <small><Clock size={16} /> {post.readTime}</small>}
          </div>
          <h1 className={post.title.length > 80 ? styles.long : undefined}>{post.title}</h1>
          <p>{post.editorial?.verdict || post.excerpt}</p>
          <span className={styles.action}>Read the story <ArrowRight size={20} weight="bold" /></span>
        </div>
        <div className={styles.art}>
          {cover ? <img src={post.coverImage} alt="" fetchPriority="high" onError={() => setFailed(post.coverImage)} /> :
            <svg viewBox="0 0 400 400" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="2" fill="none">
                <path d="M20 410V20H380V410M20 290H380M90 20V125H310V20M150 20V56H250V20"/>
                <circle cx="200" cy="290" r="62"/><path d="M153 125Q200 178 247 125"/>
              </g>
            </svg>}
        </div>
      </Link>
    </section>
  );
}
