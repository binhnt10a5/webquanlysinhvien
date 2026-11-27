import { useEffect, useRef, useState } from "react";
import { MessageCircle, Search, Send, Plus, ArrowLeft, RefreshCw, Check, CheckCheck, Inbox } from "lucide-react";
import { toast } from "sonner";
import type { AppUser } from "./services/api";
import { supportChat, signalChatUpdate, CHAT_UPDATE, CHAT_CONNECTION, isChatConnected, type Contact, type Message, type Snapshot } from "./services/supportChat";
const roleLabel = (role: string) => (({ student: "Sinh viên", teacher: "Giảng viên", training: "Phòng Đào tạo" } as Record<string,string>)[role] || "Hỗ trợ");
const fmt = (time: string) => new Date(time).toLocaleString("vi-VN", { hour:"2-digit", minute:"2-digit", day:"2-digit", month:"2-digit", year:"numeric" });
const initial = (name: string) => name.trim().split(/\s+/).at(-1)?.slice(0,2).toUpperCase() || "?";
function Avatar({name}: {name:string}) {return <div className="w-10 h-10 shrink-0 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center font-bold text-xs dark:bg-violet-900 dark:text-violet-200">{initial(name)}</div>;}
function ChatInbox({student=false}: {student?:boolean}) {
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [contacts,setContacts]=useState<Contact[]>([]);
  const [peer,setPeer]=useState<number|null>(null);
  const [messages,setMessages]=useState<Message[]>([]);
  const [hasMore,setHasMore]=useState(false);
  const [draft,setDraft]=useState("");
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<"all"|"unread">("all");
  const [compose,setCompose]=useState(false);
  const [error,setError]=useState("");
  const [historyError,setHistoryError]=useState("");
  const [sending,setSending]=useState(false);
  const [loadingContacts,setLoadingContacts]=useState(false);
  const [connected,setConnected]=useState(isChatConnected);
  const [historyLoaded,setHistoryLoaded]=useState(false);
  const [loadingMore,setLoadingMore]=useState(false);
  const activePeer=useRef<number|null>(null), historyVersion=useRef(0), inboxVersion=useRef(0), bottom=useRef<HTMLDivElement>(null);
  const alive=useRef(true), latest=useRef<Message[]>([]), olderLoaded=useRef(false), firstScroll=useRef(true);
  const [reload,setReload]=useState(0);
  const refreshInbox=async()=>{const seq=++inboxVersion.current; try {const s=await supportChat.inbox();if(alive.current&&seq===inboxVersion.current){setSnapshot(s);setError("");}}catch(e){if(alive.current&&seq===inboxVersion.current)setError((e as Error).message);}};
  async function markVisibleRead(list:Message[],target:number){
    if(document.visibilityState!=="visible"||activePeer.current!==target)return;
    const last=list.filter(m=>m.senderId===target&&!m.readAt).at(-1);
    if(last)try{await supportChat.read(target,last.id);signalChatUpdate();}catch{/* unread remains until next sync */}
  }
  async function refreshHistory(target:number){
    const seq=++historyVersion.current;
    try {const h=await supportChat.history(target);if(!alive.current||activePeer.current!==target||seq!==historyVersion.current)return;
      const min=h.messages[0]?.id??Infinity;
      const old=olderLoaded.current?latest.current.filter(m=>m.id<min):[];
      const merged=[...old,...h.messages];const changed=latest.current.at(-1)?.id!==merged.at(-1)?.id;
      latest.current=merged;setMessages(merged);if(!olderLoaded.current)setHasMore(h.hasMore);setHistoryError("");setHistoryLoaded(true);
      if(changed||firstScroll.current){firstScroll.current=false;requestAnimationFrame(()=>bottom.current?.scrollIntoView({block:"nearest"}));}
      await markVisibleRead(h.messages,target);
    }catch(e){if(alive.current&&activePeer.current===target&&seq===historyVersion.current){setHistoryError((e as Error).message);setHistoryLoaded(true);}}
  }
  useEffect(()=>{
    alive.current=true;setConnected(isChatConnected());void refreshInbox();
    const update=()=>{void refreshInbox();if(activePeer.current!==null)void refreshHistory(activePeer.current);};
    const connection=(e:Event)=>setConnected(Boolean((e as CustomEvent).detail));
    window.addEventListener(CHAT_UPDATE,update);window.addEventListener(CHAT_CONNECTION,connection);
    document.addEventListener("visibilitychange",update);
    return()=>{alive.current=false;++inboxVersion.current;++historyVersion.current;window.removeEventListener(CHAT_UPDATE,update);window.removeEventListener(CHAT_CONNECTION,connection);document.removeEventListener("visibilitychange",update);};
  },[reload]);
  useEffect(()=>{if(peer!==null)void refreshHistory(peer);},[peer,reload]);
  const open=(id:number)=>{if(peer===id){setCompose(false);return;}activePeer.current=id;++historyVersion.current;latest.current=[];olderLoaded.current=false;firstScroll.current=true;setMessages([]);setHasMore(false);setHistoryLoaded(false);setHistoryError("");setDraft("");setPeer(id);setCompose(false);};
  const begin=async()=>{activePeer.current=null;++historyVersion.current;setPeer(null);setCompose(true);setLoadingContacts(true);try{setContacts(await supportChat.contacts());}catch(e){toast.error((e as Error).message);}finally{setLoadingContacts(false);}};
  const send=async()=>{
    if(peer===null||sending||!draft.trim())return; const target=peer, text=draft.trim();setSending(true);
    try{await supportChat.send(target,text);if(activePeer.current===target){setDraft("");await refreshHistory(target);}signalChatUpdate();}
    catch(e){toast.error((e as Error).message);}finally{setSending(false);}
  };
  const more=async()=>{if(peer===null||!latest.current.length||loadingMore)return;const target=peer;setLoadingMore(true);try{const h=await supportChat.history(target,latest.current[0].id);if(activePeer.current===target){olderLoaded.current=true;const seen=new Set(latest.current.map(x=>x.id));latest.current=[...h.messages.filter(x=>!seen.has(x.id)),...latest.current];setMessages(latest.current);setHasMore(h.hasMore);}}catch(e){toast.error((e as Error).message);}finally{setLoadingMore(false);}};
  const rows=(snapshot?.conversations??[]).filter(c=>(filter==="all"||c.unread>0)&&`${c.name} ${c.preview}`.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi")));
  const selected=snapshot?.conversations.find(c=>c.peerId===peer); const contact=contacts.find(c=>c.id===peer);
  const name=selected?.name??contact?.name??"Hội thoại"; const role=selected?.role??contact?.role??"";
  return <div className="flex flex-col h-full min-h-[520px] gap-3">
    <div className="flex items-center justify-between gap-3 flex-wrap"><div><h2 className="text-lg font-semibold text-foreground">{student?"Hộp thư hỗ trợ sinh viên":"Hộp thư hỗ trợ"}</h2><p className="text-xs text-muted-foreground mt-1">Trao đổi học vụ và giảng dạy · Tin nhắn được lưu trên hệ thống</p></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><span className={`w-2 h-2 rounded-full ${connected?"bg-emerald-500":"bg-amber-400"}`}/>{connected?"Kết nối trực tuyến":"Đồng bộ tự động"}<button title="Tải lại" onClick={()=>setReload(x=>x+1)} className="p-2 rounded-lg border border-border hover:bg-muted"><RefreshCw className="w-4 h-4"/></button></div></div>
    {error&&<div className="text-sm rounded-lg bg-red-50 text-red-700 p-3">{error} <button className="underline" onClick={()=>setReload(x=>x+1)}>Thử lại</button></div>}
    <div className="flex flex-1 min-h-0 overflow-hidden rounded-2xl border border-border bg-card" style={{height:"calc(100vh - 185px)"}}>
      <aside className={`${peer!==null||compose?"hidden md:flex":"flex"} flex-col w-full md:w-80 shrink-0 border-r border-border min-h-0`}>
        <div className="p-4 border-b border-border space-y-3"><div className="flex items-center justify-between"><span className="font-semibold text-sm">Cuộc trò chuyện {snapshot?.unread?`(${snapshot.unread})`:""}</span>{student&&<button onClick={begin} className="text-xs flex items-center gap-1 px-3 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700"><Plus className="w-4 h-4"/> Tin mới</button>}</div><div className="relative"><Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm cuộc trò chuyện..." className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-xl text-sm"/></div><div className="flex gap-2">{(["all","unread"] as const).map(f=><button key={f} onClick={()=>setFilter(f)} className={`rounded-full px-4 py-1.5 text-xs ${filter===f?"bg-violet-600 text-white":"bg-muted text-muted-foreground"}`}>{f==="all"?"Tất cả":"Chưa đọc"}</button>)}</div></div>
        <div className="overflow-y-auto flex-1">{!snapshot&&!error&&<p className="p-5 text-sm text-muted-foreground">Đang tải hộp thư...</p>}{snapshot&&rows.length===0&&<div className="text-center text-muted-foreground text-xs p-10"><Inbox className="mx-auto w-8 h-8 mb-2 opacity-40"/>Không có cuộc trò chuyện</div>}{rows.map(c=><button key={c.peerId} onClick={()=>open(c.peerId)} className={`w-full text-left flex items-center gap-3 p-3.5 border-b border-border/50 ${peer===c.peerId?"bg-violet-50 dark:bg-violet-950":"hover:bg-muted/60"}`}><Avatar name={c.name}/><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-1"><span className={`truncate text-sm ${c.unread?"font-bold":"font-medium"}`}>{c.name}</span>{c.unread>0&&<span className="bg-violet-600 text-white rounded-full text-[10px] px-2 py-0.5">{c.unread}</span>}</div><p className="text-[11px] text-muted-foreground">{roleLabel(c.role)}</p><p className="truncate text-xs text-muted-foreground mt-1">{c.mine?"Bạn: ":""}{c.preview}</p><p className="text-[10px] text-muted-foreground mt-1">{fmt(c.sentAt)}</p></div></button>)}</div>
      </aside>
      <main className={`${peer===null&&!compose?"hidden md:flex":"flex"} flex-col flex-1 min-w-0 bg-background/40`}>
        {compose?<div className="p-5 overflow-y-auto"><div className="flex items-center justify-between mb-4"><h3 className="font-semibold">Chọn người nhận</h3><button onClick={()=>setCompose(false)} className="text-sm text-muted-foreground">Đóng</button></div><p className="text-xs text-muted-foreground mb-4">Giảng viên các học phần từng đăng ký và phòng đào tạo.</p>{loadingContacts&&<p className="text-sm text-muted-foreground">Đang tải...</p>}{!loadingContacts&&!contacts.length&&<p className="text-sm text-muted-foreground">Chưa có người nhận phù hợp.</p>}{contacts.map(c=><button key={c.id} onClick={()=>open(c.id)} className="w-full flex items-center gap-3 text-left border border-border rounded-xl p-3 mb-2 bg-card hover:border-violet-400"><Avatar name={c.name}/><div className="min-w-0"><div className="font-medium text-sm">{c.name}</div><div className="text-xs text-muted-foreground break-words">{roleLabel(c.role)} · {c.detail}</div></div></button>)}</div>:peer===null?<div className="flex flex-1 items-center justify-center flex-col text-muted-foreground gap-3"><MessageCircle className="w-14 h-14 opacity-20"/><p className="font-medium">Chọn cuộc trò chuyện</p><p className="text-xs">{student?"Hoặc tạo tin nhắn mới để liên hệ giảng viên.":"Tin nhắn của sinh viên sẽ xuất hiện tại đây."}</p></div>:<><header className="p-4 flex items-center gap-3 border-b border-border bg-card"><button className="md:hidden" onClick={()=>{activePeer.current=null;setPeer(null);}}><ArrowLeft className="w-5 h-5"/></button><Avatar name={name}/><div className="min-w-0"><h3 className="font-semibold text-sm truncate">{name}</h3><p className="text-xs text-muted-foreground">{roleLabel(role)}</p></div></header><div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4" aria-live="polite">{historyError&&<p className="text-sm text-red-600">{historyError} <button className="underline" onClick={()=>void refreshHistory(peer)}>Thử lại</button></p>}{!historyLoaded&&<p className="text-center text-xs text-muted-foreground">Đang tải tin nhắn...</p>}{hasMore&&<div className="text-center"><button disabled={loadingMore} onClick={more} className="text-xs text-violet-600 underline">{loadingMore?"Đang tải...":"Xem tin nhắn cũ hơn"}</button></div>}{historyLoaded&&!messages.length&&!historyError&&<div className="text-center text-xs text-muted-foreground py-10">Bắt đầu cuộc trò chuyện học vụ.</div>}{messages.map(m=>{const mine=m.senderId===snapshot?.me;return <div key={m.id} className={`flex ${mine?"justify-end":"justify-start"}`}><div className={`max-w-[82%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 ${mine?"bg-violet-600 text-white rounded-br-sm":"bg-card border border-border rounded-bl-sm"}`}><div className="whitespace-pre-wrap break-words text-sm">{m.content}</div><div className={`mt-1 flex justify-end gap-1 items-center text-[10px] ${mine?"text-violet-100":"text-muted-foreground"}`}>{fmt(m.sentAt)} {mine&&(m.readAt?<><CheckCheck className="w-3.5 h-3.5"/>Đã đọc</>:<><Check className="w-3.5 h-3.5"/>Đã gửi</>)}</div></div></div>;})}<div ref={bottom}/></div><form className="p-3 border-t border-border bg-card flex items-end gap-2" onSubmit={e=>{e.preventDefault();void send();}}><textarea rows={2} maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Nhập tin nhắn..." onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send();}}} className="flex-1 resize-none border border-border rounded-xl bg-background p-3 text-sm outline-none focus:border-violet-500"/><button disabled={sending||!draft.trim()} className="bg-violet-600 text-white p-3 rounded-xl disabled:opacity-40" type="submit" title="Gửi tin nhắn"><Send className="w-5 h-5"/></button></form></>}
      </main>
    </div>
  </div>;
}
export function StudentChatInbox({user:_user}:{user:AppUser}){return <ChatInbox student/>;}
export function TeacherChatInbox({user:_user}:{user:AppUser}){return <ChatInbox/>;}
export function TrainingChatInbox(){return <ChatInbox/>;}
