import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, Camera, Check, CheckCircle2, ChevronLeft, ChevronRight,
  CircleDollarSign, LogOut, Plus, Trash2, TrendingDown, TrendingUp,
  Users, WalletCards, X
} from "lucide-react";
import { supabase, hasSupabase } from "./supabase";

const MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const SERVICES = ["Evento","Casamento","Ensaio","Corporativo","Vídeo","Foto","Storymaker","Social Media","Outro"];
const WORK_STATUS = [
  ["orcamento","Orçamento"],
  ["confirmado","Confirmado"],
  ["realizado","Realizado"],
  ["entregue","Entregue"],
  ["cancelado","Cancelado"],
];
const EXPENSE_CATS = ["Equipamento","Transporte","Edição/Software","Marketing","Alimentação","Terceirizado","Outro"];

const LOCAL = {
  clients: "meira-v2-clients",
  works: "meira-v2-works",
  expenses: "meira-v2-expenses",
};

const money = (n) => (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const uid = () => crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
const readLocal = (key) => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
const writeLocal = (key, data) => localStorage.setItem(key, JSON.stringify(data));

function blankWork(today) {
  return {
    clientId: "",
    title: "",
    service: SERVICES[0],
    date: today,
    startTime: "",
    endTime: "",
    location: "",
    totalValue: "",
    amountReceived: "",
    dueDate: "",
    status: "confirmado",
    notes: "",
  };
}

export default function App() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [tab, setTab] = useState("inicio");

  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!hasSupabase);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [clients, setClients] = useState([]);
  const [works, setWorks] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [saveError, setSaveError] = useState("");

  const [showWork, setShowWork] = useState(false);
  const [showClient, setShowClient] = useState(false);
  const [showExpense, setShowExpense] = useState(false);

  const [workForm, setWorkForm] = useState(blankWork(today));
  const [clientForm, setClientForm] = useState({ name: "", phone: "", instagram: "", notes: "" });
  const [expenseForm, setExpenseForm] = useState({ date: today, description: "", value: "", category: EXPENSE_CATS[0] });

  useEffect(() => {
    if (!hasSupabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (hasSupabase && !session) {
      setLoadingData(false);
      setClients([]); setWorks([]); setExpenses([]);
      return;
    }
    loadData();
  }, [session]);

  async function loadData() {
    setLoadingData(true);
    setSaveError("");
    if (!hasSupabase) {
      setClients(readLocal(LOCAL.clients));
      setWorks(readLocal(LOCAL.works));
      setExpenses(readLocal(LOCAL.expenses));
      setLoadingData(false);
      return;
    }
    try {
      const [c, w, e] = await Promise.all([
        supabase.from("clients").select("*").order("name"),
        supabase.from("works").select("*").order("date"),
        supabase.from("expenses").select("*").order("date"),
      ]);
      if (c.error) throw c.error;
      if (w.error) throw w.error;
      if (e.error) throw e.error;

      setClients((c.data || []).map(r => ({ id:r.id, name:r.name, phone:r.phone||"", instagram:r.instagram||"", notes:r.notes||"" })));
      setWorks((w.data || []).map(r => ({
        id:r.id, clientId:r.client_id||"", title:r.title, service:r.service, date:r.date,
        startTime:r.start_time?.slice(0,5)||"", endTime:r.end_time?.slice(0,5)||"",
        location:r.location||"", totalValue:Number(r.total_value)||0,
        amountReceived:Number(r.amount_received)||0, dueDate:r.due_date||"",
        status:r.status, notes:r.notes||""
      })));
      setExpenses((e.data || []).map(r => ({
        id:r.id, date:r.date, description:r.description, value:Number(r.value)||0, category:r.category
      })));
    } catch (err) {
      console.error(err);
      setSaveError("não consegui carregar o banco agora.");
    } finally {
      setLoadingData(false);
    }
  }

  async function authSubmit(e) {
    e.preventDefault();
    setAuthBusy(true); setAuthMessage("");
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: authEmail, password: authPassword });
        if (error) throw error;
        if (!data.session) setAuthMessage("Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre.");
        else setAuthMessage("Conta criada!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
    } catch (err) {
      setAuthMessage(err.message || "Não foi possível entrar.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
  }

  const monthKey = `${year}-${String(month+1).padStart(2,"0")}`;
  const monthWorks = useMemo(() => works.filter(w => w.date?.startsWith(monthKey)).sort((a,b)=>a.date.localeCompare(b.date)), [works, monthKey]);
  const monthExpenses = useMemo(() => expenses.filter(e => e.date?.startsWith(monthKey)).sort((a,b)=>a.date.localeCompare(b.date)), [expenses, monthKey]);

  const stats = useMemo(() => {
    let contracted=0, received=0, pending=0;
    monthWorks.filter(w => w.status !== "cancelado").forEach(w => {
      contracted += Number(w.totalValue)||0;
      received += Math.min(Number(w.amountReceived)||0, Number(w.totalValue)||0);
      pending += Math.max((Number(w.totalValue)||0) - (Number(w.amountReceived)||0), 0);
    });
    const outgoing = monthExpenses.reduce((s,e)=>s+(Number(e.value)||0),0);
    return { contracted, received, pending, outgoing, cash: received-outgoing };
  }, [monthWorks, monthExpenses]);

  const futureWorks = useMemo(() => works.filter(w => w.date >= today && !["cancelado","entregue"].includes(w.status)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5), [works, today]);
  const pendingWorks = useMemo(() => works.filter(w => w.status !== "cancelado" && Number(w.amountReceived) < Number(w.totalValue)).sort((a,b)=>(a.dueDate||a.date).localeCompare(b.dueDate||b.date)), [works]);

  function changeMonth(delta) {
    let m=month+delta, y=year;
    if (m<0){m=11;y--;} if(m>11){m=0;y++;}
    setMonth(m); setYear(y);
  }

  async function addClient(e) {
    e.preventDefault();
    if (!clientForm.name.trim()) return;
    const item={ id:uid(), ...clientForm };
    setClients(prev=>[...prev,item]);
    if (!hasSupabase) writeLocal(LOCAL.clients,[...clients,item]);
    else {
      const { error } = await supabase.from("clients").insert({
        id:item.id, user_id:session.user.id, name:item.name, phone:item.phone||null,
        instagram:item.instagram||null, notes:item.notes||null
      });
      if (error) setSaveError(error.message);
    }
    setClientForm({name:"",phone:"",instagram:"",notes:""}); setShowClient(false);
  }

  async function addWork(e) {
    e.preventDefault();
    if (!workForm.title.trim() || !workForm.date || !workForm.totalValue) return;
    const item={ id:uid(), ...workForm, totalValue:Number(workForm.totalValue)||0, amountReceived:Number(workForm.amountReceived)||0 };
    const next=[...works,item]; setWorks(next);
    if (!hasSupabase) writeLocal(LOCAL.works,next);
    else {
      const { error } = await supabase.from("works").insert({
        id:item.id, user_id:session.user.id, client_id:item.clientId||null, title:item.title,
        service:item.service, date:item.date, start_time:item.startTime||null, end_time:item.endTime||null,
        location:item.location||null, total_value:item.totalValue, amount_received:item.amountReceived,
        due_date:item.dueDate||null, status:item.status, notes:item.notes||null
      });
      if (error) setSaveError(error.message);
    }
    setWorkForm(blankWork(today)); setShowWork(false);
  }

  async function addExpense(e) {
    e.preventDefault();
    if (!expenseForm.description.trim() || !expenseForm.value) return;
    const item={id:uid(),...expenseForm,value:Number(expenseForm.value)||0};
    const next=[...expenses,item]; setExpenses(next);
    if (!hasSupabase) writeLocal(LOCAL.expenses,next);
    else {
      const { error } = await supabase.from("expenses").insert({
        id:item.id,user_id:session.user.id,date:item.date,description:item.description,value:item.value,category:item.category
      });
      if(error) setSaveError(error.message);
    }
    setExpenseForm({date:today,description:"",value:"",category:EXPENSE_CATS[0]}); setShowExpense(false);
  }

  async function updateWork(id, patch) {
    const next=works.map(w=>w.id===id?{...w,...patch}:w); setWorks(next);
    if(!hasSupabase) writeLocal(LOCAL.works,next);
    else {
      const dbPatch={};
      if("status" in patch) dbPatch.status=patch.status;
      if("amountReceived" in patch) dbPatch.amount_received=patch.amountReceived;
      const {error}=await supabase.from("works").update(dbPatch).eq("id",id);
      if(error) setSaveError(error.message);
    }
  }

  async function removeWork(id) {
    if(!confirm("Excluir este trabalho?")) return;
    const next=works.filter(w=>w.id!==id); setWorks(next);
    if(!hasSupabase) writeLocal(LOCAL.works,next);
    else {
      const {error}=await supabase.from("works").delete().eq("id",id);
      if(error) setSaveError(error.message);
    }
  }

  async function removeExpense(id) {
    if(!confirm("Excluir esta saída?")) return;
    const next=expenses.filter(e=>e.id!==id); setExpenses(next);
    if(!hasSupabase) writeLocal(LOCAL.expenses,next);
    else {
      const {error}=await supabase.from("expenses").delete().eq("id",id);
      if(error) setSaveError(error.message);
    }
  }

  async function removeClient(id) {
    if(!confirm("Excluir este cliente? Os trabalhos continuarão salvos.")) return;
    const next=clients.filter(c=>c.id!==id); setClients(next);
    if(!hasSupabase) writeLocal(LOCAL.clients,next);
    else {
      const {error}=await supabase.from("clients").delete().eq("id",id);
      if(error) setSaveError(error.message);
    }
  }

  if (!authReady) return <Loading />;
  if (hasSupabase && !session) return <AuthScreen {...{authMode,setAuthMode,authEmail,setAuthEmail,authPassword,setAuthPassword,authSubmit,authMessage,authBusy}} />;

  return (
    <div style={s.page}>
      <Global />
      <div style={s.container}>
        <header style={s.header}>
          <div>
            <div style={s.brand}><Camera size={14}/><span>MEIRAMAKER · PLANNER</span></div>
            <h1 style={s.h1}>{tab==="inicio"?"Visão geral":tab[0].toUpperCase()+tab.slice(1)}</h1>
          </div>
          {hasSupabase && <button style={s.iconBtn} onClick={logout} title="Sair"><LogOut size={16}/></button>}
        </header>

        {!hasSupabase && <div style={s.localWarn}>modo local · seus dados ficam somente neste aparelho até conectar o Supabase</div>}
        {saveError && <div style={s.error}>{saveError}</div>}

        <MonthNav {...{month,year,changeMonth}} />

        {tab==="inicio" && <>
          <div style={s.hero}>
            <small style={s.label}>CAIXA DO MÊS</small>
            <div style={s.heroMoney}>R$ {money(stats.cash)}</div>
            <div style={s.gridStats}>
              <MiniStat icon={<TrendingUp size={15}/>} label="Recebido" value={stats.received}/>
              <MiniStat icon={<CircleDollarSign size={15}/>} label="A receber" value={stats.pending}/>
              <MiniStat icon={<TrendingDown size={15}/>} label="Saídas" value={stats.outgoing}/>
              <MiniStat icon={<WalletCards size={15}/>} label="Contratado" value={stats.contracted}/>
            </div>
          </div>

          <Section title="Próximos trabalhos"/>
          {futureWorks.length ? futureWorks.map(w=><WorkCard key={w.id} work={w} client={clients.find(c=>c.id===w.clientId)} onUpdate={updateWork} onDelete={removeWork}/>) : <Empty text="Nenhum trabalho próximo."/ >}

          <Section title="Pagamentos pendentes"/>
          {pendingWorks.length ? pendingWorks.slice(0,4).map(w=><PendingCard key={w.id} work={w} client={clients.find(c=>c.id===w.clientId)} onUpdate={updateWork}/>) : <Empty text="Tudo pago por aqui ✨"/>}
        </>}

        {tab==="trabalhos" && <>
          <Section title={`${MONTHS[month]} · ${monthWorks.length} trabalho${monthWorks.length===1?"":"s"}`}/>
          {monthWorks.length ? monthWorks.map(w=><WorkCard key={w.id} work={w} client={clients.find(c=>c.id===w.clientId)} onUpdate={updateWork} onDelete={removeWork}/>) : <Empty text="Nenhum trabalho neste mês."/>}
        </>}

        {tab==="agenda" && <>
          <Section title="Agenda do mês"/>
          {monthWorks.length ? monthWorks.map(w=><AgendaCard key={w.id} work={w} client={clients.find(c=>c.id===w.clientId)}/>) : <Empty text="Sua agenda está livre neste mês."/>}
        </>}

        {tab==="financeiro" && <>
          <div style={s.hero}>
            <small style={s.label}>RESUMO FINANCEIRO</small>
            <div style={s.heroMoney}>R$ {money(stats.received)}</div>
            <div style={{color:"#496778",fontSize:12}}>recebido em {MONTHS[month].toLowerCase()}</div>
            <div style={s.gridStats}>
              <MiniStat icon={<CircleDollarSign size={15}/>} label="A receber" value={stats.pending}/>
              <MiniStat icon={<TrendingDown size={15}/>} label="Saídas" value={stats.outgoing}/>
            </div>
          </div>
          <Section title="A receber"/>
          {monthWorks.filter(w=>w.status!=="cancelado" && Number(w.amountReceived)<Number(w.totalValue)).map(w=><PendingCard key={w.id} work={w} client={clients.find(c=>c.id===w.clientId)} onUpdate={updateWork}/>)}
          {!monthWorks.some(w=>w.status!=="cancelado" && Number(w.amountReceived)<Number(w.totalValue)) && <Empty text="Nenhum pagamento pendente no mês."/>}
          <Section title="Saídas"/>
          {monthExpenses.map(e=><ExpenseCard key={e.id} expense={e} onDelete={removeExpense}/>)}
          {!monthExpenses.length && <Empty text="Nenhuma saída registrada."/>}
        </>}

        {tab==="clientes" && <>
          <Section title={`${clients.length} cliente${clients.length===1?"":"s"}`}/>
          {clients.map(c=><ClientCard key={c.id} client={c} works={works.filter(w=>w.clientId===c.id)} onDelete={removeClient}/>)}
          {!clients.length && <Empty text="Nenhum cliente cadastrado."/>}
        </>}

        <nav style={s.nav}>
          <NavBtn active={tab==="inicio"} onClick={()=>setTab("inicio")} icon={<TrendingUp size={19}/>} label="Início"/>
          <NavBtn active={tab==="trabalhos"} onClick={()=>setTab("trabalhos")} icon={<Camera size={19}/>} label="Trabalhos"/>
          <NavBtn active={tab==="agenda"} onClick={()=>setTab("agenda")} icon={<CalendarDays size={19}/>} label="Agenda"/>
          <NavBtn active={tab==="financeiro"} onClick={()=>setTab("financeiro")} icon={<WalletCards size={19}/>} label="Financeiro"/>
          <NavBtn active={tab==="clientes"} onClick={()=>setTab("clientes")} icon={<Users size={19}/>} label="Clientes"/>
        </nav>

        <button style={s.fab} onClick={()=>{
          if(tab==="clientes") setShowClient(true);
          else if(tab==="financeiro") setShowExpense(true);
          else setShowWork(true);
        }}><Plus size={23}/></button>
      </div>

      {showWork && <Modal title="Novo trabalho" close={()=>setShowWork(false)}>
        <form onSubmit={addWork}>
          <Label>Cliente</Label>
          <select style={s.input} value={workForm.clientId} onChange={e=>setWorkForm({...workForm,clientId:e.target.value})}>
            <option value="">Sem cliente vinculado</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Label>Nome do trabalho</Label>
          <input style={s.input} required placeholder="Ex: Casamento Camila + Jaime" value={workForm.title} onChange={e=>setWorkForm({...workForm,title:e.target.value})}/>
          <div style={s.two}>
            <div><Label>Serviço</Label><select style={s.input} value={workForm.service} onChange={e=>setWorkForm({...workForm,service:e.target.value})}>{SERVICES.map(x=><option key={x}>{x}</option>)}</select></div>
            <div><Label>Data</Label><input style={s.input} type="date" required value={workForm.date} onChange={e=>setWorkForm({...workForm,date:e.target.value})}/></div>
          </div>
          <div style={s.two}>
            <div><Label>Início</Label><input style={s.input} type="time" value={workForm.startTime} onChange={e=>setWorkForm({...workForm,startTime:e.target.value})}/></div>
            <div><Label>Fim</Label><input style={s.input} type="time" value={workForm.endTime} onChange={e=>setWorkForm({...workForm,endTime:e.target.value})}/></div>
          </div>
          <Label>Local</Label><input style={s.input} placeholder="Ex: Olinda/PE" value={workForm.location} onChange={e=>setWorkForm({...workForm,location:e.target.value})}/>
          <div style={s.two}>
            <div><Label>Valor total</Label><input style={s.input} type="number" step="0.01" min="0" required value={workForm.totalValue} onChange={e=>setWorkForm({...workForm,totalValue:e.target.value})}/></div>
            <div><Label>Já recebido</Label><input style={s.input} type="number" step="0.01" min="0" value={workForm.amountReceived} onChange={e=>setWorkForm({...workForm,amountReceived:e.target.value})}/></div>
          </div>
          <Label>Prazo do restante</Label><input style={s.input} type="date" value={workForm.dueDate} onChange={e=>setWorkForm({...workForm,dueDate:e.target.value})}/>
          <Label>Status</Label><select style={s.input} value={workForm.status} onChange={e=>setWorkForm({...workForm,status:e.target.value})}>{WORK_STATUS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
          <Label>Observações</Label><textarea style={{...s.input,minHeight:72}} value={workForm.notes} onChange={e=>setWorkForm({...workForm,notes:e.target.value})}/>
          <button style={s.submit}>Salvar trabalho</button>
        </form>
      </Modal>}

      {showClient && <Modal title="Novo cliente" close={()=>setShowClient(false)}>
        <form onSubmit={addClient}>
          <Label>Nome</Label><input style={s.input} required value={clientForm.name} onChange={e=>setClientForm({...clientForm,name:e.target.value})}/>
          <Label>Telefone</Label><input style={s.input} placeholder="(81) 9xxxx-xxxx" value={clientForm.phone} onChange={e=>setClientForm({...clientForm,phone:e.target.value})}/>
          <Label>Instagram</Label><input style={s.input} placeholder="@cliente" value={clientForm.instagram} onChange={e=>setClientForm({...clientForm,instagram:e.target.value})}/>
          <Label>Observações</Label><textarea style={{...s.input,minHeight:72}} value={clientForm.notes} onChange={e=>setClientForm({...clientForm,notes:e.target.value})}/>
          <button style={s.submit}>Salvar cliente</button>
        </form>
      </Modal>}

      {showExpense && <Modal title="Nova saída" close={()=>setShowExpense(false)}>
        <form onSubmit={addExpense}>
          <Label>Descrição</Label><input style={s.input} required placeholder="Ex: Uber para evento" value={expenseForm.description} onChange={e=>setExpenseForm({...expenseForm,description:e.target.value})}/>
          <div style={s.two}>
            <div><Label>Valor</Label><input style={s.input} type="number" required step="0.01" min="0" value={expenseForm.value} onChange={e=>setExpenseForm({...expenseForm,value:e.target.value})}/></div>
            <div><Label>Data</Label><input style={s.input} type="date" required value={expenseForm.date} onChange={e=>setExpenseForm({...expenseForm,date:e.target.value})}/></div>
          </div>
          <Label>Categoria</Label><select style={s.input} value={expenseForm.category} onChange={e=>setExpenseForm({...expenseForm,category:e.target.value})}>{EXPENSE_CATS.map(x=><option key={x}>{x}</option>)}</select>
          <button style={s.submit}>Salvar saída</button>
        </form>
      </Modal>}
    </div>
  );
}

function AuthScreen({authMode,setAuthMode,authEmail,setAuthEmail,authPassword,setAuthPassword,authSubmit,authMessage,authBusy}) {
  return <div style={{...s.page,display:"grid",placeItems:"center",padding:20}}>
    <Global/>
    <div style={{width:"100%",maxWidth:390,background:"#141414",border:"1px solid #2A2A28",borderRadius:18,padding:24}}>
      <div style={s.brand}><Camera size={14}/><span>MEIRAMAKER · PLANNER</span></div>
      <h1 style={{...s.h1,marginTop:8}}>{authMode==="login"?"Entrar":"Criar acesso"}</h1>
      <p style={{color:"#8A8A85",fontSize:13,lineHeight:1.5}}>Seus clientes, trabalhos e valores ficam protegidos no seu usuário.</p>
      <form onSubmit={authSubmit}>
        <Label>E-mail</Label><input style={s.input} type="email" required value={authEmail} onChange={e=>setAuthEmail(e.target.value)}/>
        <Label>Senha</Label><input style={s.input} type="password" minLength="6" required value={authPassword} onChange={e=>setAuthPassword(e.target.value)}/>
        {authMessage && <div style={{fontSize:12,color:"#496778",marginTop:12,lineHeight:1.5}}>{authMessage}</div>}
        <button style={s.submit} disabled={authBusy}>{authBusy?"carregando…":authMode==="login"?"Entrar":"Criar conta"}</button>
      </form>
      <button style={{...s.linkBtn,marginTop:14}} onClick={()=>{setAuthMode(authMode==="login"?"signup":"login");}}>
        {authMode==="login"?"Primeiro acesso? Criar conta":"Já tenho conta"}
      </button>
    </div>
  </div>
}

function Global(){return <style>{`
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
*{box-sizing:border-box} html,body,#root{margin:0;min-height:100%;background:#0A0A0A}
button,input,select,textarea{font-family:'Montserrat',sans-serif}button{cursor:pointer}
input:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid #2F4A3C;outline-offset:2px}
::placeholder{color:#62625e}
`}</style>}

function Loading(){return <div style={{...s.page,display:"grid",placeItems:"center"}}><Global/><span style={{fontFamily:"'IBM Plex Mono'",color:"#8A8A85"}}>carregando…</span></div>}
function Label({children}){return <label style={s.formLabel}>{children}</label>}
function Section({title}){return <div style={s.sectionTitle}>{title}</div>}
function Empty({text}){return <div style={s.empty}>{text}</div>}

function MonthNav({month,year,changeMonth}) {
  return <div style={s.month}>
    <button style={s.iconBtn} onClick={()=>changeMonth(-1)}><ChevronLeft size={18}/></button>
    <span>{MONTHS[month]} {year}</span>
    <button style={s.iconBtn} onClick={()=>changeMonth(1)}><ChevronRight size={18}/></button>
  </div>
}

function MiniStat({icon,label,value}) {
  return <div style={s.miniStat}><div style={s.miniIcon}>{icon}</div><div><small>{label}</small><strong>R$ {money(value)}</strong></div></div>
}

function WorkCard({work,client,onUpdate,onDelete}) {
  const rest=Math.max(Number(work.totalValue)-Number(work.amountReceived),0);
  return <div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",gap:12}}>
      <div style={{minWidth:0}}>
        <div style={s.cardTitle}>{work.title}</div>
        <div style={s.muted}>{formatDate(work.date)} · {work.service}{client?` · ${client.name}`:""}</div>
        {(work.startTime||work.location) && <div style={s.muted}>{[work.startTime && `${work.startTime}${work.endTime?`–${work.endTime}`:""}`,work.location].filter(Boolean).join(" · ")}</div>}
      </div>
      <Status status={work.status}/>
    </div>
    <div style={s.valueLine}><span>R$ {money(work.totalValue)}</span><span style={{color:rest?"#496778":"#496778"}}>{rest?`restam R$ ${money(rest)}`:"pago"}</span></div>
    <div style={s.actions}>
      {rest>0 && <button style={s.smallBtnGold} onClick={()=>onUpdate(work.id,{amountReceived:Number(work.totalValue)})}><CheckCircle2 size={14}/> marcar pago</button>}
      {work.status!=="entregue" && work.status!=="cancelado" && <button style={s.smallBtn} onClick={()=>onUpdate(work.id,{status:"entregue"})}><Check size={14}/> entregue</button>}
      <button style={s.trashBtn} onClick={()=>onDelete(work.id)}><Trash2 size={14}/></button>
    </div>
  </div>
}

function PendingCard({work,client,onUpdate}) {
  const rest=Math.max(Number(work.totalValue)-Number(work.amountReceived),0);
  return <div style={s.card}>
    <div style={s.cardTitle}>{work.title}</div>
    <div style={s.muted}>{client?.name||work.service}{work.dueDate?` · vence ${formatDate(work.dueDate)}`:""}</div>
    <div style={{...s.valueLine,marginTop:12}}><strong style={{color:"#496778"}}>R$ {money(rest)}</strong><button style={s.smallBtnGold} onClick={()=>onUpdate(work.id,{amountReceived:Number(work.totalValue)})}><CheckCircle2 size={14}/> recebi</button></div>
  </div>
}

function AgendaCard({work,client}) {
  return <div style={s.card}>
    <div style={{display:"flex",gap:14,alignItems:"center"}}>
      <div style={s.dateBadge}><strong>{work.date.slice(8,10)}</strong><small>{MONTHS[Number(work.date.slice(5,7))-1].slice(0,3).toUpperCase()}</small></div>
      <div><div style={s.cardTitle}>{work.title}</div><div style={s.muted}>{[work.startTime,work.location,client?.name].filter(Boolean).join(" · ")||work.service}</div></div>
    </div>
  </div>
}

function ExpenseCard({expense,onDelete}) {
  return <div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}>
      <div><div style={s.cardTitle}>{expense.description}</div><div style={s.muted}>{formatDate(expense.date)} · {expense.category}</div></div>
      <div style={{display:"flex",alignItems:"center",gap:7}}><strong style={{color:"#496778",fontFamily:"'IBM Plex Mono'"}}>− R$ {money(expense.value)}</strong><button style={s.trashBtn} onClick={()=>onDelete(expense.id)}><Trash2 size={14}/></button></div>
    </div>
  </div>
}

