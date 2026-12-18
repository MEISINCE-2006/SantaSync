import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Ticket, ShieldCheck, Shuffle, Heart, UsersRound, RefreshCw,
  Snowflake, Menu, X, Pause, Play, Plus, Gift, Mail, Hand,
} from "lucide-react";
import { useAuth } from "./hooks/useAuth";
import { Logo, ThemeToggle } from "./ui";

const features = [
  [Shuffle, "Smart matching", "Everyone gives and receives a gift. Nobody draws their own name."],
  [UsersRound, "Restricted pairs", "Keep partners apart with one-way or mutual exclusions."],
  [Heart, "Private wishlists", "Share your gift ideas and preferences only with your Santa."],
  [RefreshCw, "Dropout recovery", "Keep as many original matches as possible if someone leaves."],
] as const;
const steps = [
  [Gift, "Plan the exchange", "Set your budget, gift rules and exchange date."],
  [Mail, "Invite your people", "Share a private invitation code with friends, family or teammates."],
  [Snowflake, "Reveal your match", "Draw names. Each person sees only their own recipient."],
] as const;
const questions = [
  ["How do I join?", "Sign in, select Join an Exchange and enter the invitation code from your organizer."],
  ["Can I change my wishlist?", "Yes. Open My Wishlist, choose your exchange and edit your ideas."],
  ["What if a draw is impossible?", "The organizer can remove restrictions or invite more people before trying again."],
  ["What if someone drops out?", "The organizer reviews the request and starts recovery. The server checks restrictions and purchased gifts, then reports how many matches stayed intact. Only affected givers receive private updates."],
] as const;

function scrollToChapter(target: HTMLElement, smooth: boolean) {
  const header = target.closest(".ss-page")?.querySelector("header")?.offsetHeight ?? 0;
  const offset = target.id === "home" ? 0 : header;
  window.scrollTo({
    top: window.scrollY + target.getBoundingClientRect().top - offset,
    behavior: smooth ? "smooth" : "instant",
  });
}

function Navbar(): React.ReactElement {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <header className="ss-head" onKeyDown={e => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <div className="ss-wrap ss-bar">
        <Logo />
        <nav id="ss-links" aria-label="Main" data-open={open}>
          {([["home","Home"],["features","Features"],["how","How it works"],["about","About"]] as const).map(([id,label]) =>
            <a key={id} href={"#" + id} onClick={event => {
              setOpen(false);
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
              const target = document.getElementById(id);
              if (!target) return;
              event.preventDefault();
              if (location.hash !== "#"+id) history.pushState(history.state,"","#"+id);
              const motion = target.closest(".ss-page")?.getAttribute("data-playing")==="true" &&
                !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              scrollToChapter(target,motion);
              target.focus({preventScroll:true});
            }}>{label}</a>
          )}
        </nav>
        <div className="ss-controls">
          <ThemeToggle />
          <Link className="ss-btn ss-login" to={user ? "/dashboard" : "/login"}>
            {user ? "Dashboard" : "Login"} <ArrowRight />
          </Link>
          <button type="button" className="ss-menu" ref={trigger} aria-controls="ss-links"
            aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
  );
}

// The canvas is transparent to clicks. Listen on its parent so links and scrolling still work.
function Snow({ running, toggle }: { running: boolean; toggle: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const active = useRef(running);
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    active.current = running;
    refresh.current();
  }, [running]);
  useEffect(() => {
    if (!canvas.current?.parentElement) return;
    const el = canvas.current;
    const host = canvas.current.parentElement;
    const context = el.getContext("2d");
    if (!context) return;
    const ctx = context;
    let w = 0, h = 0, frame = 0, last = 0, visible = true;
    let flakes: Array<{ x: number; y: number; r: number; vx: number }> = [];
    let bank: Array<{ top: number; cut: number }> = [];
    let pointer: { x: number; y: number } | null = null;
    function resize() {
      w = host.clientWidth;
      h = host.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = Array.from({length: Math.min(200, Math.ceil(w * h / 4800))}, () => ({
        x: Math.random()*w, y: Math.random()*h, r: 0.7 + Math.random()*2.2, vx: 0
      }));
      bank = Array.from({length: Math.ceil(w/3)+1}, (_,i) => ({
        top: 29 + 10*Math.sin(i/24) + 5*Math.sin(i/8) + Math.random()*3, cut: 0
      }));
      paint(0);
    }
    function paint(dt: number) {
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle = "#fff";
      for (const f of flakes) {
        f.y += (13 + f.r*13)*dt;
        f.x += (Math.sin(f.y/48 + f.r)*11 + f.vx)*dt;
        f.vx *= Math.exp(-4*dt);
        if (f.y > h) { f.y = -4; f.x = Math.random()*w; }
        if (f.x < -5) f.x = w+4;
        if (f.x > w+5) f.x = -4;
        ctx.globalAlpha = 0.18 + f.r*0.2;
        ctx.beginPath();
        ctx.arc(f.x,f.y,f.r,0,Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = getComputedStyle(host).getPropertyValue("--ss-snow").trim() || "#eef8ff";
      ctx.beginPath();
      ctx.moveTo(0,h);
      bank.forEach((b,i) => {
        b.cut = Math.max(0,b.cut-dt*4);
        ctx.lineTo(i*3,h-Math.max(0,b.top-b.cut));
      });
      ctx.lineTo(w,h);
      ctx.fill();
    }
    function brush(e: PointerEvent) {
      const box = el.getBoundingClientRect();
      const x = e.clientX-box.left, y = e.clientY-box.top;
      if (active.current) {
        host.style.setProperty("--glow-x", x+"px");
        host.style.setProperty("--glow-y", y+"px");
      }
      const from = pointer || {x,y};
      const dx = x-from.x, dy = y-from.y;
      // Distance to the whole stroke keeps fast swipes continuous.
      function distance(px: number, py: number) {
        const t = Math.max(0,Math.min(1,((px-from.x)*dx+(py-from.y)*dy)/(dx*dx+dy*dy || 1)));
        return Math.hypot(px-from.x-t*dx,py-from.y-t*dy);
      }
      for (const f of flakes) {
        const d = distance(f.x,f.y);
        if (d < 74) {
          const side = Math.sign(f.x-x) || 1;
          f.x += side*(74-d);
          f.vx = side*115;
        }
      }
      if (Math.max(y,from.y) > h-100) bank.forEach((b,i) => {
        b.cut = Math.max(b.cut, Math.min(b.top, (55-distance(i*3,h-b.top/2))*1.6));
      });
      pointer = {x,y};
      if (!active.current) paint(0);
    }
    function clearPointer() { pointer = null; }
    function tick(now: number) {
      if (now-last >= 1000/45) {
        paint(Math.min(0.05,(now-last)/1000));
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && active.current && !document.hidden) frame = requestAnimationFrame(tick);
    }
    refresh.current = sync;
    resize();
    const size = new ResizeObserver(resize);
    size.observe(host);
    const view = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; sync(); });
    view.observe(host);
    document.addEventListener("visibilitychange",sync);
    host.addEventListener("pointermove",brush);
    host.addEventListener("pointerdown",brush);
    host.addEventListener("pointerleave",clearPointer);
    host.addEventListener("pointercancel",clearPointer);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange",sync);
      host.removeEventListener("pointermove",brush);
      host.removeEventListener("pointerdown",brush);
      host.removeEventListener("pointerleave",clearPointer);
      host.removeEventListener("pointercancel",clearPointer);
    };
  }, []);
  return <>
    <canvas className="ss-snow" ref={canvas} aria-hidden="true" />
    <button className="ss-pause" type="button" onClick={toggle}>
      {running ? <Pause /> : <Play />} {running ? "Pause motion" : "Play motion"}
    </button>
  </>;
}

