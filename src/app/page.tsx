"use client";

import { useMemo, useState } from "react";
import {
  Activity, Archive, ArrowDown, AtSign, Bell, Bookmark, Bot, Check,
  ChevronDown, CircleHelp, Compass, Hash, Image, Inbox, Link2, Menu,
  MessageCircle, Mic, MoreHorizontal, Paperclip, Plus, Search, Send,
  Settings, ShieldCheck, Smile, Sparkles, Users, Video, WandSparkles,
  X, Zap
} from "lucide-react";

type Message = { id: number; author: string; handle: string; time: string; text: string; initials: string; tone: string; mine?: boolean };
type Room = { name: string; unread?: number; kind: "channel" | "dm"; };

const initialMessages: Message[] = [
  { id: 1, author: "Mira Chen", handle: "@mirac", time: "10:42", initials: "MC", tone: "violet", text: "The new community space is coming together. I’ve added the onboarding flow and a first pass at the shared discovery feed." },
  { id: 2, author: "Jon Bell", handle: "@jonbell", time: "10:44", initials: "JB", tone: "blue", text: "Nice. Could we make the feed feel less like a traditional timeline and more like a living map of conversations?" },
  { id: 3, author: "You", handle: "@you", time: "10:47", initials: "YU", tone: "mint", mine: true, text: "Yes — topic clusters, live activity and community signals. The goal is to make discovery feel natural, not noisy." },
  { id: 4, author: "Mira Chen", handle: "@mirac", time: "10:49", initials: "MC", tone: "violet", text: "Exactly. I’ll sketch a few interaction patterns and share them here. ✨" }
];

const rooms: Room[] = [
  { name: "general", unread: 3, kind: "channel" },
  { name: "product-lab", unread: 8, kind: "channel" },
  { name: "design-signal", kind: "channel" },
  { name: "announcements", kind: "channel" },
  { name: "Mira Chen", kind: "dm" },
  { name: "Jon Bell", kind: "dm" },
  { name: "Ari Okafor", kind: "dm" }
];