function ClientCard({client,works,onDelete}) {
  const total=works.filter(w=>w.status!=="cancelado").reduce((sum,w)=>sum+Number(w.totalValue||0),0);
  const pending=works.filter(w=>w.status!=="cancelado").reduce((sum,w)=>sum+Math.max(Number(w.totalValue)-Number(w.amountReceived),0),0);
  return <div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",gap:10}}>
      <div><div style={s.cardTitle}>{client.name}</div><div style={s.muted}>{[client.phone,client.instagram].filter(Boolean).join(" · ")||"sem contato"}</div></div>
      <button style={s.trashBtn} onClick={()=>onDelete(client.id)}><Trash2 size={14}/></button>
    </div>
    <div style={{...s.muted,marginTop:10}}>{works.length} trabalho{works.length===1?"":"s"} · total R$ {money(total)}{pending>0?` · a receber R$ ${money(pending)}`:""}</div>
  </div>
}

function Status({status}) {
  const map={orcamento:"orçamento",confirmado:"confirmado",realizado:"realizado",entregue:"entregue",cancelado:"cancelado"};
  return <span style={{...s.status,color:status==="cancelado"?"#C75450":status==="entregue"?"#496778":"#A9A9A4"}}>{map[status]||status}</span>
}

function Modal({title,close,children}) {
  return <div style={s.overlay} onClick={close}><div style={s.modal} onClick={e=>e.stopPropagation()}>
    <div style={s.modalHead}><span>{title}</span><button style={s.iconBtn} onClick={close}><X size={18}/></button></div>{children}
  </div></div>
}