function Globe() {
  const id = useId().replace(/:/g,"");
  const fill = (name: string) => "url(#" + id + name + ")";
  return (
    <svg className="ss-globe" viewBox="0 0 540 530" role="img" aria-label="A snow globe with a warmly lit cabin, pine trees and wrapped presents">
      <defs>
        <linearGradient id={id+"sky"} x2="0" y2="1">
          <stop stopColor="#133467"/><stop offset=".55" stopColor="#398eb4"/><stop offset="1" stopColor="#b1f4ed"/>
        </linearGradient>
        <radialGradient id={id+"glass"}>
          <stop offset=".75" stopColor="white" stopOpacity="0"/>
          <stop offset=".96" stopColor="#c2faff" stopOpacity=".28"/>
          <stop offset="1" stopColor="white" stopOpacity=".78"/>
        </radialGradient>
        <linearGradient id={id+"wood"}>
          {["#612238","#df3746","#ff7062","#c51e3c","#641731"].map((c,i)=>
            <stop key={c} offset={i/4} stopColor={c}/>)}
        </linearGradient>
        <clipPath id={id+"ball"}><circle cx="270" cy="233" r="207"/></clipPath>
        <g id={id+"pine"}>
          <path fill="#123558" d="M-5 0v-26h10V0z"/>
          {[0,1,2].map(i=><g key={i} transform={`translate(0 ${-10-i*31}) scale(${1-i*.18})`}>
            <path fill="#0a5762" d="M0-86 -44-4Q0 9 44-4Z"/>
            <path fill="#123f55" d="M0-86V2Q22 2 44-4Z"/>
            <path fill="#d4f1ff" d="M0-88 -39-15Q-23-12-15-22Q0-7 15-22Q27-13 39-15Z"/>
            <path fill="white" d="M0-88 -34-25Q-8-28 5-57Z"/>
          </g>)}
        </g>
        <g id={id+"parcel"}>
          <rect x="-33" y="-48" width="66" height="48" rx="4" fill="currentColor"/>
          <path fill="#112346" opacity=".25" d="M-33-44h66v11h-66zM12-38h21V0H12z"/>
          <rect x="-37" y="-54" width="74" height="16" rx="4" fill="currentColor"/>
          <path stroke="#ffda87" strokeWidth="10" d="M0-54V0"/>
          <path fill="none" stroke="#ffda87" strokeWidth="5" d="M0-55C-35-96-35-48 0-55C35-96 35-48 0-55Z"/>
        </g>
      </defs>
      <ellipse cx="270" cy="485" rx="204" ry="18" fill="#02132f" opacity=".3"/>
      <g clipPath={fill("ball")}>
        <circle cx="270" cy="233" r="207" fill={fill("sky")}/>
        <circle cx="336" cy="119" r="58" fill="#fff4cd" opacity=".12"/>
        <circle cx="336" cy="119" r="40" fill="#fff2cc"/>
        {Array.from({length:70},(_,i)=><circle key={i} cx={65+i*137%410} cy={42+i*i*17%278} r={1+i%3*.5} fill="white" opacity=".75"/>)}
        <path fill="#7eb6d9" d="M40 273 172 134 256 234 379 155 509 279V420H40Z"/>
        <path fill="#def3ff" d="M122 187 172 134 219 190 180 166 166 182 158 172Z M335 184 379 155 425 199 377 175 369 185Z"/>
        <path fill="#467ba7" d="M45 201 223 286 457 196 499 355H45Z"/>
        <path fill="#cee7fb" d="M38 306Q186 256 454 312L483 455H42Z"/>
        {([[104,318,.76],[157,321,1.23],[204,304,.61],[386,309,1.36],[429,332,.9]] as const).map(([x,y,s])=>
          <use key={x} href={"#"+id+"pine"} transform={`translate(${x} ${y}) scale(${s})`}/>)}
        <path fill="#a43a35" d="M185 331V258L250 199 311 258V331Z"/>
        <path fill="#662239" d="M311 257H365V331H311ZM321 237V193H342V237Z"/>
        <path fill="#e25543" d="M250 198H319L379 262H310Z"/>
        <path stroke="#fff" strokeWidth="15" strokeLinejoin="round" strokeLinecap="round" fill="none" d="M175 262 250 194H318L378 260H314L250 194M319 192H344"/>
        <path fill="#ffcf68" stroke="#55223b" strokeWidth="5" d="M232 332V281Q248 258 264 281V332ZM198 275H222V303H198ZM274 275H298V303H274ZM324 275H350V303H324Z"/>
        <circle cx="249" cy="240" r="12" fill="#ffe391"/>
        {[210,286,337].map(x=><path key={x} stroke="#863337" strokeWidth="3" d={`M${x} 275v28m-12-14h24`}/>)}
        <path fill="#f9fdff" d="M45 319Q193 349 310 323T503 314V449H45Z"/>
        <path fill="#b7dbf7" d="M242 331Q310 343 258 361T235 429H403Q251 390 291 369T257 331Z"/>
        <use href={"#"+id+"pine"} transform="translate(139 373) scale(.91)"/>
        <use href={"#"+id+"pine"} transform="translate(403 375) scale(.73)"/>
        <use href={"#"+id+"parcel"} transform="translate(323 379) rotate(-7) scale(.63)" color="#e52f43"/>
        <use href={"#"+id+"parcel"} transform="translate(361 388) scale(.49)" color="#088878"/>
        {[0,1,2].map(layer => (
          <g key={layer} className="ss-flurry">
            {Array.from({length:38},(_,i) =>
              <circle key={i} cx={67+(i*157+layer*51)%404} cy={35+(i*89+layer*41)%395}
                r={1+layer*.65} fill="white" opacity={0.55+layer*.18}/>)}
          </g>
        ))}
        <circle cx="270" cy="233" r="207" fill={fill("glass")}/>
        <path d="M113 157Q139 94 214 66" stroke="white" opacity=".5" strokeWidth="13" strokeLinecap="round" fill="none"/>
      </g>
      <circle cx="270" cy="233" r="207" fill="none" stroke="#d4f6ff" strokeWidth="3"/>
      <path fill={fill("wood")} d="M155 404Q270 424 385 404L421 466Q427 485 270 488Q113 485 119 466Z"/>
      <path stroke="#ffcf7d" strokeWidth="5" fill="none" d="M150 415Q270 437 390 415M122 465Q270 496 418 465"/>
      <Snowflake x="251" y="432" width="38" height="38" color="#ffe1a0" strokeWidth="1.5"/>
      {([[66,114,1],[468,83,.7],[482,353,1.1],[44,303,.55]] as const).map(([x,y,s])=>
        <path key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="#ffdb96" d="M0-23Q2-2 17 0Q2 2 0 23Q-2 2-17 0Q-2-2 0-23"/>)}
    </svg>
  );
}

function Landscape() {
  const id = useId().replace(/:/g,"") + "fir";
  return (
    <div className="ss-land" aria-hidden="true">
      <div className="ss-lights"><i/><i/><i/></div>
      <div className="ss-meteor" />
      <svg viewBox="0 0 1500 220" preserveAspectRatio="none">
        <defs>
          <path id={id} d="M0 0L-12 36 -6 34 -19 58 -10 54 -26 83 -17 80 -33 108 -4 104 -4 118 4 118 4 104 33 108 17 80 26 83 10 54 19 58 6 34 12 36Z"/>
        </defs>
        {[0,1,2].map(layer => (
          <g key={layer} fill={["#33648a","#1a4066","#0b2444"][layer]}>
            {Array.from({length:85},(_,i) => {
              const x = i*18;
              const scale = .23 + (i*53+layer*13)%37/85 + Math.pow(Math.abs(x-750)/750,8)*.76;
              const y = 131+layer*25+Math.sin(i*.14+layer*2)*19;
              return <use key={i} href={"#"+id} transform={`translate(${x} ${y-scale*99}) scale(${scale})`}/>;
            })}
            <polygon points={"0,220 " + Array.from({length:85},(_,i) =>
              (i*18) + "," + (129+layer*25+Math.sin(i*.14+layer*2)*19)
            ).join(" ") + " 1512,220"}/>
          </g>
        ))}
      </svg>
    </div>
  );
}

function SnowGlobe({ running }: { running: boolean }) {
  const [burst, setBurst] = useState(0);
  const [night, setNight] = useState(false);
  return (
    <button className="ss-orb" type="button" aria-label="Shake the snow globe and change the sky"
      data-night={night}
      onClick={() => {
        setNight(v => !v);
        if (running) setBurst(n => n+1);
      }}
      onPointerMove={event => {
        if (!running || event.pointerType === "touch") return;
        const node = event.currentTarget;
        const rect = node.getBoundingClientRect();
        node.style.setProperty("--rx", (0.5-(event.clientY-rect.top)/rect.height)*13+"deg");
        node.style.setProperty("--ry", ((event.clientX-rect.left)/rect.width-0.5)*17+"deg");
      }}
      onPointerLeave={event => {
        event.currentTarget.style.removeProperty("--rx");
        event.currentTarget.style.removeProperty("--ry");
      }}>
      <span className="ss-tilt">
        <span className="ss-float">
          <span key={burst} className={burst ? "ss-shake" : undefined}><Globe /></span>
        </span>
      </span>
      <span className="ss-shake-label"><Hand size={16}/> {running ? "Tap to shake" : "Change sky"}</span>
    </button>
  );
}

const chapters = ["home", "features", "how", "about"] as const;

