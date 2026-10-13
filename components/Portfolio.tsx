"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from "framer-motion";
import {
  ArrowRight, Award, CheckCircle2, ChevronRight,
  Cloud, Code2, Database, Download, Github, Globe2, Layers3,
  Mail, Menu, MessageCircle, Moon, Search, Send,
  Sparkles, Sun, Terminal, TestTube2, X
} from "lucide-react";
import { profile } from "@/lib/profile";
import ConstellationBackground from "./ConstellationBackground";

const Scene = dynamic(() => import("./Scene"), { ssr: false });
type AnyData = Record<string, any>;

function isSafeProjectRecord(project: AnyData): boolean {
  const title = String(project?.title || "").trim();
  const description = String(project?.description || "").trim();
  const combined = `${title} ${description}`.toLowerCase();

  if (title.length < 2 || title.length > 120) return false;

  const cssSignals = [
    ".css-", "--chakra-", "-webkit-", "-moz-", "display:",
    "background:", "border-radius:", "font-size:", "align-items:",
    "justify-content:", "transition-property:", "padding-inline",
    "appearance:"
  ];

  const signalCount = cssSignals.reduce(
    (count, signal) => count + (combined.includes(signal) ? 1 : 0),
    0
  );

  if ((combined.includes("{") && combined.includes("}")) || signalCount >= 2) return false;
  if (/^(about|skills|experience|projects|certifications|contact|portfolio)$/i.test(title)) return false;

  return true;
}

const reveal = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.16 }, transition: { duration: 0.55 } };

const flagshipTitles = ["QKart QA Automation", "Semantic Job Matcher", "3D Dynamic Portfolio Platform"];
const caseStudies: Record<string, {problem: string; design: string; reliability: string}> = {
  "QKart QA Automation": {
    problem: "Validate registration, login, search, cart and checkout journeys in an e-commerce application.",
    design: "Reusable page objects separate page interactions from TestNG assertions; Apache POI supplies parameterized test data.",
    reliability: "Explicit waits handle dynamic pages, while listener-based screenshots support failure diagnosis."
  },
  "Semantic Job Matcher": {
    problem: "Aggregate jobs from multiple sources and rank them against a candidate profile.",
    design: "Normalize source records, deduplicate jobs and rank title, skills and experience using embeddings and weighted similarity.",
    reliability: "Isolate source failures and persist notification state; Docker packaging and pytest coverage support repeatable execution."
  },
  "3D Dynamic Portfolio Platform": {
    problem: "Present engineering work alongside developer activity without depending on external services being available.",
    design: "Next.js API routes integrate GitHub, LeetCode and Crio with validation, caching and curated project fallbacks.",
    reliability: "Optional 3D loading, reduced-motion support and a resume-grounded assistant keep the core portfolio accessible."
  }
};

