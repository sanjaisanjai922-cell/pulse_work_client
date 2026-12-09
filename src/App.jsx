import React, { useEffect, useMemo, useState } from "react";
import { LayoutDashboard, ListTodo, Settings, Shield, Search, Plus, LogOut, Paperclip, Trash2, X, Sparkles, FileText } from "lucide-react";

const API = import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000/api/v1"
    : "https://pulse-work-server-1.onrender.com/api/v1");
async function request(path, options = {}, token) {
  const url = `${API}${path}`;

  console.log("API Request:", url);

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || `HTTP Error: ${res.status}`);
    }

    return data;
  } catch (err) {
    console.error("API Error:", err);
    throw err;
  }
}
const emptyForm = { title:"", description:"", status:"To do", priority:"Medium", dueDate:"" };

export default function App() {
  const [token,setToken] = useState(localStorage.getItem("pw_token") || "");
  const [user,setUser] = useState(null);
  const [mode,setMode] = useState("login");
  const [auth,setAuth] = useState({name:"",email:"",password:""});
  const [tasks,setTasks] = useState([]);
  const [filter,setFilter] = useState("All");
  const [page,setPage] = useState("Tasks");
  const [selected,setSelected] = useState(null);
  const [showForm,setShowForm] = useState(false);
  const [form,setForm] = useState(emptyForm);
  const [error,setError] = useState("");
  const [search,setSearch] = useState("");
  const [summary,setSummary] = useState("");
  const [question,setQuestion] = useState("");
  const [answer,setAnswer] = useState("");

  async function loadTasks(t=token) { setTasks(await request("/tasks",{},t)); }
  useEffect(() => { if(token) request("/auth/me",{},token).then(d=>{setUser(d.user); return loadTasks(token)}).catch(()=>logout()); }, []);
  function logout(){ localStorage.removeItem("pw_token"); setToken(""); setUser(null); setTasks([]); setSelected(null); }
  async function authenticate(e) {
    e.preventDefault(); setError("");
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/signup";
      const data = await request(endpoint,{method:"POST",body:JSON.stringify(auth)});
      localStorage.setItem("pw_token",data.token); setToken(data.token); setUser(data.user);
      setTasks(await request("/tasks",{},data.token));
    } catch(err){setError(err.message);}
  }
  async function saveTask(e) {
    e.preventDefault(); setError("");
    if(form.title.trim().length<3 || form.title.trim().length>120){setError("Title must be 3-120 characters");return;}
    try {
      const data = await request("/tasks",{method:"POST",body:JSON.stringify(form)},token);
      setTasks([data,...tasks]); setShowForm(false); setForm(emptyForm);
    } catch(err){setError(err.message);}
  }
  async function updateTask(changes) {
    const data = await request(`/tasks/${selected._id}`,{method:"PATCH",body:JSON.stringify(changes)},token);
    setSelected(data); setTasks(tasks.map(t=>t._id===data._id?data:t));
  }
  async function deleteTask(id) {
    if(!confirm("Delete this task?")) return;
    await request(`/tasks/${id}`,{method:"DELETE"},token);
    setTasks(tasks.filter(t=>t._id!==id)); setSelected(null);
  }
  async function uploadFile(file) {
    if(!file) return;
    if(!["image/png","image/jpeg"].includes(file.type)){setError("Only PNG and JPG files are allowed");return;}
    if(file.size>5*1024*1024){setError("File must be 5 MB or smaller");return;}
    const fd=new FormData(); fd.append("file",file);
    try { const data=await request(`/tasks/${selected._id}/attachments`,{method:"POST",body:fd},token); setSelected(data); setTasks(tasks.map(t=>t._id===data._id?data:t)); setError("");}
    catch(err){setError(err.message);}
  }
  async function removeAttachment(id) {
    const data=await request(`/tasks/${selected._id}/attachments/${id}`,{method:"DELETE"},token);
    setSelected(data); setTasks(tasks.map(t=>t._id===data._id?data:t));
  }
  const visible = useMemo(()=>tasks.filter(t=>(filter==="All"||t.status===filter)&&t.title.toLowerCase().includes(search.toLowerCase())),[tasks,filter,search]);
  const dateText = d => d ? new Date(d).toLocaleDateString("en-GB",{day:"2-digit",month:"short"}) : "No due date";

  if(!token || !user) return <div className="auth-shell"><div className="banner">PulseWorks AI <span>| development</span></div><form className="auth-card" onSubmit={authenticate}><div className="brand-mark">PW</div><h1>{mode==="login"?"Welcome back":"Create your workspace"}</h1><p className="muted">Manage team tasks in one place.</p>{mode==="signup"&&<input placeholder="Full name" value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} required/>}<input type="email" placeholder="Email address" value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} required/><input type="password" placeholder="Password (8+ characters)" minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} required/>{error&&<div className="error">{error}</div>}<button className="primary full">{mode==="login"?"Log in":"Create account"}</button><p className="switch" onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");}}>{mode==="login"?"New here? Create a workspace":"Already registered? Log in"}</p></form></div>;

  return <div className="app"><div className="banner">PulseWorks AI <span>| development</span><span className="banner-right">{user.name} · {user.role}</span></div><header className="topbar"><div className="brand"><div className="brand-mark small">PW</div><b>PulseWorks</b></div><div className="search"><Search size={17}/><input placeholder="Search tasks..." value={search} onChange={e=>setSearch(e.target.value)}/></div><button className="icon-btn" title="Logout" onClick={logout}><LogOut size={18}/></button></header>
    <div className="workspace"><aside className="sidebar"><div className="nav-label">WORKSPACE</div><button className={page==="Tasks"?"nav active":"nav"} onClick={()=>{setPage("Tasks");setSelected(null)}}><ListTodo size={18}/>Tasks</button><button className={page==="Analytics"?"nav active":"nav"} onClick={()=>setPage("Analytics")}><LayoutDashboard size={18}/>Analytics</button><button className={page==="Settings"?"nav active":"nav"} onClick={()=>setPage("Settings")}><Settings size={18}/>Settings</button>{user.role==="admin"&&<button className={page==="Admin"?"nav active":"nav"} onClick={()=>setPage("Admin")}><Shield size={18}/>Admin</button>}<div className="sidebar-bottom"><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><div><b>{user.name}</b><small>{user.email}</small></div></div></aside>
    <main className="main">
      {error&&<div className="error inline-error">{error}<button onClick={()=>setError("")}><X size={15}/></button></div>}
      {page==="Tasks"&&!selected&&<><div className="page-head"><div><p className="eyebrow">WORKSPACE / TASKS</p><h1>Tasks</h1><p className="muted">Plan, track, and complete your team's work.</p></div><button className="primary" onClick={()=>{setForm(emptyForm);setShowForm(true)}}><Plus size={17}/> New Task</button></div><div className="filters">{["All","To do","Doing","Done"].map(f=><button className={filter===f?"filter active-filter":"filter"} onClick={()=>setFilter(f)} key={f}>{f} {f==="All"?tasks.length:tasks.filter(t=>t.status===f).length}</button>)}</div><div className="task-layout"><section className="task-grid">{visible.map(t=><article className="task-card" key={t._id} onClick={()=>{setSelected(t);setSummary("");setAnswer("");}}><div className="card-top"><span className={`status ${t.status.toLowerCase().replace(" ","-")}`}>{t.status}</span><span className={`priority ${t.priority.toLowerCase()}`}>{t.priority}</span></div><h3>{t.title}</h3><p className="description">{t.description||"No description provided."}</p><div className="card-foot"><span>◷ {dateText(t.dueDate)}</span><span><Paperclip size={14}/> {t.attachments?.length||0}</span></div></article>)}{visible.length===0&&<div className="empty"><ListTodo size={32}/><b>No tasks found</b><span>Create a task to get started.</span></div>}</section><aside className="activity"><h3>Activity feed</h3>{tasks.slice(0,6).map(t=><div className="activity-item" key={t._id}><span className="dot"/><div><b>{t.title}</b><p>Task created · {new Date(t.createdAt).toLocaleString()}</p></div></div>)}{tasks.length===0&&<p className="muted">Workspace activity will appear here.</p>}</aside></div></>}
      {page==="Tasks"&&selected&&<><button className="back" onClick={()=>setSelected(null)}>← Back to tasks</button><div className="detail-layout"><section><div className="page-head"><div><p className="eyebrow">TASK DETAILS</p><h1>{selected.title}</h1><div className="inline-controls"><select value={selected.status} onChange={e=>updateTask({status:e.target.value})}><option>To do</option><option>Doing</option><option>Done</option></select><select value={selected.priority} onChange={e=>updateTask({priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></div></div><button className="danger-btn" onClick={()=>deleteTask(selected._id)}><Trash2 size={16}/> Delete</button></div><div className="panel"><h3>Description</h3><p>{selected.description||"No description provided."}</p><h3 className="section-title">Attachments</h3><label className="dropzone"><Paperclip/><b>Drop PNG / JPG here or browse</b><span>Maximum file size: 5 MB</span><input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onChange={e=>uploadFile(e.target.files[0])}/></label>{selected.attachments?.map(a=><div className="file-row" key={a._id}><FileText/><span>{a.originalName}<small>{(a.size/1024/1024).toFixed(2)} MB</small></span><button className="icon-btn" onClick={()=>removeAttachment(a._id)}><X size={16}/></button></div>)}</div></section><aside className="right-cards"><div className="panel"><h3><Sparkles size={17}/> AI Summary</h3><p className="muted">{summary||"Generate a short overview of this task (demo mode)."}</p><button className="secondary full" onClick={()=>setSummary(`${selected.title}: ${selected.description||"No description supplied."} Status: ${selected.status}. Priority: ${selected.priority}.`)}>Summarise</button></div><div className="panel"><h3>Ask Your Documents</h3><p className="muted">Ask a question about the task's uploaded documents.</p><input placeholder="Type your question..." value={question} onChange={e=>setQuestion(e.target.value)}/><button className="primary full" onClick={()=>setAnswer("Demo mode: connect a document AI / retrieval service to answer questions from uploaded files.")}>Ask</button>{answer&&<p className="answer">{answer}</p>}<small className="muted">Sources: task description and attached files (demo only)</small></div></aside></div></>}
      {page==="Analytics"&&<><p className="eyebrow">WORKSPACE</p><h1>Analytics</h1><div className="stats">{["All","To do","Doing","Done"].map(s=><div className="stat" key={s}><span>{s}</span><b>{s==="All"?tasks.length:tasks.filter(t=>t.status===s).length}</b></div>)}</div></>}
      {page==="Settings"&&<><p className="eyebrow">WORKSPACE</p><h1>Settings</h1><div className="panel"><h3>Profile</h3><p>{user.name}</p><p className="muted">{user.email}</p><p>Role: {user.role}</p></div></>}
      {page==="Admin"&&user.role==="admin"&&<AdminPanel token={token}/>}
    </main></div>
    {showForm&&<div className="modal-backdrop" onClick={()=>setShowForm(false)}><form className="modal" onSubmit={saveTask} onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>New Task</h2><button type="button" className="icon-btn" onClick={()=>setShowForm(false)}><X/></button></div><label>Title<input autoFocus value={form.title} onChange={e=>setForm({...form,title:e.target.value})} onBlur={()=>form.title&&form.title.trim().length<3&&setError("Title must be 3-120 characters")} maxLength="120" required/></label><small className="muted">Title must be 3-120 characters.</small><label>Description<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><div className="form-grid"><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>To do</option><option>Doing</option><option>Done</option></select></label><label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label><label>Due date<input type="date" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label></div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary">Save task</button></div></form></div>}
  </div>;
}

function AdminPanel({token}) {
 const [data,setData]=useState(null),[err,setErr]=useState("");
 useEffect(()=>{request("/admin/users",{},token).then(setData).catch(e=>setErr(e.message));},[]);
 return <><p className="eyebrow">ADMINISTRATION</p><h1>Users</h1><div className="panel">{err?<p className="error">{err}</p>:!data?<p>Loading users...</p>:<><p className="muted">{data.total} registered users</p>{data.users.map(u=><div className="file-row" key={u._id}><div className="avatar">{u.name[0]}</div><span>{u.name}<small>{u.email} · {u.role}</small></span></div>)}</>}</div></>;
}