// Map each chapter's position in the viewport to its own reversible timeline.
function useJourney(running: boolean) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const scenes = Array.from(page.querySelectorAll<HTMLElement>("[data-scene]"));
    const links = Array.from(page.querySelectorAll<HTMLAnchorElement>("#ss-links a"));
    const bar = page.querySelector("header");
    const visibility=new IntersectionObserver(entries=>{
      for(const entry of entries) entry.target.classList.toggle("ss-offscreen",!entry.isIntersecting);
    },{rootMargin:"120px"});
    page.querySelectorAll(".ss-hero,.ss-pin,.ss-post").forEach(item=>visibility.observe(item));
    const reveals = page.querySelectorAll<HTMLElement>(".ss-card,.ss-steps li,.ss-demo,.ss-end,details");
    const entrances = new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if(entry.isIntersecting){
          entry.target.classList.remove("ss-enter");
          entrances.unobserve(entry.target);
        }
      }
    },{rootMargin:"0px 0px -4% 0px"});
    if(running) reveals.forEach(item=>{
      if (item.getBoundingClientRect().top>window.innerHeight){
        item.classList.add("ss-enter");
        entrances.observe(item);
      }
    });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const clamp = (n:number) => Math.max(0,Math.min(n,1));
    function update() {
      frame = 0;
      const height = window.innerHeight;
      const rects = scenes.map(scene => scene.getBoundingClientRect());
      const header = bar?.offsetHeight ?? 80;
      const animate = running && !motion.matches;
      let current = 0;
      page?.style.setProperty("--head",header+"px");
      rects.forEach(({top,height:h},i) => {
        if (top < header+height*.3) current = i;
        const scene = scenes[i];
        if (!scene) return;
        const progress = clamp((height-top)/(height+Math.min(h,height*1.1)));
        const p = animate ? progress : .48;
        const flight = clamp((p-.04)*1.14);
        scene.style.setProperty("--flight",flight*100+"%");
        scene.style.setProperty("--drift",((p-.5)*55)+"px");
        scene.style.setProperty("--fall",((p-.5)*148)+"px");
        scene.style.setProperty("--lift",animate ? (1-clamp((height-top)/Math.min(height*.6,420)))*65+"px" : "0px");
        scene.style.setProperty("--appear",animate ? String(.12+.88*clamp((height-top)/(height*.44))) : "1");
        scene.style.setProperty("--zoom",String(1+Math.max(0,p-.5)*.21));
      });
      links.forEach((a,i) => {
        if(i===current) a.setAttribute("aria-current","location");
        else a.removeAttribute("aria-current");
      });
      const first = rects[0], end = rects[3];
      if(first && end) page?.style.setProperty("--read",String(clamp((header-first.top)/Math.max(1,end.top-first.top))));
    }
    function queue() { if(!frame) frame=requestAnimationFrame(update); }
    const observer = new ResizeObserver(queue);
    observer.observe(page);
    if(bar) observer.observe(bar);
    window.addEventListener("scroll",queue,{passive:true});
    window.addEventListener("resize",queue);
    motion.addEventListener("change",queue);
    update();
    return () => {
      visibility.disconnect();
      entrances.disconnect();
      reveals.forEach(item=>item.classList.remove("ss-enter"));
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",queue);
      window.removeEventListener("resize",queue);
      motion.removeEventListener("change",queue);
    };
  },[running]);
  return root;
}

function Sleigh() {
  return <svg className="ss-sleigh" viewBox="0 0 310 145" aria-hidden="true">
    <g fill="none" stroke="#ffdb81" strokeWidth="3" strokeLinecap="round">
      <path d="M94 74Q163 116 250 63M102 69Q170 98 249 59"/>
      <path d="M18 126H135Q170 127 159 110Q153 105 149 114M48 111V126M119 108V126" strokeWidth="5"/>
    </g>
    <path fill="#13847a" d="M34 43Q-5 67 20 100L78 102Q92 55 49 43L59 25 28 30Z"/>
    <path stroke="#ffd178" strokeWidth="5" d="M31 44L53 43"/>
    <path fill="#d42544" d="M58 96Q48 46 88 45Q108 48 112 88Z"/>
    <path d="M94 64Q114 85 127 62" stroke="#ff4552" strokeWidth="15" strokeLinecap="round" fill="none"/>
    <circle cx="129" cy="60" r="8" fill="#0d4a52"/>
    <circle cx="86" cy="41" r="22" fill="#ffd2a0"/>
    <path fill="white" d="M64 34Q50 53 72 71L87 82Q114 72 109 44Q99 48 92 43Q77 58 64 34"/>
    <circle cx="96" cy="38" r="2.8" fill="#12243a"/>
    <circle cx="105" cy="44" r="5" fill="#fa8d73"/>
    <path fill="#ed304b" d="M58 32Q52 2 27 19Q73-13 105 28Z"/>
    <path d="M60 32L105 28" stroke="white" strokeWidth="10" strokeLinecap="round"/>
    <circle cx="29" cy="19" r="8" fill="white"/>
    <path fill="#b41636" stroke="#ffd37b" strokeWidth="4" d="M12 73Q72 88 126 81L147 68Q143 115 112 116H54Q24 116 12 73Z"/>
    <path d="M29 91Q84 107 138 89" fill="none" stroke="#ef4953" strokeWidth="7"/>
    <Snowflake x="65" y="85" width="25" height="25" color="#ffe8b7"/>
    <g className="ss-deer">
      <path d="M217 75L191 93 172 91M221 80L211 107 191 115M240 73L265 90 282 85M233 74L250 105 274 105"
        fill="none" stroke="#a95c32" strokeWidth="8" strokeLinecap="round"/>
      <path fill="#cd8143" d="M201 64Q170 42 192 73Q219 103 248 73L268 44 247 32 230 56Q214 52 201 64"/>
      <path d="M250 28Q222 24 223 6M238 25L237 9M263 24L268 5M265 16L277 10" stroke="#ffc889" strokeWidth="5" strokeLinecap="round" fill="none"/>
      <path fill="#e49b55" d="M245 41Q213 21 244 25Q278 9 284 36L298 39Q302 60 259 53Z"/>
      <circle cx="272" cy="35" r="3" fill="#18233b"/>
      <circle cx="298" cy="40" r="7" fill="#ff4862"/>
      <path stroke="#ef3148" strokeWidth="7" d="M241 44L257 57"/>
      <circle cx="253" cy="57" r="5" fill="#ffda70"/>
    </g>
  </svg>;
}

function Postcard({chapter}:{chapter:1|2|3}) {
  const id = useId().replace(/:/g,"");
  return <div className={"ss-post ss-post-"+chapter} aria-hidden="true">
    <svg viewBox="0 0 560 330" preserveAspectRatio="xMidYMax slice" className="ss-town">
      <defs>
        <g id={id+"house"}>
          <path fill="#be4a43" d="M0 0V-51L41-94 83-51V0Z"/>
          <path fill="#682e43" d="M83 0V-51H123V0Z"/>
          <path fill="#20304e" d="M41-94H84L129-51H83Z"/>
          <path fill="none" stroke="white" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" d="M-6-49L41-94H85L129-51H85L41-94"/>
          <path fill="#ffdb87" d="M10-42h15v20H10ZM58-42h15v20H58ZM95-42h15v20H95ZM34-62h15v14H34Z"/>
          <path fill="#193554" d="M31 0V-26Q41-43 52-26V0Z"/>
        </g>
        <g id={id+"tree"}>
          <path fill="#064850" d="M0-134L-30-70H-20L-44-32H-31L-54 0H54L31-32H44L20-70H30Z"/>
          <path fill="#dbfaff" d="M0-134L-26-81L-5-92 7-83 24-84ZM-23-63L-39-38L-13-48 8-42 37-42 23-63 5-56Z"/>
          <path fill="#ffdc86" d="M0-149L5-139 17-137 8-129 10-117 0-123 -10-117 -8-129 -17-137 -5-139Z"/>
          {[-20,10,28,-6,-26,14].map((x,i)=><circle key={i} cx={x} cy={-73+i*12} r="4" fill={i%2?"#ff5363":"#ffe07d"}/>)}
        </g>
      </defs>
      <circle cx="423" cy="85" r="57" fill="#ffdd8e" opacity=".15"/>
      <circle cx="423" cy="85" r="41" fill="#ffedbf"/>
      <path fill="#698ab5" d="M0 193L92 94 186 203 306 113 420 185 528 101 560 152V330H0Z"/>
      <path fill="#d4ebff" d="M50 140L92 94 140 151 95 127 81 139 77 129ZM262 146L306 113 358 146 310 134 290 145Z"/>
      <path fill="#b9d9f3" d="M0 230Q124 174 268 229T560 202V330H0Z"/>
      <use href={"#"+id+"tree"} transform="translate(37 255) scale(.8)"/>
      <use href={"#"+id+"house"} transform="translate(92 252) scale(.87)"/>
      <use href={"#"+id+"tree"} transform="translate(220 277) scale(.72)"/>
      <use href={"#"+id+"house"} transform="translate(308 268) scale(1.14)"/>
      <use href={"#"+id+"tree"} transform="translate(498 279)"/>
      <path fill="#f3fbff" d="M0 248Q186 236 298 269T560 259V330H0Z"/>
      <path fill="#d8ecff" d="M0 308Q231 251 560 307V330H0Z"/>
      <g className="ss-post-snow">
        {Array.from({length:85},(_,i)=><circle key={i} cx={i*173%560} cy={i*i*13%420-70} r={1+i%3*.6} fill="#fff" opacity=".78"/>)}
      </g>
    </svg>
    <div className="ss-flight"><Sleigh/></div>
    <span className="ss-drop">{chapter===1?<Mail/>:chapter===2?<Heart/>:<Gift/>}</span>
    <span className="ss-stamp">{["","Letters sent","Draw sealed","Christmas Eve"][chapter]}</span>
  </div>;
}

function StoryBeat({ chapter, title, children }: {chapter:1|2|3; title:string; children:React.ReactNode}) {
  return <div className="ss-beat">
    <div className="ss-narration">
      <div className="ss-label"><Snowflake/> 0{chapter+1} / 04 · {chapters[chapter]==="how"?"How it works":chapter===1?"Features":"About"}</div>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
    <Postcard chapter={chapter}/>
  </div>;
}