export default function Portfolio() {
  const [github, setGithub] = useState<AnyData>({});
  const [leetcode, setLeetcode] = useState<AnyData>({});
  const [crio, setCrio] = useState<AnyData>({ projects: [...profile.crioFallbackProjects, ...profile.fallbackProjects] });
  const [config, setConfig] = useState<AnyData>({ resumeUrl: profile.links.resume });
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileNav, setMobileNav] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("All");
  const [showMore, setShowMore] = useState(false);
  const [showScene, setShowScene] = useState(false);
  const reducedMotion = useReducedMotion();
  const [chat, setChat] = useState(false);
  const [messages, setMessages] = useState([{ role: "assistant", text: "Ask about Mainak's test automation, Python/Java projects, APIs, semantic search, AWS/Linux background, or experience." }]);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const refreshMs = Number(process.env.NEXT_PUBLIC_REFRESH_MS || 300000);

  async function load() {
    const results = await Promise.allSettled([
      fetch("/api/github").then(r => r.json()),
      fetch("/api/leetcode").then(r => r.json()),
      fetch("/api/crio").then(r => r.json()),
      fetch("/api/config").then(r => r.json())
    ]);
    if (results[0].status === "fulfilled" && !results[0].value.error) setGithub(results[0].value);
    if (results[1].status === "fulfilled" && !results[1].value.error) setLeetcode(results[1].value);
    if (results[2].status === "fulfilled") setCrio(results[2].value);
    if (results[3].status === "fulfilled") setConfig({ ...results[3].value, resumeUrl: results[3].value.resumeUrl || profile.links.resume });
  }

  useEffect(() => {
    const saved = window.localStorage.getItem("portfolio-theme") as "dark" | "light" | null;
    const initial = saved || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
    load();
    const id = window.setInterval(load, refreshMs);
    return () => window.clearInterval(id);
  }, [refreshMs]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("portfolio-theme", next);
  }

  async function ask() {
    if (!question.trim() || thinking) return;
    const q = question.trim();
    setMessages(m => [...m, { role: "user", text: q }]);
    setQuestion(""); setThinking(true);
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q }) });
      const j = await r.json();
      setMessages(m => [...m, { role: "assistant", text: j.answer || "I could not answer that from the portfolio data." }]);
    } catch {
      setMessages(m => [...m, { role: "assistant", text: "The assistant is temporarily unavailable." }]);
    } finally { setThinking(false); }
  }

  const totals = useMemo(() => Object.fromEntries((leetcode.breakdown || []).map((x: any) => [x.difficulty, x.count])), [leetcode]);
  const allProjects = useMemo(() => {
    const source = Array.isArray(crio.projects) ? crio.projects : [...profile.crioFallbackProjects, ...profile.fallbackProjects];
    return source.filter(isSafeProjectRecord).map((project: AnyData) => {
      const curated = profile.fallbackProjects.find(p => p.title === project.title);
      return curated ? { ...project, ...curated, githubUrl: curated.githubUrl || project.githubUrl, detailsUrl: project.detailsUrl } : project;
    }).sort((a: AnyData, b: AnyData) => {
      const rank = (title: string) => flagshipTitles.includes(title) ? flagshipTitles.indexOf(title) : 99;
      return rank(a.title) - rank(b.title);
    });
  }, [crio.projects]);
  const hasLeetcode = Number.isFinite(leetcode.accepted);
  const hasContributions = Boolean(github.contributions?.weeks?.length);
  const projectFilters = ["All", "Featured", "Python", "Java", "Selenium", "API", "Semantic Search", "AWS", "AI"];
  const filteredProjects = useMemo(() => allProjects.filter((p: any) => {
    const haystack = [p.title, p.description, p.category, ...(p.skills || [])].filter(Boolean).join(" ").toLowerCase();
    const matchesSearch = !projectSearch.trim() || haystack.includes(projectSearch.trim().toLowerCase());
    const filter = projectFilter.toLowerCase();
    const matchesFilter = projectFilter === "All" ||
      (projectFilter === "Featured" && isFeaturedProject(p.title)) ||
      (projectFilter === "Professional" && /professional/i.test(p.category || "")) ||
      (projectFilter === "Mini" && /mini/i.test(p.category || "")) || haystack.includes(filter);
    return matchesSearch && matchesFilter && (showMore || projectSearch.trim() || projectFilter !== "All" || isFeaturedProject(p.title));
  }), [allProjects, projectSearch, projectFilter, showMore]);

  const navItems = ["Projects", "Experience", "Skills", "About", "Contact"];

  return <MotionConfig reducedMotion="user"><main>
    <a className="skip-link" href="#projects">Skip to projects</a>
    {!reducedMotion && <ConstellationBackground/>}
    <nav className="nav glass">
      <a className="brand" href="#top" aria-label="Mainak Chandra home">MC<span>.</span></a>
      <div className="navlinks">{navItems.map(x => <a key={x} href={`#${x.toLowerCase()}`}>{x}</a>)}</div>
      <div className="nav-actions">
        <a className="nav-email" href={`mailto:${profile.email}`} aria-label={`Email ${profile.name}`}><Mail size={16}/><span>{profile.email}</span></a>
        <button className="icon-button" onClick={toggleTheme} aria-label="Toggle colour theme">{theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}</button>
        <a className="nav-resume" href={config.resumeUrl} target="_blank" rel="noreferrer">Resume <ArrowRight size={15}/></a>
        <button className="icon-button mobile-menu" onClick={() => setMobileNav(v => !v)} aria-label={mobileNav ? "Close navigation" : "Open navigation"} aria-expanded={mobileNav} aria-controls="mobile-navigation"><Menu size={20}/></button>
      </div>
    </nav>
    <AnimatePresence>{mobileNav && <motion.div id="mobile-navigation" className="mobile-nav glass" initial={{opacity:0,y:-12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}}>{navItems.map(x => <a key={x} onClick={() => setMobileNav(false)} href={`#${x.toLowerCase()}`}>{x}<ChevronRight size={16}/></a>)}<a className="mobile-email" onClick={() => setMobileNav(false)} href={`mailto:${profile.email}`}><span><Mail size={16}/> {profile.email}</span><ChevronRight size={16}/></a></motion.div>}</AnimatePresence>

    <section id="top" className="hero">
      <motion.div className="hero-copy" initial={{opacity:0,x:-42}} animate={{opacity:1,x:0}} transition={{duration:.8}}>
        <div className="availability"><span/> Open to SDET, Software Test Engineer and QA Automation opportunities</div>
        <p className="eyebrow">BUILD · TEST · AUTOMATE · RELIABILITY</p>
        <p className="hero-name">{profile.name}</p>
        <h1>QA Automation<br/><span>Engineer.</span></h1>
        <h2>Java · Selenium · TestNG · SQL</h2>
        <p className="hero-summary">{profile.summary}</p>
        <div className="actions">
          <a className="primary" href="#projects">Explore my work <ArrowRight size={18}/></a>
          <a href={config.resumeUrl} target="_blank" rel="noreferrer"><Download size={18}/> Download résumé</a>
        </div>
        <div className="social-row">
          <a href={profile.links.github} target="_blank" rel="noreferrer"><Github size={17}/> GitHub</a>
          <a href={profile.links.leetcode} target="_blank" rel="noreferrer"><Code2 size={17}/> LeetCode</a>
          <a href={profile.links.crio} target="_blank" rel="noreferrer"><Globe2 size={17}/> Crio</a>
        </div>
      </motion.div>
      <motion.div className="scene-wrap" initial={{opacity:0,scale:.86}} animate={{opacity:1,scale:1}} transition={{duration:1}}>
        <div className="scene">{showScene && !reducedMotion ? <Scene/> : <div className="scene-fallback"><TestTube2 size={52}/><p className="eyebrow">QUALITY THROUGH ENGINEERING</p><h3>Build confidence.<br/>Understand failures.<br/>Automate repeatably.</h3><div className="tags"><span>Java</span><span>Selenium</span><span>TestNG</span><span>SQL</span></div>{!reducedMotion && <button className="scene-toggle" onClick={() => setShowScene(true)}>Explore interactive 3D <ArrowRight size={16}/></button>}</div>}</div>
        <div className="floating-card fc-one"><TestTube2 size={18}/><div><b>Test Automation</b><span>Java · Python · Selenium · pytest</span></div></div>
        <div className="floating-card fc-two"><Cloud size={18}/><div><b>Software & Reliability</b><span>APIs · Semantic Search · AWS · Linux</span></div></div>
        <div className="scene-hint">{showScene && !reducedMotion ? "Drag to explore · 3D skills world" : "Test automation · Production reliability"}</div>
      </motion.div>
    </section>

    <section className="trust-strip">
      <div><b>7</b><span>Years engineering experience</span></div><div><b>Up to 95%</b><span>Reporting effort reduced</span></div><div><b>350,000+</b><span>Learner accounts validated</span></div><div><b>3</b><span>Flagship engineering projects</span></div>
    </section>

    <section id="projects" className="section projects-section">
      <motion.div className="section-heading" {...reveal}><div><p className="eyebrow">SELECTED WORK</p><h2>Projects</h2></div><p>Three flagship projects in test automation, semantic search and software reliability. Explore the implementation and engineering decisions behind each.</p></motion.div>
      <div className="project-toolbar">
        <label className="project-search"><Search size={17}/><input value={projectSearch} onChange={e => setProjectSearch(e.target.value)} placeholder="Search projects or technologies" aria-label="Search projects"/></label>
        <div className="project-filters">{projectFilters.map(filter => <button key={filter} aria-pressed={projectFilter === filter} className={projectFilter === filter ? "active" : ""} onClick={() => setProjectFilter(filter)}>{filter}</button>)}</div>
      </div>
      <div className="project-grid">{filteredProjects.map((p: any, i: number) => {
        return <motion.article className={`project-card glass${isFeaturedProject(p.title) ? " flagship" : ""}`} key={`${p.title}-${i}`} {...reveal}>
          <div className="project-card-head"><span className="number">{String(i+1).padStart(2,"0")}</span><span className="project-type">{p.category || "Professional Project"}</span></div>
          {isFeaturedProject(p.title) && <span className="featured-ribbon"><Sparkles size={13}/> Flagship Project</span>}
          <h3>{p.title}</h3>{p.date && <p className="project-date">{p.date}</p>}
          <p className="project-description">{p.description || "Project details are available in the portfolio."}</p>
          {caseStudies[p.title] && <div className="case-study">{Object.entries(caseStudies[p.title]).map(([label, text]) => <div key={label}><h4>{label === "problem" ? "Problem" : label === "design" ? "Design decisions" : "Reliability"}</h4><p>{text}</p></div>)}</div>}
          {Array.isArray(p.scope) && p.scope.length > 0 && <details className="scope-details"><summary>Implementation details</summary><div className="project-scope"><h4>Scope of work</h4><ul>{p.scope.map((item: string) => <li key={item}><CheckCircle2 size={14}/><span>{item}</span></li>)}</ul></div></details>}
          <div className="project-technologies"><h4>Technologies used</h4><div className="tags">{(p.skills || []).slice(0,6).map((skill: string) => <span key={skill}>{skill}</span>)}</div></div>
          <div className="project-links">
            {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}><Github size={15}/> View code</a>}
            {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}><Globe2 size={15}/> Live demo</a>}
            {!p.githubUrl && !p.detailsUrl && !p.demoUrl && <a href={profile.links.crio} target="_blank" rel="noreferrer">View Crio portfolio <ArrowRight size={15}/></a>}
            {p.detailsUrl && <a href={p.detailsUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>View details <ArrowRight size={15}/></a>}
          </div>
        </motion.article>})}</div>
        {!projectSearch.trim() && projectFilter === "All" && <button className="more-projects" aria-expanded={showMore} onClick={() => setShowMore(v => !v)}>{showMore ? "Show flagship projects" : `Explore ${allProjects.filter((p: AnyData) => !isFeaturedProject(p.title)).length} more projects`} <ArrowRight size={16}/></button>}
        {filteredProjects.length === 0 && <div className="empty-state">No projects match the current search or filter.</div>}
    </section>

    <section id="experience" className="section experience-section">
      <motion.div className="section-heading" {...reveal}><div><p className="eyebrow">CAREER JOURNEY</p><h2>Experience shaped by ownership.</h2></div><p>From AWS/Linux systems engineering at TCS to large-scale validation, release assurance, RCA and AI automation at PwC.</p></motion.div>
      <div className="timeline">{profile.experience.map((e, i) => <motion.article className="timeline-item" key={e.company} {...reveal}>
        <div className="timeline-marker"><span>{String(i+1).padStart(2,"0")}</span></div>
        <div className="timeline-card glass">
          <div className="timeline-top"><div><p className="role">{e.role}</p><h3>{e.company}</h3></div><span className="period">{e.period}</span></div>
          <ul>{e.points.map(p => <li key={p}><CheckCircle2 size={17}/><span>{p}</span></li>)}</ul>
        </div>
      </motion.article>)}</div>
    </section>

    <section id="skills" className="section">
      <motion.div className="section-heading" {...reveal}><div><p className="eyebrow">CORE CAPABILITIES</p><h2>Skills aligned to software testing, backend integration and reliability engineering.</h2></div><p>Core tools for building tests, validating data and diagnosing failures. Specialist technologies are shown with the projects that use them.</p></motion.div>
      <div className="skill-category-grid">
        <SkillCard icon={<Terminal/>} title="Programming" items={["Java", "Python", "TypeScript", "SQL / T-SQL"]}/>
        <SkillCard icon={<TestTube2/>} title="UI Automation" items={["Selenium WebDriver", "TestNG", "Page Object Model", "Data-Driven Testing", "Explicit Waits", "Failure Screenshots"]}/>
        <SkillCard icon={<Database/>} title="APIs & Data Validation" items={["REST APIs", "JSON", "API Integration", "MySQL", "Microsoft SQL Server", "Data Reconciliation"]}/>
        <SkillCard icon={<Layers3/>} title="Build & CI/CD" items={["Git", "GitHub Actions", "Gradle", "Docker", "pytest", "Unit Testing"]}/>
        <SkillCard icon={<Cloud/>} title="Production Reliability" items={["AWS", "Linux", "CloudWatch", "SQL Troubleshooting", "Root Cause Analysis", "Release Validation"]}/>
      </div>
    </section>

    <section id="about" className="section split-section">
      <motion.div {...reveal}><p className="eyebrow">ABOUT ME</p><h2>From production reliability to automated quality.</h2></motion.div>
      <motion.div className="about-copy" {...reveal}><p>{profile.about}</p><div className="about-points"><span><CheckCircle2/> Java, Python and Selenium automation</span><span><CheckCircle2/> APIs, semantic search and software projects</span><span><CheckCircle2/> AWS/Linux production reliability</span><span><CheckCircle2/> Release validation and structured RCA</span></div></motion.div>
    </section>

    {(hasContributions || hasLeetcode) && <section className="section data-section">
      <motion.div className="section-heading" {...reveal}><div><p className="eyebrow">LIVE DEVELOPMENT DATA</p><h2>GitHub and LeetCode.</h2></div><p>Live GitHub and LeetCode signals remain synchronized to demonstrate ongoing engineering and problem-solving activity.</p></motion.div>
      <div className="data-grid">
        {hasContributions && <div className="data-card glass"><div className="data-card-title"><Github/><div><h3>GitHub activity</h3><span>{github.contributionsConfigured ? "Live 12-month contribution data" : "GitHub activity"}</span></div></div><ContributionGraph data={github.contributions}/></div>}
        {hasLeetcode && <div className="data-card glass"><div className="data-card-title"><Code2/><div><h3>LeetCode progress</h3><span>Live solved-problem tracking</span></div></div><div className="leetcode-panel"><div className="donut" style={{"--p":`${Math.min(100, leetcode.acceptanceRate || 0) * 3.6}deg`} as any}><div><b>{leetcode.acceptanceRate ?? "—"}%</b><span>Acceptance</span></div></div><div className="difficulty"><Progress label="Easy" value={totals.Easy || 0} max={Math.max(1,...Object.values(totals).map(Number))}/><Progress label="Medium" value={totals.Medium || 0} max={Math.max(1,...Object.values(totals).map(Number))}/><Progress label="Hard" value={totals.Hard || 0} max={Math.max(1,...Object.values(totals).map(Number))}/></div><div className="rank"><small>Global ranking</small><b>{leetcode.ranking?.toLocaleString?.() ?? "—"}</b><span>{leetcode.submissions ?? 0} submissions</span></div></div></div>}
      </div>
    </section>}

    <section id="education" className="section">
      <motion.div className="section-heading" {...reveal}><div><p className="eyebrow">EDUCATION</p><h2>Academic foundation.</h2></div><p>B.Tech in Electronics and Communication Engineering from the National Institute of Technology, Arunachal Pradesh.</p></motion.div>
      <div className="credential-grid">{profile.certifications.map((c, i) => <motion.article className="credential glass" key={c.title} {...reveal}><div className="credential-icon">{i===0?<Sparkles/>:i===1?<TestTube2/>:<Award/>}</div><div><span>{c.type}</span><h3>{c.title}</h3><p>{c.issuer}</p><small>{c.period}</small></div></motion.article>)}</div>
    </section>

    <section id="contact" className="section contact-section">
      <motion.div className="contact-card" {...reveal}>
        <div><p className="eyebrow">LET'S WORK TOGETHER</p><h2>Looking for an engineer who combines test automation with software and production reliability?</h2><p>Reach out for SDET, Software Test Engineer, QA Automation, test infrastructure, or reliability-focused opportunities.</p></div>
        <div className="contact-actions"><a className="primary" href={`mailto:${profile.email}`}><Mail size={18}/> Email Mainak</a><a href={profile.links.github} target="_blank" rel="noreferrer"><Github size={18}/> View GitHub</a><a href={config.resumeUrl} target="_blank" rel="noreferrer"><Download size={18}/> Download résumé</a></div>
      </motion.div>
    </section>

    <footer><div><a className="brand" href="#top">MC<span>.</span></a><a className="footer-email" href={`mailto:${profile.email}`}><Mail size={16}/><span>{profile.email}</span></a><p>© 2026 Mainak Chandra. All Rights Reserved.</p></div><div><a href={profile.links.github} target="_blank" rel="noreferrer">GitHub</a><a href={profile.links.leetcode} target="_blank" rel="noreferrer">LeetCode</a><a href={profile.links.crio} target="_blank" rel="noreferrer">Crio</a></div></footer>

    <button className="chat-launch" onClick={() => setChat(v => !v)} aria-label={chat ? "Close portfolio assistant" : "Open portfolio assistant"} aria-expanded={chat} aria-controls="portfolio-assistant">{chat ? <X/> : <MessageCircle/>}<span>Ask AI</span></button>
    <AnimatePresence>{chat && <motion.aside id="portfolio-assistant" aria-label="Portfolio assistant" className="chat glass" initial={{opacity:0,y:18,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:18,scale:.96}}><div className="chat-head"><div><Sparkles size={18}/><span>Portfolio assistant</span></div><button aria-label="Close assistant" onClick={() => setChat(false)}><X size={18}/></button></div><div className="chat-messages" role="log" aria-live="polite">{messages.map((m,i)=><div key={i} className={m.role}>{m.text}</div>)}{thinking&&<div className="assistant">Thinking…</div>}</div><div className="chat-input"><input value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>e.key==="Enter"&&ask()} aria-label="Your question about Mainak" placeholder="Ask about experience or skills"/><button aria-label="Send question" disabled={thinking || !question.trim()} onClick={ask}><Send size={17}/></button></div></motion.aside>}</AnimatePresence>
  </main></MotionConfig>;
}