function NavBtn({active,onClick,icon,label}) {
  return <button style={{...s.navBtn,color:active?"#496778":"#777772"}} onClick={onClick}>{icon}<small>{label}</small></button>
}
function formatDate(v){if(!v)return "";const [y,m,d]=v.split("-");return `${d}/${m}/${y}`}

const s={
  page:{minHeight:"100vh",background:"#F7F7F5",color:"#303030",fontFamily:"'Montserrat',sans-serif"},
  container:{maxWidth:520,margin:"0 auto",padding:"26px 18px 120px"},
  header:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12},
  brand:{display:"flex",gap:8,alignItems:"center",fontFamily:"'IBM Plex Mono', monospace",fontSize:10,letterSpacing:2.2,color:"#8A8A85"},
  h1:{fontSize:23,margin:"5px 0 0",letterSpacing:-.5},
  iconBtn:{width:34,height:34,borderRadius:9,border:"1px solid #2A2A28",background:"transparent",color:"#EAEAE5",display:"grid",placeItems:"center"},
  localWarn:{fontFamily:"'IBM Plex Mono'",fontSize:10,color:"#8A8A85",border:"1px dashed #33332f",padding:"8px 10px",borderRadius:8,marginTop:14,lineHeight:1.5},
  error:{fontSize:11,color:"#C75450",marginTop:10},
  month:{display:"flex",alignItems:"center",justifyContent:"space-between",fontFamily:"'IBM Plex Mono'",fontSize:13,textTransform:"uppercase",letterSpacing:1.2,margin:"22px 0 17px"},
  hero:{background:"#F1F1EF",border:"1px solid #D9D9D6",borderRadius:15,padding:20},
  label:{fontFamily:"'IBM Plex Mono'",fontSize:10,letterSpacing:1.6,color:"#8A8A85"},
  heroMoney:{fontFamily:"'IBM Plex Mono'",fontSize:33,margin:"6px 0 18px"},
  gridStats:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14},
  miniStat:{display:"flex",alignItems:"center",gap:8,minWidth:0},
  miniIcon:{color:"#496778",display:"flex"},
  sectionTitle:{fontFamily:"'IBM Plex Mono'",fontSize:10.5,letterSpacing:1.5,textTransform:"uppercase",color:"#8A8A85",margin:"27px 0 10px"},
  card:{background:"#F1F1EF",border:"1px solid #D9D9D6",borderRadius:11,padding:"13px 14px",marginBottom:9},
  cardTitle:{fontSize:14,fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},
  muted:{fontFamily:"'IBM Plex Mono'",fontSize:10.5,color:"#858580",marginTop:4,lineHeight:1.5},
  valueLine:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,fontFamily:"'IBM Plex Mono'",fontSize:12,marginTop:11},
  status:{fontFamily:"'IBM Plex Mono'",fontSize:9,textTransform:"uppercase",letterSpacing:.5,border:"1px solid #383834",padding:"3px 6px",borderRadius:5,whiteSpace:"nowrap"},
  actions:{display:"flex",gap:7,alignItems:"center",marginTop:11},
  smallBtn:{display:"flex",gap:5,alignItems:"center",border:"1px solid #383834",background:"#1B1B19",color:"#A7A7A2",borderRadius:7,padding:"6px 8px",fontSize:10},
  smallBtnGold:{display:"flex",gap:5,alignItems:"center",border:"1px solid #785824",background:"rgba(232,163,61,.08)",color:"#496778",borderRadius:7,padding:"6px 8px",fontSize:10},
  trashBtn:{border:0,background:"transparent",color:"#666660",padding:5,display:"flex"},
  dateBadge:{width:44,height:44,borderRadius:9,background:"#1D1D1A",border:"1px solid #30302D",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'IBM Plex Mono'",flexShrink:0},
  empty:{textAlign:"center",padding:"25px 16px",color:"#666660",fontSize:12},
  nav:{position:"fixed",left:"50%",bottom:0,transform:"translateX(-50%)",width:"100%",maxWidth:520,display:"grid",gridTemplateColumns:"repeat(5,1fr)",background:"rgba(10,10,10,.96)",borderTop:"1px solid #252523",padding:"10px 7px calc(10px + env(safe-area-inset-bottom))",zIndex:4},
  navBtn:{background:"transparent",border:0,display:"flex",flexDirection:"column",alignItems:"center",gap:4,fontSize:9},
  fab:{position:"fixed",right:"max(22px, calc((100vw - 520px)/2 + 22px))",bottom:"calc(77px + env(safe-area-inset-bottom))",width:52,height:52,borderRadius:"50%",border:0,background:"#496778",color:"#0A0A0A",display:"grid",placeItems:"center",boxShadow:"0 8px 25px rgba(232,163,61,.28)",zIndex:5},
  overlay:{position:"fixed",inset:0,background:"rgba(0,0,0,.7)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:20},
  modal:{width:"100%",maxWidth:520,maxHeight:"91vh",overflowY:"auto",background:"#141414",border:"1px solid #2A2A28",borderBottom:0,borderRadius:"18px 18px 0 0",padding:"20px 18px calc(28px + env(safe-area-inset-bottom))"},
  modalHead:{display:"flex",justifyContent:"space-between",alignItems:"center",fontFamily:"'IBM Plex Mono'",fontSize:11,textTransform:"uppercase",letterSpacing:1.5,color:"#9A9A95",marginBottom:14},
  formLabel:{display:"block",fontSize:10,textTransform:"uppercase",letterSpacing:.8,color:"#8A8A85",margin:"12px 0 6px"},
  input:{width:"100%",background:"#0A0A0A",border:"1px solid #30302D",borderRadius:8,padding:"11px 10px",color:"#F4F4EF",fontSize:13},
  two:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9},
  submit:{width:"100%",border:0,borderRadius:9,background:"#496778",color:"#0A0A0A",fontWeight:700,padding:13,marginTop:20},
  linkBtn:{width:"100%",border:0,background:"transparent",color:"#A8A8A3",fontSize:12},
};