const stops = [
  ["Chennai", "Maya starts the exchange", "She sets a ₹1,000 limit, picks Christmas Eve and invites five friends."],
  ["Bengaluru", "Asha makes a wish", "A pocket sketchbook, soft pencils and one request — no glitter."],
  ["Kochi", "The last invitation lands", "Dev joins with his private code. All six friends are ready for the draw."],
] as const;

function Garland() {
  return <svg aria-hidden="true" className="ss-garland" viewBox="0 0 1200 72" preserveAspectRatio="none">
    {Array.from({length:5},(_,i)=><g key={i} transform={`translate(${i*240} 0)`}>
      <path d="M0 0Q120 82 240 0" stroke="#10293e" strokeWidth="3" fill="none"/>
      {Array.from({length:9},(_,j)=>{
        const t=(j+.5)/9;
        return <g key={j} transform={`translate(${240*t} ${164*t*(1-t)}) rotate(${(j%3-1)*12})`}>
          <path d="M0 0v8" stroke="#10293e" strokeWidth="5"/>
          <ellipse className="ss-bulb" rx="5" ry="8" cy="13" fill={["#ffbf61","#ff5472","#73ffdf","#fff8ba"][(i+j)%4]} style={{animationDelay:-(j+i)*.32+"s"}}/>
        </g>;
      })}
    </g>)}
  </svg>;
}

function Ride({running}:{running:boolean}) {
  const track = useRef<HTMLDivElement>(null);
  const [stop,setStop] = useState(0);
  const id = useId().replace(/:/g,"")+"ride";
  useEffect(()=>{
    const host = track.current;
    if (!host || !running) return;
    let frame = 0;
    function paint(){
      frame=0;
      if(!host) return;
      if (matchMedia("(max-height:590px), (prefers-reduced-motion: reduce)").matches) return;
      const rect=host.getBoundingClientRect();
      const panel=host.firstElementChild as HTMLElement;
      const header=parseFloat(getComputedStyle(panel).top)||0;
      const p=Math.min(1,Math.max(0,(header-rect.top)/Math.max(1,rect.height-panel.offsetHeight)));
      const set=(name:string,value:string)=>host.style.setProperty("--"+name,value);
      set("far", -12*p+"%");
      set("near", -45*p+"%");
      set("fly", (16+66*p)+"%");
      set("altitude", (54-7*Math.sin(p*Math.PI)+3*Math.sin(p*Math.PI*4))+"%");
      set("pitch", (-7*Math.cos(p*Math.PI))+"deg");
      set("dusk",String(p));
      set("distance",p*100+"%");
      setStop(p<.32?0:p<.68?1:2);
    }
    function request(){if(!frame) frame=requestAnimationFrame(paint)}
    const size=new ResizeObserver(request);
    size.observe(host);
    window.addEventListener("scroll",request,{passive:true});
    window.addEventListener("resize",request);
    paint();
    return ()=>{
      size.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",request);
      window.removeEventListener("resize",request);
    };
  },[running]);
  function go(i:number){
    const host=track.current;
    if(!host) return;
    const panel=host.firstElementChild as HTMLElement;
    if (!running || matchMedia("(max-height:590px), (prefers-reduced-motion: reduce)").matches) {
      setStop(i);
      host.style.setProperty("--fly",(16+i*33)+"%");
      return;
    }
    const y=window.scrollY+host.getBoundingClientRect().top-parseFloat(getComputedStyle(panel).top);
    window.scrollTo({top:y+(host.offsetHeight-panel.offsetHeight)*i/2,behavior:"smooth"});
  }
  return <div className="ss-route" ref={track}>
    <section className="ss-pin" aria-label="Santa’s invitation route">
      <div className="ss-sunset" aria-hidden="true"/>
      <div className="ss-stars" aria-hidden="true"/>
      <div className="ss-moon" aria-hidden="true"/>
      <div className="ss-stop">
        <div className="ss-label"><Mail/> Santa’s mail run · 0{stop+1} / 03</div>
        <div key={stop} className="ss-reveal">
          <h2>{stops[stop]?.[1]}</h2><p>{stops[stop]?.[2]}</p>
        </div>
      </div>
      <svg className="ss-ridge" viewBox="0 0 1500 320" aria-hidden="true" preserveAspectRatio="none">
        <path d="M0 200L130 66 221 143 330 39 499 208 650 86 718 142 841 42 1010 200 1188 70 1292 163 1420 40 1500 163V320H0Z" fill="#688bad"/>
        <path fill="#dceeff" d="M74 123L130 66 188 115 140 98 117 116 116 100ZM260 106L330 39 407 116 353 88 324 109 317 83ZM772 98L841 42 917 113 842 76 820 98 811 82ZM1121 119L1188 70 1240 117 1192 95 1179 114 1165 100ZM1351 109L1420 40 1461 103 1418 79 1399 103 1395 88Z"/>
        <path d="M0 155Q300 280 528 170T952 190T1500 150V330H0Z" fill="#385882"/>
      </svg>
      <svg className="ss-village" viewBox="0 0 2400 300" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <g id={id+"pine"}>
            <path fill="#082e44" d="M0-165L-32-90H-20L-47-50H-29L-60 0H60L29-50H47L20-90H32Z"/>
            <path fill="#d4efff" d="M0-165L-27-103 -6-116 7-106 22-116ZM-16-83L-38-58 -14-66 5-60 35-63 18-84 0-73Z"/>
          </g>
          <g id={id+"home"}>
            <path fill="#58283e" d="M75-88V-145H94V-88Z"/>
            <path fill="currentColor" d="M0 0V-70L49-118 96-70V0Z"/>
            <path fill="#263652" d="M96 0V-70H152V0Z"/>
            <path fill="#172943" d="M49-118H109L158-70H96Z"/>
            <path stroke="white" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" fill="none" d="M-6-66L49-118H109L158-70H96L49-118M72-145H96"/>
            <path className="ss-lit" fill="#ffd080" d="M10-55h18v25H10ZM68-55h18v25H68ZM110-54h28v23H110ZM40-83h17v18H40Z"/>
            <path fill="#19253b" d="M36 0V-35Q49-53 62-35V0Z"/>
            <circle cx="50" cy="-26" r="7" fill="none" stroke="#49aa89" strokeWidth="4"/>
            <circle cx="50" cy="-20" r="3" fill="#ee304c"/>
          </g>
        </defs>
        <path d="M0 190Q300 109 601 190T1202 190T1803 190T2400 190V300H0Z" fill="#bad9f0"/>
        {Array.from({length:12},(_,i)=><g key={i} transform={`translate(${i*200} ${204+16*Math.sin(i)})`}>
          <use href={"#"+id+"pine"} transform="translate(9 -10) scale(.95)"/>
          <use href={"#"+id+"home"} color={["#b72d49","#15747a","#bc583d"][i%3]} transform={`translate(40 0) scale(${.82+(i%3)*.1})`}/>
          <use href={"#"+id+"pine"} transform="translate(184 4) scale(.54)"/>
        </g>)}
        <path fill="#f0f8ff" d="M0 190Q230 228 480 198T960 199T1440 196T1920 198T2400 202V300H0Z"/>
        <path fill="#c7e1f7" d="M0 245Q600 164 1200 254T2400 240V300H0Z"/>
      </svg>
      <div className="ss-flying" aria-hidden="true"><Sleigh/></div>
      <div className="ss-flakes" aria-hidden="true"/>
      <div className="ss-cities" role="group" aria-label="Choose a city">
        {stops.map(([city],i)=><button type="button" key={city} aria-pressed={stop===i} onClick={()=>go(i)}>{city}</button>)}
      </div>
    </section>
  </div>;
}

// Fictional demo only. The real draw and participant data stay on the server.
const people = ["Maya","Asha","Ravi","Dev","Nila","Arun"] as const;
const original = [1,2,3,4,5,0] as const;
function simulateRecovery(mode:number){
  const remaining=[0,1,2,4,5];
  const taken=new Set<number>();
  let kept=-1;
  function visit(index:number,count:number) {
    const giver=remaining[index];
    if(giver===undefined){kept=Math.max(kept,count);return;}
    for(const receiver of remaining){
      if(taken.has(receiver)||giver===receiver) continue;
      if((giver===0&&receiver===2)||(giver===2&&receiver===0)) continue;
      if(giver===0&&receiver!==1) continue; // Maya's purchased gift
      if(mode===1&&giver===2&&receiver===4) continue;
      if(mode===2&&receiver===4) continue;
      taken.add(receiver);
      visit(index+1,count+Number(original[giver]===receiver));
      taken.delete(receiver);
    }
  }
  visit(0,0);
  return kept;
}

function PreviewDraw(){
  const [open,setOpen]=useState(false);
  return <div className="ss-letter ss-demo" data-open={open}>
    <div className="ss-envelope" aria-hidden="true">
      <div className="ss-paper"><Heart fill="#db3450" color="#db3450"/><b>{open?"Asha":""}</b></div>
      <span/><i/><strong><Snowflake/></strong>
    </div>
    <div className="ss-lettertext">
      <div className="ss-label"><Mail/> Maya’s sample inbox</div>
      <div aria-live="polite" key={String(open)} className="ss-reveal">
        <h3>{open?"You drew Asha":"One sealed assignment"}</h3>
        <p>{open?"Asha would love a pocket sketchbook and soft pencils. Maya can see her own recipient, even as the organizer.":"Six unique recipients. No self-matches. The sibling restriction works both ways. Open Maya’s note to see her part of the draw."}</p>
      </div>
      <button type="button" className="ss-btn" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <Mail/>{open?"Seal the note":"Open the note"}
      </button>
    </div>
  </div>;
}