export default function Home() {
  const [activeRoom, setActiveRoom] = useState("product-lab");
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Messages");
  const [showMembers, setShowMembers] = useState(true);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [notice, setNotice] = useState("");
  const [reaction, setReaction] = useState<number | null>(null);

  const filteredRooms = useMemo(() => rooms.filter(r => r.name.toLowerCase().includes(search.toLowerCase())), [search]);

  function sendMessage() {
    const value = draft.trim();
    if (!value) return;
    setMessages(prev => [...prev, { id: Date.now(), author: "You", handle: "@you", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), initials: "YU", tone: "mint", mine: true, text: value }]);
    setDraft("");
  }

  function toast(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  }

  return (
    <main className="shell">
      <aside className={`sidebar ${mobileSidebar ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><span>✳</span></div><div><b>spacegram</b><small>YOUR SOCIAL UNIVERSE</small></div><button className="icon-btn mobile-close" onClick={() => setMobileSidebar(false)} aria-label="Close menu"><X size={18}/></button></div>
        <button className="workspace-switch"><span className="workspace-avatar">N</span><span><b>Nova Collective</b><small>Community workspace</small></span><ChevronDown size={16}/></button>
        <div className="side-label">YOUR SPACE <button onClick={() => toast("Workspace creation will be available with the backend.")}><Plus size={14}/></button></div>
        <nav className="primary-nav">
          {[["Messages", MessageCircle], ["Discover", Compass], ["Activity", Activity], ["Saved", Bookmark]].map(([label, Icon]) => {
            const I = Icon as typeof MessageCircle; const name = label as string;
            return <button key={name} className={activeNav === name ? "nav-item selected" : "nav-item"} onClick={() => {setActiveNav(name); if(name !== "Messages") toast(`${name} view is part of the next implementation milestone.`);}}><I size={17}/>{name}{name === "Activity" && <i className="nav-dot"/>}</button>;
          })}
          <a className="nav-item" href="/social"><Home size={17}/>Social feed</a>
        </nav>
        <div className="side-label room-label">CHANNELS <button onClick={() => toast("Create-channel flow is planned.")}><Plus size={14}/></button></div>
        <div className="room-list">{filteredRooms.filter(r => r.kind === "channel").map(r => <button key={r.name} onClick={() => setActiveRoom(r.name)} className={`room-item ${activeRoom === r.name ? "room-active" : ""}`}><Hash size={16}/><span>{r.name}</span>{r.unread && <em>{r.unread}</em>}</button>)}</div>
        <div className="side-label dm-label">DIRECT MESSAGES <button onClick={() => toast("New conversation flow is planned.")}><Plus size={14}/></button></div>
        <div className="room-list">{filteredRooms.filter(r => r.kind === "dm").map((r, i) => <button key={r.name} onClick={() => setActiveRoom(r.name)} className={`room-item dm-item ${activeRoom === r.name ? "room-active" : ""}`}><span className={`mini-avatar avatar-${i}`}>{r.name.split(" ").map(x=>x[0]).join("")}</span><span>{r.name}</span><i className={i === 0 ? "online" : "offline"}/></button>)}</div>
        <div className="sidebar-bottom"><div className="profile-chip"><div className="avatar avatar-mint">YU</div><span><b>Walter Yakub</b><small>Online · @you</small></span><button className="icon-btn" onClick={() => toast("Account settings are coming soon.")}><Settings size={17}/></button></div></div>
      </aside>

      <section className="main-panel">
        <header className="topbar"><div className="top-left"><button className="icon-btn menu-toggle" onClick={() => setMobileSidebar(true)} aria-label="Open menu"><Menu size={19}/></button><div className="breadcrumb"><span>Nova Collective</span><b>/</b><strong><Hash size={15}/>{activeRoom}</strong></div></div><div className="top-actions"><div className="searchbox"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Spacegram"/><kbd>⌘ K</kbd></div><button className="icon-btn" aria-label="Notifications" onClick={() => toast("You’re all caught up.")}><Bell size={18}/><i className="notify-dot"/></button><button className="icon-btn" aria-label="Help" onClick={() => toast("Spacegram help center is coming soon.")}><CircleHelp size={18}/></button></div></header>
        <div className="content-grid">
          <section className="conversation">
            <div className="channel-heading"><div><div className="channel-title"><span className="hash-large">#</span><h1>{activeRoom}</h1><span className="live-pill"><i/> LIVE SPACE</span></div><p>Ideas in motion. Build something extraordinary together.</p></div><div className="channel-actions"><button className="outline-btn" onClick={() => setShowMembers(v=>!v)}><Users size={16}/> <span>24</span></button><button className="outline-btn" onClick={() => toast("Invite link copied (demo).")}><Link2 size={16}/><span>Invite</span></button><button className="icon-btn" onClick={() => toast("More channel options are coming soon.")}><MoreHorizontal size={19}/></button></div></div>
            <div className="pinned-banner"><div className="pin-icon"><Zap size={15}/></div><div><b>SPACE NOTE</b><span>Welcome to Product Lab — share early ideas, experiments and feedback.</span></div><button onClick={() => toast("Pinned notes panel is planned.")}>View note <ArrowDown size={13}/></button></div>
            <div className="messages-area"><div className="date-divider"><span/>TODAY, DECEMBER 30<span/></div>
              {messages.map(m => <article className={`message ${m.mine ? "my-message" : ""}`} key={m.id}><div className={`avatar avatar-${m.tone}`}>{m.initials}</div><div className="message-body"><div className="message-meta"><b>{m.author}</b><span>{m.handle}</span><time>{m.time}</time>{m.mine && <i className="edited"><Check size={11}/> sent</i>}</div><p>{m.text}</p><div className="message-tools"><button onClick={() => setReaction(reaction === m.id ? null : m.id)}><Smile size={14}/></button><button onClick={() => setDraft(`↪ ${m.author}: `)}><MessageCircle size={14}/></button><button onClick={() => toast("Message link copied (demo).")}><Link2 size={14}/></button><button onClick={() => toast("Message saved (demo).")}><Bookmark size={14}/></button></div>{reaction === m.id && <div className="reaction-picker">{["✨","🔥","❤️","👍","🚀"].map(x=><button key={x} onClick={()=>{toast(`Reacted ${x}`);setReaction(null)}}>{x}</button>)}</div>}</div></article>)}
              <div className="typing"><span className="typing-dots"><i/><i/><i/></span> Mira is thinking...</div>
            </div>
            <div className="composer-wrap"><div className="composer"><button className="composer-plus" onClick={() => toast("Attachments will be enabled with media storage.")}><Plus size={19}/></button><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage()}}} placeholder={`Message #${activeRoom}...`}/><div className="composer-tools"><button onClick={()=>toast("File attachments are coming soon.")} aria-label="Attach file"><Paperclip size={17}/></button><button onClick={()=>toast("Emoji picker is coming soon.")} aria-label="Emoji"><Smile size={17}/></button><button onClick={()=>toast("Voice messages are coming soon.")} aria-label="Voice message"><Mic size={17}/></button><button onClick={()=>toast("AI compose will be available when the LMLM service is connected.")} aria-label="AI compose" className="ai-tool"><Sparkles size={17}/></button></div><button className="send-btn" onClick={sendMessage} disabled={!draft.trim()} aria-label="Send message"><Send size={17}/></button></div><div className="composer-hint"><span><b>↵</b> to send</span><span><b>Shift + ↵</b> for new line</span><span className="encrypted"><ShieldCheck size={12}/> Private workspace</span></div></div>
          </section>
          {showMembers && <aside className="members-panel"><div className="members-head"><b>SPACE MEMBERS</b><button className="icon-btn" onClick={()=>setShowMembers(false)} aria-label="Close members"><X size={16}/></button></div><div className="member-count"><span className="member-stack"><i>MC</i><i>JB</i><i>AO</i></span><span>24 members <b>·</b> 6 online</span></div><div className="members-section">ONLINE — 6</div>{[["Mira Chen","MC","violet","Product designer"],["Jon Bell","JB","blue","Community lead"],["Ari Okafor","AO","amber","Engineer"],["You","YU","mint","Workspace admin"]].map(([name,initials,tone,role])=><div className="member-row" key={name}><div className={`avatar avatar-${tone}`}>{initials}</div><div><b>{name}</b><small>{role}</small></div><i className="online"/></div>)}<div className="members-section later">QUICK SPACE TOOLS</div><button className="quick-tool" onClick={()=>toast("Events calendar is planned.")}><Activity size={16}/> Upcoming events <span>2</span></button><button className="quick-tool" onClick={()=>toast("Shared files are planned.")}><Image size={16}/> Shared media</button><button className="quick-tool" onClick={()=>toast("Automation hub is planned.")}><Bot size={16}/> Spacegram bots <span className="new-tag">NEW</span></button><div className="upgrade-card"><div className="upgrade-icon"><WandSparkles size={17}/></div><b>Make space for more.</b><p>Bring your communities, ideas and tools into one universe.</p><button onClick={()=>toast("Spacegram Pro is a future product milestone.")}>Explore Spacegram <ArrowDown size={13}/></button></div></aside>}
        </div>
      </section>
      {notice && <div className="toast"><Check size={16}/>{notice}</div>}
    </main>
  );
}