function SkillCard({icon,title,items}:{icon:React.ReactNode,title:string,items:string[]}){return <motion.article className="skill-card glass" {...reveal}><div className="skill-icon">{icon}</div><h3>{title}</h3><div className="skill-list">{items.map(x=><span key={x}>{x}</span>)}</div></motion.article>}
function Progress({label,value,max}:{label:string,value:number,max:number}){return <div className="progress"><div><span>{label}</span><b>{value}</b></div><div className="track"><span style={{width:`${Math.max(4,(value/max)*100)}%`}}/></div></div>}
function ContributionGraph({data}:{data:any}){const weeks=data?.weeks||[];if(!weeks.length)return <div className="graph-empty"><Github size={28}/><p>Explore code and recent work on GitHub.</p></div>;return <div className="contribution-wrap"><div className="contribution-grid">{weeks.flatMap((w:any)=>w.contributionDays||w.days||[]).map((d:any,i:number)=><span key={i} title={`${d.date}: ${d.contributionCount}`} className={`level-${Math.min(4,d.contributionLevel ?? (d.contributionCount === 0 ? 0 : d.contributionCount < 3 ? 1 : d.contributionCount < 6 ? 2 : d.contributionCount < 10 ? 3 : 4))}`}/>)}</div><div className="graph-caption"><span>{data.totalContributions} contributions in the last year</span><span>Less <i className="level-0"/><i className="level-1"/><i className="level-2"/><i className="level-3"/><i className="level-4"/> More</span></div></div>}
function isFeaturedProject(title: string) { return flagshipTitles.includes((title || "").trim()); }