function Recovery(){
  const [mode,setMode]=useState(0);
  const [result,setResult]=useState<number|null>(null);
  const ready=result!==null && result>=0;
  return <div className="ss-demo ss-rescue">
    <div className="ss-label"><RefreshCw/> Sample recovery · Organizer view</div>
    <div className="ss-people">
      {people.map((name,i)=><div key={name} className={i===3?"ss-away":""}>
        <span>{name[0]}{i===3&&<X size={14}/>}</span>{name}
      </div>)}
    </div>
    <label>Try a different restriction
      <select value={mode} onChange={event=>{setMode(Number(event.target.value));setResult(null)}}>
        <option value="0">Keep the sibling rule</option>
        <option value="1">Also block Ravi from giving to Nila</option>
        <option value="2">Block everyone from giving to Nila</option>
      </select>
    </label>
    <div className="ss-result" role="status">
      <div className="ss-reveal" key={String(result)}>
        <h3>{result===null?"Dev has left the exchange":ready?result+" of 5 matches kept":"No valid draw"}</h3>
        <p>{result===null?"Maya’s gift is already wrapped. Can everyone else still give and receive exactly once?":ready?(5-result)+" private "+(result===4?"update":"updates")+" needed. Maya’s purchased gift stays with Asha.":"Nila has no eligible giver. Review the restriction before sending any new notes."}</p>
      </div>
      <div className="ss-meter" aria-hidden="true">
        {[0,1,2,3,4].map(i=><span key={i} data-state={!ready?"idle":i<result?"kept":"changed"} style={{transitionDelay:i*.09+"s"}}/>)}
      </div>
    </div>
    <button type="button" className="ss-btn" onClick={()=>setResult(result===null?simulateRecovery(mode):null)}>
      {result===null?<ShieldCheck/>:<RefreshCw/>}{result===null?"Try recovery":"Reset example"}
    </button>
  </div>;
}

export default function Landing() {
  const [running, setRunning] = useState(() =>
    typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setRunning(!media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  const root = useJourney(running);
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const target = document.getElementById(id);
    if (target && chapters.some(chapter => chapter===id)) scrollToChapter(target,false);
  },[]);
  return (
    <div ref={root} tabIndex={-1} className="ss-page" id="home" data-playing={running}>
      <style>{styles}</style>
      <Navbar />
      <main className="ss-main">
        <section className="ss-hero" data-scene="" aria-labelledby="ss-title">
          <Landscape />
          <Garland />
          <div className="ss-crossing" aria-hidden="true"><Sleigh/></div>
          <div className="ss-wrap ss-stage">
            <div className="ss-copy">
              <div className="ss-label"><Snowflake /> 01 / 04 · The invitation</div>
              <h1 id="ss-title">Secret Santa,<br/><em>Sorted</em><span>.</span></h1>
              <p>Six friends. Three cities. One Christmas tradition. Maya wants to organize Secret Santa without knowing who drew whom.</p>
              <div className="ss-actions">
                <Link className="ss-btn" to="/create">Create an Exchange <ArrowRight /></Link>
                <Link className="ss-btn ss-outline" to="/join"><Ticket /> Join an Exchange</Link>
              </div>
              <div className="ss-trust"><ShieldCheck /> Even the organizer can’t see your match.</div>
            </div>
            <SnowGlobe running={running} />
          </div>
          <div className="ss-hint"><Hand /> Brush the snow away</div>
          <Snow running={running} toggle={() => setRunning(v => !v)} />
        </section>
        <Ride running={running}/>
        <section tabIndex={-1} data-scene="" id="features" className="ss-wrap ss-section">
          <StoryBeat chapter={1} title="A plan for three cities.">
            The guest list is complete. Maya can check who has joined, but Asha’s wishlist stays private. After the draw, only Asha and her assigned giver can read it.
          </StoryBeat>
          <div className="ss-grid">
            {features.map(([Icon,title,text]) =>
              <article className="ss-card" key={title} onPointerMove={event => {
                const card = event.currentTarget;
                const box = card.getBoundingClientRect();
                card.style.setProperty("--x", event.clientX-box.left+"px");
                card.style.setProperty("--y", event.clientY-box.top+"px");
              }}>
                <span className="ss-icon"><Icon /></span>
                <h3>{title}</h3><p>{text}</p>
              </article>
            )}
          </div>
        </section>
        <section tabIndex={-1} data-scene="" id="how" className="ss-wrap ss-section">
          <StoryBeat chapter={2} title="Two names can’t be paired.">
            Maya and her brother Ravi always exchange gifts at home. This year, they want to surprise someone else.
            Maya blocks the pair both ways. SantaSync checks every restriction and rules out self-matches before anyone opens a note.
          </StoryBeat>
          <ol className="ss-steps">
            {steps.map(([Icon,title,text],i) =>
              <li key={title}>
                <div className="ss-number"><Icon /> 0{i+1}</div>
                <h3>{title}</h3><p>{text}</p>
              </li>
            )}
          </ol>
          <PreviewDraw />
        </section>
        <section tabIndex={-1} data-scene="" id="about" className="ss-wrap ss-about">
          <StoryBeat chapter={3} title="One last change before Christmas.">
            Dev has to drop out. Maya has already wrapped Asha’s sketchbook.
            SantaSync checks the remaining pair restrictions and purchased gifts, then tries to keep as many matches as possible.
            Maya can track the result without seeing the assignments.
          </StoryBeat>
          <Recovery />
          <div className="ss-end">
            <h2>Five friends. Five surprises.</h2>
            <p>With the original sibling rule, just one friend needs a new note. On Christmas Eve, Asha opens her sketchbook and draws the six friends together.</p>
            <Link className="ss-btn" to="/create">Create an Exchange <ArrowRight /></Link>
          </div>
        </section>
        <section className="ss-wrap ss-section ss-faq">
          <h2>Frequently asked questions</h2>
          <div>{questions.map(([q,a]) =>
            <details key={q}>
              <summary>{q}<Plus aria-hidden="true" /></summary><p>{a}</p>
            </details>
          )}</div>
        </section>
      </main>
      <footer className="ss-wrap ss-footer"><Logo /><a href="#home">Back to top ↑</a></footer>
    </div>
  );
}

