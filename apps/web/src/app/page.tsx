"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Bookmark, Hash, LogOut, MessageCircle, Plus, Search, Send, Sparkles, Users } from "lucide-react";
import DirectMessages from "@/components/DirectMessages";

type User = { id: string; email: string; displayName: string };
type Workspace = { id: string; name: string; slug: string; role: string };
type Channel = { id: string; name: string; slug: string; created_at: string };
type Message = { id: string; body: string; created_at: string; author_id: string; author_name: string };

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error ?? "The request could not be completed.");
  return payload as T;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [register, setRegister] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [error, setError] = useState("");
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelId, setChannelId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [showMembers, setShowMembers] = useState(false);
  const [activeView, setActiveView] = useState<"channels" | "messages">("channels");
  const [loading, setLoading] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "connected" | "reconnecting">("connecting");

  const loadWorkspace = useCallback(async () => {
    const data = await api<{ workspaces: Workspace[] }>("/api/workspaces");
    setWorkspaces(data.workspaces);
    const first = data.workspaces[0];
    if (!first) return;
    setWorkspaceId(first.id);
    const channelData = await api<{ channels: Channel[] }>(`/api/channels?workspaceId=${first.id}`);
    setChannels(channelData.channels);
    if (channelData.channels[0]) setChannelId(channelData.channels[0].id);
  }, []);

  useEffect(() => {
    api<{ user: User }>("/api/auth/me")
      .then(async data => { setUser(data.user); await loadWorkspace(); })
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, [loadWorkspace]);

  useEffect(() => {
    if (!channelId || !user) { setMessages([]); return; }
    let cancelled = false;
    setMessages([]);
    setLoading(true);
    setRealtimeStatus("connecting");
    api<{ messages: Message[] }>(`/api/channels/${channelId}/messages?limit=60`)
      .then(data => {
        if (!cancelled) setMessages(current => {
          const merged = new Map(current.map(message => [message.id, message]));
          data.messages.forEach(message => merged.set(message.id, message));
          return [...merged.values()].sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        });
      })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load messages."); })
      .finally(() => { if (!cancelled) setLoading(false); });

    const events = new EventSource(`/api/channels/${channelId}/events`);
    events.addEventListener("ready", () => {
      if (cancelled) return;
      setRealtimeStatus("connected");
      // PostgreSQL NOTIFY is transient. Refresh the persisted timeline on every
      // (re)connection so messages sent during a disconnect are not lost.
      api<{ messages: Message[] }>(`/api/channels/${channelId}/messages?limit=60`)
        .then(data => {
          if (!cancelled) setMessages(current => {
            const merged = new Map(current.map(message => [message.id, message]));
            data.messages.forEach(message => merged.set(message.id, message));
            return [...merged.values()].sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
          });
        })
        .catch(() => { /* Keep the live stream open; the next reconnect retries history sync. */ });
    });
    events.addEventListener("message", event => {
      try {
        const message = JSON.parse((event as MessageEvent<string>).data) as Message;
        if (!cancelled) setMessages(items => items.some(item => item.id === message.id)
          ? items
          : [...items, message].sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
      } catch { /* Ignore malformed event payloads. */ }
    });
    events.onerror = () => { if (!cancelled) setRealtimeStatus("reconnecting"); };
    return () => { cancelled = true; events.close(); };
  }, [channelId, user]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAuthBusy(true); setError("");
    try {
      const endpoint = register ? "/api/auth/register" : "/api/auth/login";
      const result = await api<{ user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(register ? { email: authEmail, password: authPassword, displayName } : { email: authEmail, password: authPassword })
      });
      setUser(result.user);
      await loadWorkspace();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Authentication failed."); }
    finally { setAuthBusy(false); }
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null); setWorkspaces([]); setChannels([]); setMessages([]); setWorkspaceId(""); setChannelId("");
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !channelId) return;
    setError("");
    try {
      const result = await api<{ message: Message }>(`/api/channels/${channelId}/messages`, {
        method: "POST", body: JSON.stringify({ body, clientMessageId: crypto.randomUUID() })
      });
      setMessages(items => items.some(item => item.id === result.message.id)
        ? items
        : [...items, result.message]);
      setDraft("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Message was not sent."); }
  }

  async function addChannel() {
    if (!workspaceId) return;
    const value = window.prompt("New channel name");
    if (!value) return;
    setError("");
    try {
      const result = await api<{ channel: Channel }>("/api/channels", {
        method: "POST", body: JSON.stringify({ workspaceId, name: value.trim() })
      });
      setChannels(items => [...items, result.channel]);
      setChannelId(result.channel.id);
      setActiveView("channels");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create channel."); }
  }

  const filteredChannels = channels.filter(channel => channel.name.toLowerCase().includes(query.toLowerCase()));
  const activeChannel = channels.find(channel => channel.id === channelId);

  if (!authReady) return <main className="auth-shell"><div className="auth-card"><div className="brand auth-brand"><span>✳</span><div><b>spacegram</b><small>YOUR SOCIAL UNIVERSE</small></div></div><p>Preparing your workspace…</p></div></main>;

  if (!user) return <main className="auth-shell"><form className="auth-card" onSubmit={submitAuth}>
    <div className="brand auth-brand"><span>✳</span><div><b>spacegram</b><small>YOUR SOCIAL UNIVERSE</small></div></div>
    <div className="auth-kicker">WELCOME TO YOUR UNIVERSE</div>
    <h1>{register ? "Create your account" : "Welcome back"}</h1>
    <p>{register ? "Start a space for the conversations that matter." : "Sign in to continue to your conversations."}</p>
    {register && <label>Display name<input autoComplete="name" value={displayName} onChange={event => setDisplayName(event.target.value)} minLength={2} maxLength={60} required /></label>}
    <label>Email address<input type="email" autoComplete="email" value={authEmail} onChange={event => setAuthEmail(event.target.value)} required /></label>
    <label>Password<input type="password" autoComplete={register ? "new-password" : "current-password"} value={authPassword} onChange={event => setAuthPassword(event.target.value)} minLength={register ? 12 : 1} maxLength={128} required />{register && <small>Use at least 12 characters.</small>}</label>
    {error && <div className="error">{error}</div>}
    <button className="primary-button" disabled={authBusy}>{authBusy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
    <div className="auth-switch">{register ? "Already have an account?" : "New to Spacegram?"} <button type="button" onClick={() => { setRegister(value => !value); setError(""); }}> {register ? "Sign in" : "Create account"}</button></div>
    <div className="auth-foot">Your account is stored in the Spacegram database. Use a unique password.</div>
  </form></main>;

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span>✳</span><div><b>spacegram</b><small>YOUR SOCIAL UNIVERSE</small></div></div>
      <div className="workspace"><strong>{(workspaces[0]?.name ?? "S").slice(0,1).toUpperCase()}</strong><div><b>{workspaces[0]?.name ?? "Your space"}</b><small>{workspaces[0]?.role ?? "Workspace"}</small></div></div>
      <a className="room" href="/social">✦ Social feed</a>
      <div className="section-title">WORKSPACE</div>
      <div className="rooms"><button className={activeView === "channels" ? "room active" : "room"} onClick={() => setActiveView("channels")}><Hash size={16}/>Channels</button><button className={activeView === "messages" ? "room active" : "room"} onClick={() => setActiveView("messages")}><MessageCircle size={16}/>Direct messages</button></div>
      <div className="section-title">CHANNELS<button onClick={addChannel} aria-label="Create channel"><Plus size={16}/></button></div>
      <div className="rooms">{filteredChannels.map(channel => <button key={channel.id} className={channelId===channel.id?"room active":"room"} onClick={()=>{setActiveView("channels");setChannelId(channel.id);}}><Hash size={16}/>{channel.name}</button>)}</div>
      <div className="profile"><span>{user.displayName.split(" ").map(part=>part[0]).join("").slice(0,2).toUpperCase()}</span><div><b>{user.displayName}</b><small>{user.email}</small></div><button className="logout" onClick={logout} aria-label="Sign out"><LogOut size={16}/></button></div>
    </aside>
    <section className="main">
      <header><div className="crumb">{workspaces[0]?.name ?? "Workspace"} <i>/</i> {activeView === "messages" ? <b>Direct messages</b> : <b># {activeChannel?.name ?? "No channel"}</b>}</div><label className="search"><Search size={16}/><input aria-label="Filter channels" placeholder="Filter channels" value={query} onChange={event=>setQuery(event.target.value)}/></label><button className="icon" onClick={()=>setShowMembers(value=>!value)} aria-label="Toggle members"><Users size={18}/></button></header>
      <div className="content">{activeView === "messages" ? <DirectMessages currentUserId={user.id} currentUserName={user.displayName} /> : <><section className="conversation">
        <div className="channel-head"><div><small>YOUR WORKSPACE</small><h1># {activeChannel?.name ?? "Choose a channel"}</h1><p>Ideas in motion. Build something extraordinary together.</p></div><button className="outline" onClick={()=>setShowMembers(value=>!value)}><Users size={16}/> Members</button></div>
        <div className="notice"><Sparkles size={16}/> Messages are stored in your Spacegram workspace.</div>
        {error && <div className="inline-error">{error}<button onClick={()=>setError("")}>Dismiss</button></div>}
        <div className="feed">{loading ? <div className="empty">Loading messages…</div> : messages.map(message=><article className="message" key={message.id}><span className="avatar">{message.author_name.split(" ").map(part=>part[0]).join("").slice(0,2).toUpperCase()}</span><div className="message-body"><div className="meta"><b>{message.author_name}</b><time>{new Date(message.created_at).toLocaleString()}</time></div><p>{message.body}</p><button className={saved.includes(message.id)?"save saved":"save"} onClick={()=>setSaved(items=>items.includes(message.id)?items.filter(id=>id!==message.id):[...items,message.id])}><Bookmark size={14}/>{saved.includes(message.id)?"Saved":"Save"}</button></div></article>)}</div>
        <form className="composer" onSubmit={sendMessage}><input aria-label="Write a message" value={draft} onChange={event=>setDraft(event.target.value)} placeholder={activeChannel ? "Message #"+activeChannel.name : "Select a channel"} disabled={!activeChannel}/><button type="submit" disabled={!draft.trim()||!activeChannel} aria-label="Send message"><Send size={17}/></button></form>
        <div className="hint">Messages are saved to your workspace · Realtime: {realtimeStatus}</div>
      </section>
      {showMembers && <aside className="members"><b>WORKSPACE</b><div className="member"><span className="avatar">{user.displayName.split(" ").map(part=>part[0]).join("").slice(0,2).toUpperCase()}</span><div><b>{user.displayName}</b><small>You · {workspaces[0]?.role ?? "member"}</small></div></div><p>Member directory and live presence are coming with the community and realtime services.</p></aside>}
      </>}
      </div>
      <footer><i/> Connected to Spacegram API <span>·</span> PostgreSQL-backed workspace</footer>
    </section>
  </main>;
}
