"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, MessageCircle, Plus, Search, Send, Users } from "lucide-react";

type Participant = { id: string; display_name: string; role: string };
type Conversation = {
  id: string;
  kind: "direct" | "group";
  name: string | null;
  updated_at: string;
  participants: Participant[];
  latest_message_body?: string | null;
};
type Message = {
  id: string;
  body: string;
  created_at: string;
  author_id: string;
  author_name: string;
};
type Member = { id: string; display_name: string };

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

export default function DirectMessages({ currentUserId, currentUserName }: { currentUserId: string; currentUserName: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState<"connecting" | "connected" | "reconnecting">("connecting");

  const loadConversations = useCallback(async () => {
    const data = await api<{ conversations: Conversation[] }>("/api/conversations");
    setConversations(data.conversations);
    setActiveId(current => current && data.conversations.some(item => item.id === current) ? current : data.conversations[0]?.id ?? "");
  }, []);

  useEffect(() => {
    loadConversations().catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load conversations."))
      .finally(() => setLoading(false));
  }, [loadConversations]);

  useEffect(() => {
    let cancelled = false;
    if (query.trim().length < 2) { setMembers([]); return; }
    const timer = setTimeout(() => {
      api<{ members: Member[] }>(`/api/members?q=${encodeURIComponent(query.trim())}`)
        .then(data => { if (!cancelled) setMembers(data.members); })
        .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Member search failed."); });
    }, 220);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);

  const active = useMemo(() => conversations.find(item => item.id === activeId), [conversations, activeId]);
  const activeName = active?.name || active?.participants.filter(item => item.id !== currentUserId).map(item => item.display_name).join(", ") || "Conversation";

  const loadMessages = useCallback(async (conversationId: string) => {
    const data = await api<{ messages: Message[] }>(`/api/conversations/${conversationId}/messages?limit=80`);
    setMessages(current => {
      const merged = new Map(current.map(item => [item.id, item]));
      data.messages.forEach(item => merged.set(item.id, item));
      return [...merged.values()].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    });
  }, []);

  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    let cancelled = false;
    setMessages([]);
    setConnection("connecting");
    api<{ messages: Message[] }>(`/api/conversations/${activeId}/messages?limit=80`)
      .then(data => { if (!cancelled) setMessages(data.messages); })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Unable to load messages."); });
    const events = new EventSource(`/api/conversations/${activeId}/events`);
    events.addEventListener("ready", () => {
      if (cancelled) return;
      setConnection("connected");
      loadMessages(activeId).catch(() => undefined);
    });
    events.addEventListener("message", event => {
      try {
        const message = JSON.parse((event as MessageEvent<string>).data) as Message;
        if (!cancelled) setMessages(items => items.some(item => item.id === message.id) ? items : [...items, message]);
      } catch { /* Ignore malformed events. */ }
    });
    events.onerror = () => { if (!cancelled) setConnection("reconnecting"); };
    return () => { cancelled = true; events.close(); };
  }, [activeId, loadMessages]);

  async function startConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length) return;
    setError("");
    try {
      const data = await api<{ conversation: Conversation }>("/api/conversations", {
        method: "POST",
        body: JSON.stringify({ userIds: selected, ...(selected.length > 1 && groupName.trim() ? { name: groupName.trim() } : {}) })
      });
      setConversations(items => [data.conversation, ...items.filter(item => item.id !== data.conversation.id)]);
      setActiveId(data.conversation.id);
      setSelected([]);
      setGroupName("");
      setQuery("");
      setMembers([]);
      setShowNew(false);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to start conversation."); }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !activeId || sending) return;
    setSending(true);
    setError("");
    try {
      const data = await api<{ message: Message }>(`/api/conversations/${activeId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body, clientMessageId: crypto.randomUUID() })
      });
      setMessages(items => items.some(item => item.id === data.message.id) ? items : [...items, data.message]);
      setDraft("");
      await loadConversations();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Message was not sent."); }
    finally { setSending(false); }
  }

  return <section className="dm-layout">
    <aside className="dm-list-panel">
      <div className="dm-list-head"><div><span>PRIVATE SPACE</span><h2>Messages</h2></div><button className="dm-new-button" onClick={() => setShowNew(value => !value)} aria-label="Start a conversation"><Plus size={17}/></button></div>
      {showNew && <form className="dm-new-form" onSubmit={startConversation}>
        <label htmlFor="dm-member-search">Find workspace members</label>
        <div className="dm-search"><Search size={15}/><input id="dm-member-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search names (2+ characters)" /></div>
        {members.map(member => <button type="button" key={member.id} className={selected.includes(member.id) ? "dm-member selected" : "dm-member"} onClick={() => setSelected(items => items.includes(member.id) ? items.filter(id => id !== member.id) : [...items, member.id])}><span>{member.display_name.split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase()}</span><b>{member.display_name}</b><small>{selected.includes(member.id) ? "Selected" : "Add"}</small></button>)}
        {selected.length > 1 && <input className="dm-group-name" value={groupName} onChange={event => setGroupName(event.target.value)} placeholder="Group name (optional)" maxLength={80}/>}
        <button className="dm-start-button" type="submit" disabled={!selected.length}>Start {selected.length > 1 ? "group" : "conversation"}</button>
      </form>}
      <div className="dm-conversations">{loading ? <p className="dm-empty">Loading conversations…</p> : conversations.length ? conversations.map(item => {
        const label = item.name || item.participants.filter(person => person.id !== currentUserId).map(person => person.display_name).join(", ") || "Just you";
        return <button key={item.id} className={activeId === item.id ? "dm-conversation active" : "dm-conversation"} onClick={() => setActiveId(item.id)}><span className="dm-avatar">{label.split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase()}</span><span className="dm-conversation-copy"><b>{label}</b><small>{item.latest_message_body || (item.kind === "group" ? "Group conversation" : "Start a conversation")}</small></span></button>;
      }) : <div className="dm-empty"><MessageCircle size={23}/><b>No conversations yet</b><span>Start a private conversation with someone in your workspace.</span></div>}</div>
    </aside>
    <section className="dm-thread">
      {active ? <>
        <header className="dm-thread-head"><button className="dm-back" onClick={() => setShowNew(true)} aria-label="New conversation"><ArrowLeft size={16}/></button><span className="dm-avatar">{activeName.split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase()}</span><div><b>{activeName}</b><small>{active.kind === "group" ? `${active.participants.length} members` : "Private conversation"} · {connection}</small></div><Users size={17}/></header>
        {error && <div className="dm-error" role="alert">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
        <div className="dm-messages">{messages.length ? messages.map(message => <article key={message.id} className={message.author_id === currentUserId ? "dm-message mine" : "dm-message"}><b>{message.author_id === currentUserId ? currentUserName : message.author_name}</b><p>{message.body}</p><time>{new Date(message.created_at).toLocaleString()}</time></article>) : <div className="dm-empty"><MessageCircle size={25}/><b>Your conversation starts here</b><span>Send the first message to get things moving.</span></div>}</div>
        <form className="dm-composer" onSubmit={sendMessage}><input value={draft} onChange={event => setDraft(event.target.value)} placeholder={`Message ${activeName}`} maxLength={10000}/><button type="submit" disabled={!draft.trim() || sending} aria-label="Send message"><Send size={17}/></button></form>
      </> : <div className="dm-empty dm-empty-main"><MessageCircle size={30}/><b>Your private conversations</b><span>Choose a conversation or start a new one.</span><button onClick={() => setShowNew(true)}>New message</button></div>}
    </section>
  </section>;
}