const styles = `
.ss-page{
  --ss-bg:#f2f8fc;--ss-ink:#102744;--ss-muted:#47617a;--ss-card:#fff;
  --ss-line:#d7e5ee;--ss-accent:#086670;--ss-snow:#f2f8fc;
  background:var(--ss-bg);color:var(--ss-ink);font:16px/1.6 Inter,system-ui,sans-serif;
  isolation:isolate;overflow:clip;text-align:left;
}
:is(.dark,[data-theme="dark"],[data-mode="dark"]) .ss-page{
  --ss-bg:#08182b;--ss-ink:#f0f8ff;--ss-muted:#b4c8dc;--ss-card:#102741;
  --ss-line:#25425b;--ss-accent:#86e4de;--ss-snow:#bde3fc;
}
.ss-page *{box-sizing:border-box}
.ss-page .ss-wrap{width:min(1180px,90%);margin-inline:auto}
.ss-page .ss-main{margin:0;padding:0;max-width:none;width:100%;display:block}
.ss-page .ss-head{position:relative;z-index:5;background:var(--ss-card);padding:0;margin:0;max-width:none;width:100%;border:0}
.ss-bar,.ss-controls,.ss-bar nav,.ss-actions,.ss-trust,.ss-label,.ss-footer,.ss-number,.ss-hint{display:flex;align-items:center}
.ss-bar,.ss-footer{justify-content:space-between;gap:16px;min-height:80px}
.ss-bar nav{gap:clamp(18px,3vw,44px)}
.ss-controls{gap:14px}
.ss-bar nav a,.ss-footer>a:last-child{color:var(--ss-ink);font-size:15px;font-weight:600;text-decoration:none}
.ss-bar nav a:hover,.ss-footer>a:last-child:hover{color:var(--ss-accent);text-decoration:underline;text-underline-offset:6px}
.ss-page .ss-btn,.ss-page .ss-menu,.ss-page .ss-pause{
  display:inline-flex;align-items:center;justify-content:center;gap:10px;
  border:1px solid transparent;border-radius:14px;background:#ffcf80;color:#19273c;
  padding:15px 21px;text-decoration:none;font:700 15px/1.4 system-ui,sans-serif;
  cursor:pointer;transition:transform .22s,background .22s;white-space:nowrap;
}
.ss-page .ss-btn:hover{transform:translateY(-3px);background:#ffe0a7}
.ss-page .ss-login{background:var(--ss-ink);color:var(--ss-bg);padding:10px 18px}
.ss-page .ss-login:hover{background:var(--ss-accent)}
.ss-page .ss-menu{display:none;background:none;color:var(--ss-ink);padding:7px}
.ss-page :focus-visible{outline:3px solid #3db7e8;outline-offset:4px}
.ss-page .ss-hero,.ss-page .ss-about{
  position:relative;isolation:isolate;color:white;overflow:hidden;
  background:radial-gradient(ellipse at 76% 52%,#215887 0%,transparent 49%),
    radial-gradient(ellipse at 80% 110%,#196474,transparent 50%),linear-gradient(118deg,#081932,#102f59);
}
.ss-page .ss-hero{width:100%;max-width:none;margin:0;padding:0}
.ss-stage{display:grid;grid-template-columns:1.03fr 1fr;align-items:center;padding:clamp(54px,6vw,92px) 0 112px}
.ss-copy{position:relative;z-index:2}
.ss-label,.ss-number{gap:10px;font-size:12px;line-height:1.5;letter-spacing:.16em;font-weight:800;text-transform:uppercase;color:var(--ss-accent)}
.ss-hero .ss-label,.ss-about .ss-label{color:#99e8ec}
.ss-page .ss-main :is(h1,h2,h3,p){margin:0;color:inherit;max-width:none;text-align:left}
.ss-page .ss-main h1{font:800 clamp(58px,6.55vw,94px)/1.01 system-ui,sans-serif;letter-spacing:-.065em;margin:24px 0}
.ss-page .ss-main h1 em{font:italic 1.1em/.9 Georgia,serif;letter-spacing:-.055em;color:#a1e9f6}
.ss-page .ss-main h1 span{color:#ffcb77}
.ss-page .ss-main p{font:400 16px/1.7 system-ui,sans-serif;color:var(--ss-muted)}
.ss-page .ss-hero p,.ss-page .ss-about p{color:#d0e1ef;max-width:480px;font-size:clamp(16px,1.35vw,19px)}
.ss-actions{gap:13px;flex-wrap:wrap;margin:30px 0 20px}
.ss-page .ss-outline,.ss-page .ss-pause{color:#fff;background:#ffffff0c;border-color:#bdeaff63}
.ss-page .ss-outline:hover,.ss-page .ss-pause:hover{background:#ffffff24}
.ss-trust,.ss-hint{font-size:14px;gap:8px;color:#c0d9ea}
.ss-trust svg{color:#88e2da}
.ss-btn svg,.ss-label svg,.ss-trust svg,.ss-hint svg{width:19px;height:19px;flex-shrink:0}
.ss-page .ss-globe{width:100%;height:auto;display:block;filter:drop-shadow(0 16px 30px #031d3f50)}
.ss-page .ss-snow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
.ss-page .ss-pause,.ss-hint{position:absolute;bottom:56px;z-index:3}
.ss-page .ss-pause{right:max(5%,(100% - 1180px)/2);padding:7px 13px;font-size:12px;border-radius:30px}
.ss-pause svg{width:14px;height:14px}
.ss-hint{left:max(5%,(100% - 1180px)/2);font-size:13px;bottom:62px;pointer-events:none}
.ss-page .ss-section{padding:clamp(56px,7vw,105px) 0}
.ss-page .ss-main h2{font:750 clamp(34px,4vw,60px)/1.1 system-ui,sans-serif;letter-spacing:-.05em;margin:14px 0 38px}
.ss-grid,.ss-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.ss-page .ss-card{padding:clamp(20px,2vw,32px);background:var(--ss-card);border:1px solid var(--ss-line);border-radius:24px;transition:transform .25s,box-shadow .25s}
.ss-card:hover{transform:translateY(-5px);box-shadow:0 18px 35px #0d355311}
.ss-icon{display:grid;place-items:center;width:52px;height:52px;border-radius:17px;background:#d9f1ff;color:#175783}
.ss-card:nth-child(2) .ss-icon{background:#d3f5ee;color:#076252}
.ss-card:nth-child(3) .ss-icon{background:#ffe3e9;color:#ae274e}
.ss-card:nth-child(4) .ss-icon{background:#ffefcf;color:#91510e}
.ss-page .ss-main h3{font:700 21px/1.3 system-ui,sans-serif;letter-spacing:-.035em;margin:23px 0 9px}
.ss-page #how,.ss-page .ss-footer{border-top:1px solid var(--ss-line)}
.ss-steps{grid-template-columns:repeat(3,1fr);padding:0;list-style:none;gap:40px;margin:0}
.ss-number:after{content:"";flex:1;border-top:2px dashed var(--ss-line)}
.ss-page .ss-about{padding:clamp(32px,6vw,84px);border-radius:32px}
.ss-page .ss-about h2{margin-bottom:20px}
.ss-about .ss-btn{margin-top:28px}
.ss-page .ss-crystal{position:absolute;right:-7%;top:-14%;width:56%;height:130%;transform:rotate(14deg);color:#b4f4ff40;stroke-width:.65;z-index:-1}
.ss-faq{display:grid;grid-template-columns:2fr 3fr;gap:8%}
.ss-page .ss-faq details{border:0;border-bottom:1px solid var(--ss-line);background:none;margin:0;padding:0}
.ss-faq summary{display:flex;align-items:center;justify-content:space-between;gap:15px;cursor:pointer;padding:21px 0;font-weight:650;font-size:18px;list-style:none}
.ss-faq summary::-webkit-details-marker{display:none}
.ss-faq summary svg{flex-shrink:0;transition:transform .2s}
.ss-faq [open] summary svg{transform:rotate(45deg)}
.ss-page .ss-faq p{padding:0 25px 22px 0}
.ss-page .ss-footer{padding:24px 0}
@media(max-width:1040px){
  .ss-grid{grid-template-columns:repeat(2,1fr)}
  .ss-actions .ss-btn{font-size:14px;padding:13px}
}
@media(max-width:900px){
  .ss-page .ss-menu{display:inline-flex}
  .ss-bar nav{display:none;position:absolute;top:100%;left:0;width:100%;background:var(--ss-card);padding:12px 5% 24px;box-shadow:0 20px 24px #08192a22}
  .ss-bar nav[data-open="true"]{display:grid;gap:0}
  .ss-bar nav a{padding:12px}
  .ss-stage{grid-template-columns:1fr;padding-top:56px}
  .ss-page .ss-main .ss-copy,.ss-page .ss-copy :is(h1,p){text-align:center}
  .ss-page .ss-copy p{margin-inline:auto}
  .ss-copy :is(.ss-label,.ss-trust,.ss-actions){justify-content:center}
  .ss-page .ss-main h1{font-size:clamp(46px,11.8vw,82px)}
  .ss-page .ss-globe{max-width:450px;margin:18px auto 0}
  .ss-faq{display:block}
  .ss-page .ss-faq h2{margin-bottom:20px}
}
@media(max-width:680px){
  .ss-grid,.ss-steps{grid-template-columns:1fr}
  .ss-bar{gap:4px;min-height:68px}
  .ss-controls{gap:4px}
  .ss-page .ss-login{padding:9px 11px;font-size:13px}
  .ss-login svg{display:none}
  .ss-page .ss-menu{padding:5px}
  .ss-label{font-size:10px}
  .ss-trust{font-size:12px}
  .ss-page .ss-crystal{opacity:.45;width:90%}
  .ss-hint{font-size:11px}
  .ss-page .ss-pause{font-size:11px;padding:7px 10px}
  .ss-page .ss-footer{flex-wrap:wrap}
}
@media(max-width:460px){
  .ss-actions{display:grid;max-width:340px;margin-inline:auto}
  .ss-bar{flex-wrap:wrap;padding-block:10px}
  .ss-controls{margin-left:auto}
  .ss-page .ss-main h1{font-size:11.9vw}
}
@media(prefers-reduced-motion:reduce){
  .ss-page *{transition:none!important;animation:none!important}
  .ss-page .ss-btn:hover,.ss-page .ss-card:hover{transform:none}
}
.ss-page .ss-hero{
  background:radial-gradient(260px at var(--glow-x,76%) var(--glow-y,36%),#7eefff24,transparent),
    radial-gradient(ellipse at 78% 55%,#305795,transparent 52%),linear-gradient(140deg,#070f28,#112d51 76%,#328c9c)
}
.ss-land,.ss-lights{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.ss-land svg{position:absolute;bottom:0;width:100%;height:clamp(125px,15vw,220px);left:0}
.ss-lights{mask-image:linear-gradient(to right,transparent,#000 65%)}
.ss-lights i{position:absolute;left:12%;width:115%;height:54%;top:-31%;border-radius:50%;box-shadow:0 26px 65px 14px #4cf6be80,inset 0 -32px 75px #3ed6ed85;filter:blur(17px);animation:ssAurora 13s ease-in-out infinite alternate}
.ss-lights i:nth-child(2){top:-18%;left:0;box-shadow:0 24px 77px #8377ff99;animation-delay:-8s}
.ss-lights i:nth-child(3){left:45%;top:-35%;animation-delay:-4s}
@keyframes ssAurora{from{transform:rotate(-19deg) translateY(5%) scaleY(.84)}to{transform:rotate(8deg) translateY(21%) scaleY(1.25)}}
.ss-meteor{position:absolute;top:4%;right:10%;width:160px;height:2px;background:linear-gradient(90deg,#fff,transparent);animation:ssShoot 8s linear infinite;opacity:0}
@keyframes ssShoot{0%,76%{opacity:0;transform:rotate(-26deg)}79%{opacity:1}90%,100%{opacity:0;transform:translate(-48vw,23vw) rotate(-26deg)}}
.ss-page .ss-stage{position:relative;padding-block:clamp(44px,4vw,68px) 150px}
.ss-copy .ss-label,.ss-page .ss-shake-label,.ss-page .ss-hint{
  display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid #bff8ff40;
  background:#071e3a88;backdrop-filter:blur(12px);border-radius:99px;color:#d4f9ff
}
.ss-page .ss-hint,.ss-page .ss-pause{bottom:58px;background:#071e3acc}
.ss-page .ss-orb{border:0;padding:0;position:relative;display:block;width:100%;max-width:570px;margin:auto;
  background:none;cursor:pointer;color:white;perspective:1100px;touch-action:manipulation;z-index:2;box-shadow:none}
.ss-orb span{display:block}
.ss-tilt{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .35s ease-out}
.ss-float{animation:ssHover 5s ease-in-out infinite}
.ss-shake{transform-origin:50% 85%;animation:ssRock .76s ease-in-out}
.ss-orb[data-night=true] linearGradient:first-child stop:first-child{stop-color:#241342}
.ss-orb[data-night=true] linearGradient:first-child stop:nth-child(2){stop-color:#96578d}
.ss-orb[data-night=true] linearGradient:first-child stop:last-child{stop-color:#ffc795}
.ss-orb stop{transition:stop-color 1s}
.ss-page .ss-shake-label{font:600 13px/1.4 system-ui;position:absolute;bottom:-18px;left:50%;transform:translateX(-50%);white-space:nowrap}
.ss-orb:hover .ss-shake-label{border-color:#9aeaff}
.ss-flurry{transform-origin:270px 233px;animation:ssDrift 6s ease-in-out infinite alternate}
.ss-flurry:nth-of-type(even){animation-delay:-3s;animation-duration:9s}
.ss-shake .ss-flurry{animation:ssSwirl 2.4s cubic-bezier(.16,.7,.23,1),ssDrift 6s 2.4s ease-in-out infinite alternate}
.ss-shake .ss-flurry:nth-of-type(even){animation-direction:reverse,alternate}
@keyframes ssHover{50%{transform:translateY(-11px)}}
@keyframes ssRock{20%,60%{transform:rotate(-7deg)}40%,80%{transform:rotate(6deg)}}
@keyframes ssSwirl{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes ssDrift{from{transform:translate(-5px,-16px)}to{transform:translate(10px,21px)}}
.ss-page .ss-card{position:relative;overflow:hidden}
.ss-card:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(180px at var(--x) var(--y),#49cde731,transparent);opacity:0;transition:opacity .3s}
.ss-card:hover:before{opacity:1}
.ss-demo{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-top:40px;padding:30px 4%;background:var(--ss-card);border:1px solid var(--ss-line);border-radius:24px}
.ss-page .ss-demo h3{margin:0 0 4px}
.ss-reveal{animation:ssReveal .4s ease-out}
@keyframes ssReveal{from{opacity:0;transform:translateY(10px)}}
.ss-page[data-playing=false] *{animation-play-state:paused!important}
.ss-page[data-playing=false] .ss-reveal{animation:none}
@media(max-width:1100px){
  .ss-stage .ss-actions .ss-btn{padding:12px;font-size:14px}
}
@media(max-width:900px){
  .ss-demo{flex-direction:column;align-items:start;padding:26px}
  .ss-page .ss-orb{max-width:440px}
  .ss-page .ss-stage{padding-bottom:145px}
  .ss-lights{mask-image:linear-gradient(#000,transparent 40%);opacity:.65}
}
@media(max-width:460px){
  .ss-page .ss-hint,.ss-page .ss-pause{padding:7px 9px;font-size:10px;gap:5px}
  .ss-page .ss-copy .ss-label{letter-spacing:.11em}
  .ss-page .ss-actions{grid-template-columns:1fr}
  .ss-page .ss-trust{font-size:11px}
}
@media(prefers-reduced-motion:reduce){.ss-tilt{transform:none}}
/* Scroll-linked Christmas chapters */
.ss-page .ss-head{position:sticky;top:0;box-shadow:0 2px 18px #091e360d}
.ss-page .ss-head:after{content:"";position:absolute;bottom:0;left:0;width:100%;height:3px;transform-origin:left;transform:scaleX(var(--read,0));background:linear-gradient(90deg,#16a79c,#ffbb54,#e74657)}
.ss-bar nav a[aria-current]{color:var(--ss-accent);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:8px}
.ss-page [data-scene]{scroll-margin-top:var(--head,80px)}
.ss-page:focus,.ss-page [data-scene]:focus{outline:none}
.ss-hero .ss-orb{transform:scale(var(--zoom,1))}
.ss-hero .ss-land svg{transform:translateY(var(--drift,0))}
.ss-crossing{position:absolute;z-index:2;bottom:38px;left:var(--flight,40%);width:clamp(138px,15vw,224px);transform:translate(-50%,0) rotate(-6deg);pointer-events:none}
.ss-sleigh{display:block;width:100%;height:auto;filter:drop-shadow(0 5px 6px #13163033);animation:ssCruise 3s ease-in-out infinite}
.ss-deer{animation:ssPrance 1.25s ease-in-out infinite;transform-origin:225px 72px}
@keyframes ssCruise{50%{transform:translateY(-6px) rotate(3deg)}}
@keyframes ssPrance{50%{transform:translateY(-3px) rotate(-5deg)}}
.ss-page .ss-beat{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:6%;margin-bottom:52px}
.ss-narration,.ss-page .ss-grid,.ss-page .ss-steps{opacity:var(--appear,1);transform:translateY(var(--lift,0))}
.ss-page .ss-beat h2{margin:18px 0;font:750 clamp(32px,3.55vw,53px)/1.09 system-ui,sans-serif;letter-spacing:-.05em}
.ss-page .ss-beat p{font-size:clamp(16px,1.23vw,18px)}
.ss-post{position:relative;aspect-ratio:560/330;border-radius:26px;isolation:isolate;overflow:hidden;background:linear-gradient(150deg,#102650,#307cac 65%,#80dacd);box-shadow:0 18px 38px #142c4b20;transform:translateY(calc(-.5 * var(--lift,0px)))}
.ss-post-2{background:linear-gradient(150deg,#2c194d,#a05c92 62%,#ffac88)}
.ss-post-3{background:linear-gradient(150deg,#071637,#065870 65%,#8ce8cd)}
.ss-town{position:absolute;width:100%;height:100%;inset:0;transform-origin:bottom;transform:scale(var(--zoom,1))}
.ss-post-snow{transform:translateY(var(--fall,0px))}
.ss-flight{position:absolute;top:11%;width:38%;left:var(--flight,48%);transform:translate(-50%,var(--drift,0px)) rotate(-7deg)}
.ss-drop{position:absolute;top:52%;left:43%;display:grid;place-items:center;color:white;background:#c92a44;width:10%;aspect-ratio:1;box-shadow:0 8px 16px #55082430;border-radius:24%;transform:translate(-50%,var(--fall,0px)) rotate(-12deg)}
.ss-drop svg{width:60%;height:60%}
.ss-stamp{position:absolute;bottom:5%;right:4%;font-size:clamp(10px,1vw,13px);font-weight:750;color:#1d3860;letter-spacing:.05em}
.ss-page #how .ss-post{grid-row:1;grid-column:1}
.ss-page .ss-about{padding:clamp(26px,4vw,62px);overflow:clip}
.ss-page .ss-about .ss-demo{color:var(--ss-ink);margin-top:0}
.ss-page .ss-about .ss-demo .ss-label{color:var(--ss-accent)}
.ss-page .ss-about .ss-demo p{color:var(--ss-muted);font-size:16px}
.ss-page .ss-about .ss-demo .ss-btn{margin-top:0}
.ss-page .ss-end{padding-top:36px}
.ss-page .ss-end,.ss-page .ss-end h2,.ss-page .ss-end p{text-align:center}
.ss-page .ss-end p{margin-inline:auto;max-width:640px}
@media(max-width:900px){
  .ss-page .ss-beat{display:flex;flex-direction:column;gap:28px;margin-bottom:34px;align-items:stretch}
  .ss-post{width:100%;max-width:560px;margin:auto}
  .ss-crossing{bottom:80px;max-width:31vw}
  .ss-page .ss-stage{padding-bottom:190px}
  .ss-page .ss-bar nav{z-index:2}
  .ss-page .ss-demo{align-items:stretch;gap:18px}
  .ss-page .ss-demo .ss-btn{align-self:start}
}
@media(max-width:460px){
  .ss-page .ss-about{width:96%;padding:28px 18px}
  .ss-page .ss-demo{padding:20px}
  .ss-page .ss-hint,.ss-page .ss-pause{padding:7px}
  .ss-page .ss-bar{gap:3px}
}
@media(prefers-reduced-motion:reduce){
  .ss-page *{animation:none!important;transition:none!important}
}
.ss-garland{position:absolute;top:0;left:0;width:100%;height:clamp(32px,4vw,61px);pointer-events:none;z-index:2}
.ss-bulb{animation:ssTwinkle 2.3s ease-in-out infinite;filter:drop-shadow(0 0 5px #ffcc7e)}
@keyframes ssTwinkle{50%{opacity:.55;filter:drop-shadow(0 0 1px #ffc586)}}
.ss-page .ss-stage{padding-top:clamp(75px,6vw,95px)}
.ss-page .ss-offscreen *{animation-play-state:paused!important}
.ss-page .ss-route{height:225svh;position:relative;margin:0}
.ss-page .ss-pin{position:sticky;top:var(--head,80px);height:calc(100svh - var(--head,80px));width:100%;max-width:none;padding:0;margin:0;overflow:hidden;isolation:isolate;background:linear-gradient(#071637,#184d77 60%,#57b8ba);color:white}
.ss-sunset,.ss-stars,.ss-flakes{position:absolute;inset:0;pointer-events:none}
.ss-sunset{opacity:var(--dusk,0);background:linear-gradient(#170f35,#663e7f 49%,#f59a83 82%)}
.ss-stars,.ss-flakes{background-image:radial-gradient(circle,#fff 1px,transparent 1.6px),radial-gradient(circle,#fff 1px,transparent 1.8px);background-size:89px 131px,147px 93px;background-position:15px 15px,0 0;opacity:.45}
.ss-stars{mask-image:linear-gradient(#fff,transparent 75%)}
.ss-flakes{inset:-210px -50px 0;opacity:.6;animation:ssFalling 8s linear infinite;background-size:113px 196px,173px 98px}
@keyframes ssFalling{to{transform:translateY(196px)}}
.ss-moon{position:absolute;right:9%;top:30%;width:min(12vw,164px);aspect-ratio:1;border-radius:50%;background:#fff2c5;box-shadow:0 0 0 22px #ffdd8117,0 0 90px 25px #ffefaa50;transform:translateY(calc(-80% * var(--dusk,0)))}
.ss-stop{position:relative;text-align:center;padding:clamp(32px,8svh,100px) 16px 0;z-index:2}
.ss-stop .ss-label{justify-content:center;color:#ffe7a5}
.ss-page .ss-stop h2,.ss-page .ss-stop p{text-align:center;color:white;max-width:80%;margin:16px auto}
.ss-page .ss-stop h2{font-size:clamp(32px,4.4vw,68px);letter-spacing:-.055em}
.ss-page .ss-stop p{max-width:min(580px,78%);color:#e1f1ff;font-size:clamp(15px,1.4vw,20px)}
.ss-ridge,.ss-village{position:absolute;bottom:0;left:0;display:block;max-width:none}
.ss-ridge{width:118%;height:43%;transform:translateX(var(--far,0%))}
.ss-village{width:190%;height:min(32%,26vw);transform:translateX(var(--near,0%))}
.ss-lit{animation:ssWarm 3s infinite alternate}
@keyframes ssWarm{to{fill:#fff5c2}}
.ss-flying{position:absolute;left:var(--fly,16%);top:var(--altitude,53%);width:min(25vw,42svh);transform:translate(-50%,-50%) rotate(var(--pitch,-7deg))}
.ss-flying:before{content:"";position:absolute;right:94%;top:68%;background:linear-gradient(90deg,transparent,#ffdd8777);width:65%;height:9%;border-radius:100%;filter:blur(5px)}
.ss-cities{position:absolute;left:50%;transform:translateX(-50%);bottom:6%;display:flex;border-radius:50px;padding:6px;gap:5px;background:#071c39ed;box-shadow:0 10px 30px #071c3933;max-width:97%}
.ss-cities button{font:650 clamp(12px,1.2vw,16px) system-ui;cursor:pointer;color:white;padding:13px clamp(10px,2.4vw,38px);border:0;border-radius:30px;background:transparent;transition:background .32s,color .32s}
.ss-cities button[aria-pressed=true]{color:#10253b;background:#ffd48c}
.ss-pin:after{content:"";position:absolute;bottom:0;left:0;background:#f9b74d;height:4px;width:var(--distance,0%)}
.ss-page[data-playing=false] .ss-route{height:auto}
.ss-page[data-playing=false] .ss-pin{position:relative;top:0}
.ss-page .ss-letter{justify-content:space-evenly;align-items:center;gap:6%;padding:48px 5%;background:linear-gradient(120deg,#d6ac5420,transparent 65%),var(--ss-card)}
.ss-lettertext{max-width:540px}
.ss-page .ss-letter h3,.ss-page .ss-rescue h3{margin:18px 0 8px;font-size:clamp(22px,2vw,32px)}
.ss-page .ss-letter .ss-btn{margin-top:20px}
.ss-envelope{position:relative;width:230px;max-width:85%;flex:none;aspect-ratio:1.62;margin:58px 12px 14px;background:#9d203a;border-radius:9px;transform:rotate(-6deg);perspective:850px;box-shadow:0 16px 30px #8c173833}
.ss-envelope span,.ss-envelope i,.ss-paper{position:absolute;inset:0;border-radius:8px}
.ss-envelope span{z-index:2;background:linear-gradient(35deg,#b31a38,#f34d61);clip-path:polygon(0 0,50% 53%,100% 0,100% 100%,0 100%)}
.ss-envelope i{background:#ff6371;clip-path:polygon(0 0,100% 0,50% 62%);transform-origin:top;transition:transform .55s;z-index:2}
.ss-envelope strong{position:absolute;top:43%;left:40%;width:20%;aspect-ratio:1;display:grid;place-items:center;background:#ffcd77;color:#88302f;border-radius:50%;border:3px solid #ffe8b1;z-index:3;transition:opacity .2s}
.ss-paper{z-index:1;inset:6%;background:#fff7dc;display:flex;align-items:center;flex-direction:column;padding:12px;gap:4px;color:#76233c;font:italic bold 26px Georgia;transition:transform .55s;visibility:hidden}
.ss-letter[data-open=true] .ss-paper{visibility:visible;transform:translateY(-65%);transition-delay:.38s}
.ss-letter[data-open=true] .ss-envelope i{transform:rotateX(180deg);z-index:0}
.ss-letter[data-open=true] .ss-envelope strong{opacity:0}
.ss-page .ss-rescue{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:18px 6%;padding:clamp(22px,3vw,44px)}
.ss-rescue .ss-label,.ss-rescue .ss-people{grid-column:1/-1}
.ss-people{display:flex;justify-content:space-evenly;gap:6px;padding:16px 0 24px;border-bottom:1px solid var(--ss-line)}
.ss-people>div{font-size:13px;font-weight:600;text-align:center}
.ss-people span{display:grid;place-items:center;position:relative;width:clamp(32px,5vw,58px);aspect-ratio:1;border-radius:50%;background:#bfebe5;color:#135850;margin:0 auto 5px;font:750 18px system-ui}
.ss-people>div:nth-child(even) span{background:#ffe3bc;color:#8b4120}
.ss-people .ss-away{opacity:.65;text-decoration:line-through}
.ss-away svg{position:absolute;bottom:0;right:0;background:#bc1439;color:white;border-radius:50%}
.ss-rescue label{font-size:14px;font-weight:650;min-width:0}
.ss-rescue select{display:block;background:var(--ss-bg);color:var(--ss-ink);border:1px solid var(--ss-line);border-radius:12px;width:100%;padding:13px 8px;font:500 15px system-ui;margin-top:10px}
.ss-rescue .ss-btn{justify-self:start}
.ss-result{grid-column:2;grid-row:3/5;align-self:start}
.ss-page .ss-result h3{margin-top:0}
.ss-meter{display:flex;gap:6px;margin-top:18px}
.ss-meter span{flex:1;border-radius:8px;height:9px;background:var(--ss-line);transition:background .4s}
.ss-meter [data-state=kept]{background:#16b997}
.ss-meter [data-state=changed]{background:#ffa536}
.ss-page :is(.ss-card,.ss-steps li,.ss-demo,.ss-end,details){transition:opacity .58s,transform .58s,box-shadow .28s}
.ss-page[data-playing=true] .ss-enter{opacity:0;transform:translateY(32px) scale(.98)}
.ss-page .ss-enter:focus-within{opacity:1;transform:none}
@media(max-width:820px){
  .ss-page .ss-rescue{grid-template-columns:minmax(0,1fr);gap:16px}
  .ss-result{grid-column:1;grid-row:auto;min-height:178px}
  .ss-people>div{font-size:11px}
  .ss-page .ss-letter{padding:46px 24px 28px;gap:28px}
  .ss-village{width:330%;height:25%}
  .ss-ridge{width:165%;height:37%}
  .ss-flying{width:34vw}
  .ss-moon{top:42%;right:7%;width:14vw}
  .ss-page .ss-stop h2{max-width:100%;margin:12px auto}
  .ss-page .ss-stop p{max-width:100%;margin:8px auto}
  .ss-stop{padding:6svh 6% 0}
  .ss-garland{width:160%}
}
@media(max-height:590px),(prefers-reduced-motion:reduce){
  .ss-page .ss-route{height:auto}
  .ss-page .ss-pin{height:560px;position:relative;top:0}
  .ss-page .ss-enter{opacity:1;transform:none}
}
`;