import React, { useEffect, useState } from "react";
import { getCourses } from "../services/courseService";
import { Course } from "../types";
import { AlertCircle, Search, SlidersHorizontal, Terminal } from "lucide-react";

export default function Projects() {
  const [projects, setProjects] = useState<Course[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCourses()
      .then(all => {
        setProjects(all.filter(course => course.published));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Compute all unique technology tags across all projects
  const allTags = ["All", ...Array.from(new Set(projects.map(p => p.category).filter(Boolean)))];

  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
      p.description.toLowerCase().includes(search.toLowerCase());
    
    const matchesTag = selectedTag === "All" || p.category === selectedTag;
    
    return matchesSearch && matchesTag;
  });

  return (
    <div className="min-h-screen bg-zinc-50/40 dark:bg-zinc-950 py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Title */}
        <div className="border-b border-zinc-200/50 dark:border-zinc-800/40 pb-8 mb-12">
          <span className="font-mono text-xs text-zinc-400 uppercase tracking-widest block mb-2">Academy Catalog</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Available Courses
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Practical, career-ready courses covering modern software engineering and AI.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between mb-8">
          {/* Search box */}
          <div className="relative flex-grow max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search project titles, specifications..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-gray-800 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-zinc-500 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          {/* Tag pills */}
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 font-mono text-[10px]">
            {allTags.slice(0, 8).map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? "bg-zinc-900 border-zinc-900 text-white dark:bg-zinc-100 dark:border-zinc-100 dark:text-zinc-900"
                    : "bg-white border-zinc-200 hover:border-zinc-300 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-810 h-72 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl max-w-sm mx-auto">
            <AlertCircle size={24} className="mx-auto text-zinc-400 mb-3" />
            <span className="font-mono text-xs uppercase block text-zinc-400 mb-1">State: No matches</span>
            <p className="text-xs text-zinc-500 px-4">No portfolio deliverables match your specific keyword filters or technology tag.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredProjects.map((course) => (
              <article key={course.id} className="overflow-hidden rounded-2xl border border-[#4a171b] bg-[#211011] shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
                {course.coverImage ? (
                  <img src={course.coverImage} alt={course.title} className="h-44 w-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="flex h-44 items-end bg-[radial-gradient(circle_at_top_right,_rgba(143,29,36,0.5),transparent_45%),linear-gradient(135deg,#351417,#12090a)] p-5">
                    <span className="rounded-full border border-[#704044] px-3 py-1 text-[9px] font-mono uppercase text-[#d7b5b7]">{course.category}</span>
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-center justify-between text-[9px] font-mono uppercase text-[#b99fa1]">
                    <span>{course.level}</span>
                    <span>{course.durationHours}h</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-white">{course.title}</h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#b99fa1]">{course.description}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-[#3b171a] pt-4">
                    <strong className="text-lg text-[#efcfd1]">{course.currency.toUpperCase()} {Number(course.price).toFixed(2)}</strong>
                    <button className="rounded-lg bg-[#25c873] px-4 py-2 text-xs font-bold text-[#07170f] hover:bg-[#42df91]">Enroll</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
