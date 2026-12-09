import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Hero from "../components/Hero";
import TypingEffect from "../components/TypingEffect";
import SkillCard from "../components/SkillCard";
import ProjectCard from "../components/ProjectCard";
import BlogCard from "../components/BlogCard";
import ContactForm from "../components/ContactForm";
import { getProjects } from "../services/projectService";
import { getBlogs } from "../services/blogService";
import { getCertificates } from "../services/extraService";
import { Project, Blog, Certificate } from "../types";
import { motion } from "motion/react";
import { Github, BookOpen, GraduationCap, Briefcase, ChevronRight, Activity, GitCommit, GitBranch, ShieldCheck, Terminal } from "lucide-react";

interface GithubActivityData {
  profile: {
    login: string;
    name: string;
    avatar_url: string;
    bio: string | null;
    public_repos: number;
    followers: number;
    following: number;
    html_url: string;
  };
  activity: {
    commitsLast7Days: number;
    dailyCommits: number[];
    latestEventAt: string | null;
  };
}

export default function Home() {
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [latestBlogs, setLatestBlogs] = useState<Blog[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [githubData, setGithubData] = useState<GithubActivityData | null>(null);
  const [loadingGit, setLoadingGit] = useState(true);
  const [githubError, setGithubError] = useState(false);

  // Hardcoded skills categories
  const skillCategories = [
    {
      category: "Frontend Development",
      icon: "frontend" as const,
      skills: [
        { name: "React 19 & Next.js", level: 96 },
        { name: "TypeScript", level: 92 },
        { name: "Tailwind CSS & Framer Motion", level: 95 },
        { name: "State Engines (Zustand/Redux)", level: 88 }
      ]
    },
    {
      category: "Backend & Systems",
      icon: "backend" as const,
      skills: [
        { name: "Node.js & Express", level: 90 },
        { name: "Cloud Firestore / Realtime DB", level: 93 },
        { name: "PostgreSQL & Prisma SQL", level: 85 },
        { name: "Restful & GraphQL APIs", level: 89 }
      ]
    },
    {
      category: "AI & Developer Tools",
      icon: "ai" as const,
      skills: [
        { name: "@google/genai Integration", level: 94 },
        { name: "Git & CI/CD Actions", level: 88 },
        { name: "Docker Containers", level: 80 },
        { name: "Google Cloud Platform", level: 82 }
      ]
    }
  ];

  // Hardcoded Experience timeline
  const experiences = [
    {
      role: "Lead Systems Architect & AI Engineer",
      company: "Synthetix Solutions (Remote)",
      period: "Jul 2025 - Present",
      description: "Designed core serverless backends integrated with Gemini 2.5 Flash agents to execute multi-step analysis on real estate agreements. Accelerated React micro-frontends speeds by 40% with memoization audits."
    },
    {
      role: "Full Stack Software Developer",
      company: "Inovise Tech Systems",
      period: "Sep 2024 - Jun 2025",
      description: "Built scalable relational schema engines and synchronized real-time collaboration tables on Firestore. Established rigorous CI/CD test gates preventing regression bugs."
    },
    {
      role: "Junior Front-End Intern",
      company: "WebLabs Studio",
      period: "Jan 2024 - Aug 2024",
      description: "Implemented fully-responsive UI dashboards using Tailwind CSS and React Router. Participated in structural scrum sprints and code review workshops."
    }
  ];

  useEffect(() => {
    // Retrieve projects, blogs, certs
    getProjects().then(all => {
      setFeaturedProjects(all.filter(p => p.featured).slice(0, 3));
    });
    getBlogs().then(all => {
      setLatestBlogs(all.slice(0, 2));
    });
    getCertificates().then(all => {
      setCertificates(all.slice(0, 3));
    });

    // Retrieve real GitHub stats from local Express endpoint
    fetch("/api/github")
      .then(async res => {
        if (!res.ok) throw new Error(`GitHub endpoint returned ${res.status}`);
        return res.json() as Promise<GithubActivityData>;
      })
      .then(data => {
        setGithubData(data);
      })
      .catch(err => {
        console.error("Error retrieving github statistics:", err);
        setGithubError(true);
      })
      .finally(() => {
        setLoadingGit(false);
      });
  }, []);

  return (
    <div className="min-h-screen overflow-hidden bg-[#14090a] text-[#f7eeee] transition-colors duration-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-fade-in">
        <div className="grid grid-cols-12 gap-5">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="col-span-12 lg:col-span-8 overflow-hidden rounded-[24px] border border-[#6a2429] bg-[radial-gradient(circle_at_20%_10%,rgba(143,29,36,0.35),transparent_40%),linear-gradient(145deg,#220d10,#100708)] px-6 py-12 sm:px-10 sm:py-14 shadow-[0_30px_80px_rgba(0,0,0,0.28)]"
          >
            <div className="relative z-10 flex min-h-[380px] flex-col items-center justify-center text-center">
              <span className="mb-5 rounded-full border border-[#5d292d] bg-[#260f11] px-4 py-2 font-mono text-[9px] uppercase tracking-[0.24em] text-[#dcbfc1]">
                Kathmandu, Nepal • New courses open
              </span>
              <h1 className="max-w-4xl font-serif text-5xl font-black leading-[0.92] tracking-tight text-[#fff2df] sm:text-7xl">
                KRISHNA ACADEMY
              </h1>
              <div className="my-7 h-2 w-full max-w-2xl rounded-full bg-gradient-to-r from-[#25d47b] via-[#4bdd8d] to-[#25d47b] shadow-[0_0_26px_rgba(37,212,123,0.25)]" />
              <h2 className="max-w-2xl text-2xl font-bold leading-tight text-[#30df82] sm:text-4xl">
                Learn. Build. <span className="text-white">Grow.</span>
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#cbb0b2] sm:text-base">
                Practical software development courses, live mentorship, and career-ready projects built for ambitious creators.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link to="/courses" className="inline-flex items-center justify-center rounded-xl border border-[#37df87] bg-[#25c873] px-6 py-3 text-xs font-bold text-[#07170f] transition hover:bg-[#42df91]">
                  Explore courses <ChevronRight size={14} className="ml-1" />
                </Link>
                <Link to="/contact" className="inline-flex items-center justify-center rounded-xl border border-[#7a3438] bg-[#241011] px-6 py-3 text-xs font-bold text-white transition hover:bg-[#351719]">
                  Talk to an instructor
                </Link>
              </div>
            </div>
          </motion.div>


          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="col-span-12 lg:col-span-4 rounded-[32px] border border-[#562126] bg-[#211011] p-6 text-slate-200 shadow-[0_25px_70px_-35px_rgba(0,0,0,0.6)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#c5aaac]">Recent public activity</span>
              <span className="flex items-center space-x-1 rounded-full bg-[#2c1719] px-2 py-0.5 text-[10px] font-mono text-[#d7bfc1]">
                <Github size={11} />
                <span>GitHub</span>
              </span>
            </div>

            {loadingGit ? (
              <div className="my-6 animate-pulse space-y-4">
                <div className="h-10 w-10 rounded-full bg-[#402326]" />
                <div className="h-4 w-28 rounded bg-[#402326]" />
                <div className="h-3 w-4/5 rounded bg-[#402326]" />
              </div>
            ) : githubError || !githubData ? (
              <div className="my-8 rounded-xl border border-[#472124] bg-[#1a0d0e] p-4 text-xs leading-relaxed text-[#b99fa1]">
                Live GitHub activity is temporarily unavailable. Please try again later.
              </div>
            ) : (
              <div className="my-6 space-y-4">
                <div className="flex items-center space-x-3">
                  <img
                    src={githubData.profile.avatar_url}
                    alt="GitHub Profile Avatar"
                    className="h-10 w-10 rounded-full border border-[#643136]"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h4 className="text-sm font-semibold text-white">{githubData.profile.name}</h4>
                    <span className="font-mono text-xs text-[#b99fa1]">@{githubData.profile.login}</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#b99fa1]">{githubData.profile.bio || "No public profile bio."}</p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="rounded-2xl border border-[#472124] bg-[#1a0d0e] p-3">
                    <p className="text-xl font-semibold text-white">{githubData.profile.public_repos}</p>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#a98e90]">Public repos</p>
                  </div>
                  <div className="rounded-2xl border border-[#472124] bg-[#1a0d0e] p-3">
                    <p className="text-xl font-semibold text-white">{githubData.activity.commitsLast7Days}</p>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#a98e90]">Public commits · 7d</p>
                  </div>
                </div>
                <p className="text-[10px] text-[#80696a]">
                  {githubData.activity.latestEventAt
                    ? `Latest public event ${new Date(githubData.activity.latestEventAt).toLocaleDateString()}`
                    : "No recent public events"}
                </p>
              </div>
            )}

            <div className="flex h-14 items-end gap-1 border-t border-[#472124] pt-3" aria-label="Public commit activity for the last seven days">
              {(githubData?.activity.dailyCommits ?? Array(7).fill(0)).map((count, index) => {
                const maxCommits = Math.max(...(githubData?.activity.dailyCommits ?? [0]), 1);
                const day = new Date();
                day.setDate(day.getDate() - (6 - index));
                return (
                  <div
                    key={index}
                    title={`${day.toLocaleDateString(undefined, { weekday: "short" })}: ${count} public commits`}
                    aria-label={`${day.toLocaleDateString(undefined, { weekday: "long" })}: ${count} public commits`}
                    className={`flex-1 rounded-t-sm ${count ? "bg-[#30c978]" : "bg-[#452326]"}`}
                    style={{ height: `${Math.max(4, (count / maxCommits) * 100)}%` }}
                  />
                );
              })}
              {githubData?.profile?.html_url && (
                <a
                  href={githubData.profile.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-1 pl-1 text-[10px] font-mono text-[#b99fa1] transition-colors hover:text-white"
                >
                  <span>Profile</span>
                  <ChevronRight size={10} />
                </a>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="col-span-12 lg:col-span-8 rounded-[32px] border border-zinc-200/80 bg-white/90 p-6 shadow-[0_20px_70px_-35px_rgba(15,23,42,0.2)] backdrop-blur dark:border-slate-800/80 dark:bg-[#111115]/85 sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <span className="mb-0.5 block font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">Coded work</span>
                <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white sm:text-xl">Recent Launches</h2>
              </div>
              <Link to="/courses" className="inline-flex items-center space-x-1 font-mono text-[11px] text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-white">
                <span>Catalog</span>
                <ChevronRight size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {["Full Stack Development", "AI for Developers"].map((course, index) => (
                <div key={course} className="rounded-2xl border border-[#4a171b] bg-[#1d0d0f] p-5">
                  <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#c68f93]">Course 0{index + 1}</span>
                  <h3 className="mt-3 text-sm font-bold text-white">{course}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#b99fa1]">Live instruction, practical projects, and a verified certificate.</p>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-zinc-100 pt-4 text-right dark:border-slate-800">
              <Link to="/courses" className="inline-flex items-center space-x-1.5 font-mono text-xs font-semibold text-blue-500 transition-colors hover:text-blue-600">
                <span>Explore all courses</span>
                <ChevronRight size={13} />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="col-span-12 lg:col-span-4 rounded-[32px] border border-zinc-200/80 bg-white/90 p-6 shadow-[0_20px_70px_-35px_rgba(15,23,42,0.2)] backdrop-blur dark:border-slate-800/80 dark:bg-[#111115]/85"
          >
            <span className="mb-1 block font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">Learning impact</span>
            <h2 className="mb-6 text-lg font-bold tracking-tight text-zinc-900 dark:text-white sm:text-xl">Why students choose us</h2>
            <div className="grid grid-cols-2 gap-3">
              {[["1,700+", "Learners"], ["25+", "Live projects"], ["95%", "Completion"], ["24/7", "Support"]].map(([value, label]) => (
                <div key={label} className="rounded-2xl border border-[#4a171b] bg-[#1d0d0f] p-4">
                  <strong className="block text-xl text-white">{value}</strong>
                  <span className="mt-1 block text-[10px] text-[#b99fa1]">{label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className="col-span-12 lg:col-span-6 rounded-[32px] border border-zinc-200/80 bg-white/90 p-6 shadow-[0_20px_70px_-35px_rgba(15,23,42,0.2)] backdrop-blur dark:border-slate-800/80 dark:bg-[#111115]/85 sm:p-8"
          >
            <span className="mb-1 block font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">Direct wire link</span>
            <h2 className="mb-4 text-lg font-bold tracking-tight text-zinc-900 dark:text-white sm:text-xl">Start a high-impact build</h2>
            <p className="mb-6 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Ready to move from idea to launch? I help companies build performant frontends, scalable APIs, and maintainable cloud systems that deliver results.
            </p>

            <Link
              to="/contact"
              className="inline-flex w-full items-center justify-center rounded-2xl bg-zinc-950 px-4 py-3 font-mono text-xs font-bold text-white transition-all hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
            >
              <span>Book a discovery call</span>
              <ChevronRight size={13} className="ml-1" />
            </Link>
          </motion.div>
        </div>

        <div className="sticky bottom-3 z-20 mx-auto grid max-w-3xl grid-cols-3 rounded-2xl border border-[#73272d] bg-[#16090a]/95 p-2 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl">
          <Link to="/" className="flex flex-col items-center justify-center rounded-xl border border-[#a64147] bg-[#351317] px-3 py-3 text-[#ef8f96]">
            <span className="text-base">⌂</span>
            <span className="mt-1 text-[10px] font-bold">Home</span>
          </Link>
          <Link to="/courses" className="flex flex-col items-center justify-center rounded-xl px-3 py-3 text-[#b99fa1] transition hover:bg-[#261113] hover:text-white">
            <span className="text-base">▣</span>
            <span className="mt-1 text-[10px] font-bold">Courses</span>
          </Link>
          <Link to="/contact" className="flex flex-col items-center justify-center rounded-xl px-3 py-3 text-[#b99fa1] transition hover:bg-[#261113] hover:text-white">
            <span className="text-base">◉</span>
            <span className="mt-1 text-[10px] font-bold">Support</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
