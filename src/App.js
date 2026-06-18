import { useState, useEffect, useRef } from 'react';
import { supabase, loadProperties, saveProperty, deleteProperty, uploadPhoto, deletePhoto } from './supabase';

const ADMIN_PASSWORD  = process.env.REACT_APP_ADMIN_PASSWORD  || '22022004';
const ANTHROPIC_KEY   = process.env.REACT_APP_ANTHROPIC_KEY   || '';
const PROPERTY_TYPES  = ['Casa','Apartamento','Terreno','Comercial','Reforma'];
const STATUS_OPTIONS  = ['Disponível','Vendido','Alugado','Em Obra','Reservado'];

const C = {
  navy:'#1B3A5C', orange:'#E07B2A', cream:'#F7F3ED', white:'#FFFFFF',
  gray:'#8A9BB0', green:'#2A7D5A', red:'#C0392B', border:'#E2E8F0', bg:'#F0F4F8',
};

function typeIcon(t) {
  return { Terreno:'🌿', Comercial:'🏢', Reforma:'🔨', Apartamento:'🏙️', Casa:'🏠' }[t] || '🏠';
}

// ── Badge ──────────────────────────────────────────────────
function Badge({ s }) {
  const m = { 'Disponível':['#E6F4ED','#2A7D5A'], 'Vendido':['#FDECEA','#C0392B'], 'Alugado':['#EAF0FB','#1B3A5C'], 'Em Obra':['#FEF3E2','#E07B2A'], 'Reservado':['#F3EAF8','#7B3FA0'] };
  const [bg,fg] = m[s] || ['#eee','#555'];
  return <span style={{background:bg,color:fg,borderRadius:20,padding:'3px 10px',fontSize:11,fontWeight:700}}>{s}</span>;
}

// ── Carousel ───────────────────────────────────────────────
function Carousel({ photos=[], height=180 }) {
  const [i,setI] = useState(0);
  if (!photos.length) return (
    <div style={{height,background:'#D8E4F0',display:'flex',alignItems:'center',justifyContent:'center',fontSize:40,color:C.gray}}>📷</div>
  );
  return (
    <div style={{position:'relative',height,overflow:'hidden',background:'#000'}}>
      <img src={photos[i]} alt='' style={{width:'100%',height:'100%',objectFit:'cover'}} />
      {photos.length > 1 && <>
        <button onClick={e=>{e.stopPropagation();setI(p=>(p-1+photos.length)%photos.length)}}
          style={{position:'absolute',left:8,top:'50%',transform:'translateY(-50%)',background:'rgba(0,0,0,.45)',color:'#fff',border:'none',borderRadius:'50%',width:28,height:28,cursor:'pointer',fontSize:14}}>‹</button>
        <button onClick={e=>{e.stopPropagation();setI(p=>(p+1)%photos.length)}}
          style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',background:'rgba(0,0,0,.45)',color:'#fff',border:'none',borderRadius:'50%',width:28,height:28,cursor:'pointer',fontSize:14}}>›</button>
        <div style={{position:'absolute',bottom:8,left:'50%',transform:'translateX(-50%)',display:'flex',gap:4}}>
          {photos.map((_,j)=><div key={j} style={{width:j===i?16:6,height:6,borderRadius:3,background:j===i?'#fff':'rgba(255,255,255,.5)',transition:'width .2s'}}/>)}
        </div>
        <div style={{position:'absolute',top:8,right:8,background:'rgba(0,0,0,.5)',color:'#fff',borderRadius:10,padding:'2px 8px',fontSize:11}}>📷 {photos.length}</div>
      </>}
    </div>
  );
}

// ── Card ───────────────────────────────────────────────────
function Card({ p, onClick, isAdmin, onEdit, onDelete }) {
  return (
    <div onClick={()=>onClick(p)}
      style={{background:C.white,borderRadius:14,overflow:'hidden',boxShadow:'0 2px 14px rgba(27,58,92,.09)',cursor:'pointer',border:`1px solid ${C.border}`,transition:'transform .15s,box-shadow .15s'}}
      onMouseOver={e=>{e.currentTarget.style.transform='translateY(-3px)';e.currentTarget.style.boxShadow='0 8px 24px rgba(27,58,92,.14)'}}
      onMouseOut={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 2px 14px rgba(27,58,92,.09)'}}>
      <div style={{position:'relative'}}>
        <Carousel photos={p.photos||[]} height={170}/>
        <div style={{position:'absolute',top:10,left:10}}><Badge s={p.status}/></div>
        {isAdmin && (
          <div style={{position:'absolute',top:8,right:8,display:'flex',gap:6}} onClick={e=>e.stopPropagation()}>
            <button onClick={()=>onEdit(p)} style={{background:'rgba(255,255,255,.92)',border:'none',borderRadius:8,width:30,height:30,cursor:'pointer',fontSize:15}}>✏️</button>
            <button onClick={()=>onDelete(p)} style={{background:'rgba(255,255,255,.92)',border:'none',borderRadius:8,width:30,height:30,cursor:'pointer',fontSize:15}}>🗑️</button>
          </div>
        )}
      </div>
      <div style={{padding:'12px 14px'}}>
        <div style={{fontSize:12,color:C.gray,marginBottom:2}}>{typeIcon(p.type)} {p.type}</div>
        <div style={{fontWeight:700,fontSize:15,color:C.navy,marginBottom:4,lineHeight:1.3}}>{p.title}</div>
        <div style={{fontSize:12,color:C.gray,marginBottom:8}}>📍 {p.neighborhood}, {p.city}</div>
        <div style={{display:'flex',gap:10,fontSize:12,flexWrap:'wrap'}}>
          {p.price    &&<span style={{fontWeight:700,color:C.orange}}>💰 R$ {Number(p.price).toLocaleString('pt-BR')}</span>}
          {p.area     &&<span style={{color:C.navy}}>📐 {p.area}m²</span>}
          {p.bedrooms &&<span style={{color:C.navy}}>🛏️ {p.bedrooms} qts</span>}
          {p.bathrooms&&<span style={{color:C.navy}}>🚿 {p.bathrooms} ban</span>}
        </div>
      </div>
    </div>
  );
}

// ── Detail Modal ───────────────────────────────────────────
function Detail({ p, onClose }) {
  if (!p) return null;
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.65)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={onClose}>
      <div style={{background:C.white,borderRadius:20,maxWidth:560,width:'100%',maxHeight:'90vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
        <div style={{position:'relative',borderRadius:'20px 20px 0 0',overflow:'hidden'}}>
          <Carousel photos={p.photos||[]} height={260}/>
          <button onClick={onClose} style={{position:'absolute',top:12,right:12,background:'rgba(0,0,0,.5)',color:'#fff',border:'none',borderRadius:'50%',width:32,height:32,cursor:'pointer',fontSize:18}}>×</button>
          <div style={{position:'absolute',top:12,left:12}}><Badge s={p.status}/></div>
        </div>
        <div style={{padding:'20px 24px 28px'}}>
          <div style={{fontSize:13,color:C.gray}}>{typeIcon(p.type)} {p.type}</div>
          <div style={{fontSize:22,fontWeight:800,color:C.navy,margin:'4px 0 6px'}}>{p.title}</div>
          <div style={{fontSize:13,color:C.gray,marginBottom:18}}>📍 {p.neighborhood}, {p.city}{p.address?` — ${p.address}`:''}</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:18}}>
            {[['Valor',p.price?`R$ ${Number(p.price).toLocaleString('pt-BR')}`:null,C.orange],['Área',p.area?`${p.area} m²`:null,C.navy],['Quartos',p.bedrooms,C.navy],['Banheiros',p.bathrooms,C.navy]]
              .map(([lbl,val,clr])=>val?(
                <div key={lbl} style={{background:C.cream,borderRadius:10,padding:'10px 14px'}}>
                  <div style={{fontSize:11,color:C.gray}}>{lbl}</div>
                  <div style={{fontWeight:700,color:clr,fontSize:15}}>{val}</div>
                </div>
              ):null)}
          </div>
          {p.description&&<div style={{marginBottom:14}}><div style={{fontWeight:700,color:C.navy,marginBottom:6}}>Descrição</div><div style={{fontSize:14,color:'#444',lineHeight:1.7}}>{p.description}</div></div>}
          {p.extras&&<div><div style={{fontWeight:700,color:C.navy,marginBottom:6}}>Diferenciais</div><div style={{fontSize:14,color:'#444',lineHeight:1.7}}>{p.extras}</div></div>}
        </div>
      </div>
    </div>
  );
}

// ── Property Form ──────────────────────────────────────────
function PropForm({ initial, onSave, onCancel }) {
  const blank = {title:'',type:'Casa',status:'Disponível',city:'',neighborhood:'',address:'',price:'',area:'',bedrooms:'',bathrooms:'',description:'',extras:'',photos:[]};
  const [form,setForm]     = useState(initial ? {...initial} : blank);
  const [newFiles,setNewFiles] = useState([]);
  const [saving,setSaving] = useState(false);
  const fileRef = useRef();
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  function addFiles(files) {
    const arr = Array.from(files);
    setNewFiles(f=>[...f,...arr]);
    arr.forEach(file=>{
      const reader = new FileReader();
      reader.onload = e => setForm(f=>({...f,photos:[...f.photos,e.target.result]}));
      reader.readAsDataURL(file);
    });
  }

  function removePhoto(idx) {
    setForm(f=>({...f,photos:f.photos.filter((_,i)=>i!==idx)}));
    const existingCount = (initial?.photos||[]).length;
    if (idx >= existingCount) setNewFiles(f=>f.filter((_,i)=>i!==(idx-existingCount)));
  }

  async function handleSave() {
    if (!form.title||!form.city||!form.neighborhood) return alert('Preencha título, cidade e bairro.');
    setSaving(true);
    try {
      const propId = await saveProperty({...form, id:initial?.id});
      // Upload new photos and get URLs
      const uploadedUrls = await Promise.all(newFiles.map(file=>uploadPhoto(propId,file)));
      // Keep existing remote URLs + new uploads
      const existingUrls = (form.photos||[]).filter(u=>u.startsWith('http'));
      const allPhotos = [...existingUrls,...uploadedUrls];
      // Save final photo array to DB
      await supabase.from('imoveis').update({photos:allPhotos}).eq('id',propId);
      onSave();
    } catch(e) { alert('Erro ao salvar: '+e.message); }
    setSaving(false);
  }

  const F = (lbl,key,type='text',ph='') => (
    <div style={{marginBottom:12}}>
      <label style={{fontSize:12,fontWeight:600,color:C.navy,display:'block',marginBottom:4}}>{lbl}</label>
      <input type={type} value={form[key]} onChange={e=>set(key,e.target.value)} placeholder={ph}
        style={{width:'100%',border:`1px solid ${C.border}`,borderRadius:8,padding:'9px 12px',fontSize:14,boxSizing:'border-box',outline:'none',fontFamily:'inherit'}}/>
    </div>
  );
  const S = (lbl,key,opts) => (
    <div style={{marginBottom:12}}>
      <label style={{fontSize:12,fontWeight:600,color:C.navy,display:'block',marginBottom:4}}>{lbl}</label>
      <select value={form[key]} onChange={e=>set(key,e.target.value)}
        style={{width:'100%',border:`1px solid ${C.border}`,borderRadius:8,padding:'9px 12px',fontSize:14,boxSizing:'border-box',outline:'none',background:C.white,fontFamily:'inherit'}}>
        {opts.map(o=><option key={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div style={{background:C.white,borderRadius:16,padding:24,maxWidth:540,margin:'0 auto'}}>
      <div style={{fontWeight:800,fontSize:18,color:C.navy,marginBottom:20}}>{initial?'Editar Imóvel':'Novo Imóvel'}</div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
        <div style={{gridColumn:'1/-1'}}>{F('Título *','title','text','Ex: Casa 3 quartos com piscina')}</div>
        {S('Tipo *','type',PROPERTY_TYPES)}{S('Status','status',STATUS_OPTIONS)}
        {F('Cidade *','city','text','Ex: São Paulo')}{F('Bairro *','neighborhood','text','Ex: Moema')}
        <div style={{gridColumn:'1/-1'}}>{F('Endereço','address','text','Rua, número (opcional)')}</div>
        {F('Valor (R$)','price','number','Ex: 450000')}{F('Área (m²)','area','number','Ex: 120')}
        {F('Quartos','bedrooms','number')}{F('Banheiros','bathrooms','number')}
      </div>
      <div style={{marginBottom:12}}>
        <label style={{fontSize:12,fontWeight:600,color:C.navy,display:'block',marginBottom:4}}>Descrição</label>
        <textarea value={form.description} onChange={e=>set('description',e.target.value)} rows={3} placeholder='Descreva o imóvel...'
          style={{width:'100%',border:`1px solid ${C.border}`,borderRadius:8,padding:'9px 12px',fontSize:14,boxSizing:'border-box',resize:'vertical',outline:'none',fontFamily:'inherit'}}/>
      </div>
      <div style={{marginBottom:18}}>
        <label style={{fontSize:12,fontWeight:600,color:C.navy,display:'block',marginBottom:4}}>Diferenciais</label>
        <textarea value={form.extras} onChange={e=>set('extras',e.target.value)} rows={2} placeholder='Piscina, churrasqueira, garagem...'
          style={{width:'100%',border:`1px solid ${C.border}`,borderRadius:8,padding:'9px 12px',fontSize:14,boxSizing:'border-box',resize:'vertical',outline:'none',fontFamily:'inherit'}}/>
      </div>
      <div style={{marginBottom:20}}>
        <label style={{fontSize:12,fontWeight:600,color:C.navy,display:'block',marginBottom:8}}>📷 Fotos</label>
        <div style={{display:'flex',flexWrap:'wrap',gap:8,marginBottom:8}}>
          {form.photos?.map((src,i)=>(
            <div key={i} style={{position:'relative',width:72,height:72}}>
              <img src={src} alt='' style={{width:72,height:72,objectFit:'cover',borderRadius:8,border:`1px solid ${C.border}`}}/>
              <button onClick={()=>removePhoto(i)} style={{position:'absolute',top:-6,right:-6,background:C.red,color:'#fff',border:'none',borderRadius:'50%',width:20,height:20,cursor:'pointer',fontSize:12,display:'flex',alignItems:'center',justifyContent:'center'}}>×</button>
            </div>
          ))}
          <button onClick={()=>fileRef.current.click()} style={{width:72,height:72,border:`2px dashed ${C.border}`,borderRadius:8,background:C.cream,cursor:'pointer',fontSize:24,color:C.gray}}>+</button>
        </div>
        <input ref={fileRef} type='file' accept='image/*' multiple style={{display:'none'}} onChange={e=>addFiles(e.target.files)}/>
        <div style={{fontSize:11,color:C.gray}}>A primeira foto será a capa do imóvel.</div>
      </div>
      <div style={{display:'flex',gap:10}}>
        <button onClick={onCancel} style={{flex:1,padding:11,border:`1px solid ${C.border}`,borderRadius:10,cursor:'pointer',background:C.white,fontFamily:'inherit',fontSize:14}}>Cancelar</button>
        <button onClick={handleSave} disabled={saving}
          style={{flex:2,padding:11,border:'none',borderRadius:10,cursor:'pointer',background:saving?C.gray:C.navy,color:'#fff',fontFamily:'inherit',fontSize:14,fontWeight:700}}>
          {saving?'Salvando...':'✅ Salvar Imóvel'}
        </button>
      </div>
    </div>
  );
}

// ── Broker Panel ───────────────────────────────────────────
function BrokerPanel({ properties, onLogout }) {
  const [query,setQuery]           = useState('');
  const [filterType,setFilterType] = useState('Todos');
  const [filterStatus,setFilterStatus] = useState('Todos');
  const [selected,setSelected]     = useState(null);
  const [aiResult,setAiResult]     = useState(null);
  const [loading,setLoading]       = useState(false);
  const [chatHistory,setChatHistory] = useState([]);

  const available = properties.filter(p=>p.status==='Disponível');

  const filtered = properties.filter(p=>{
    const q = query.toLowerCase();
    const matchSearch = !q || [p.title,p.neighborhood,p.city,p.type,p.description,p.extras].join(' ').toLowerCase().includes(q);
    const matchType   = filterType==='Todos' || p.type===filterType;
    const matchStatus = filterStatus==='Todos' || p.status===filterStatus;
    return matchSearch && matchType && matchStatus;
  });

  const highlighted = aiResult?.ids?.length
    ? properties.filter(p=>aiResult.ids.includes(String(p.id)))
    : null;

  async function aiSearch() {
    if (!query.trim()||loading) return;
    setLoading(true); setAiResult(null);

    const catalog = properties.length===0
      ? 'Nenhum imóvel cadastrado.'
      : properties.map(({photos,...p})=>`ID:${p.id}|${p.type}|${p.title}|${p.neighborhood},${p.city}|${p.status}|R$${p.price||'-'}|${p.area||'-'}m²|${p.bedrooms||'-'}qts|${p.bathrooms||'-'}ban|${p.extras||''}|${p.description||''}`).join('\n');

    const systemPrompt = `Você é assistente de portfólio imobiliário. Responda APENAS com JSON válido, sem texto extra, sem markdown. Formato: {"text":"resposta amigável em português","ids":["id1","id2"]} — ids são os IDs dos imóveis mais relevantes (máx 6). Se não houver compatíveis, ids=[].
PORTFÓLIO:
${catalog}`;

    const newHistory = [...chatHistory,{role:'user',content:query}];
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages',{
        method:'POST',
        headers:{'Content-Type':'application/json','x-api-key':ANTHROPIC_KEY,'anthropic-version':'2023-06-01'},
        body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:1024,system:systemPrompt,messages:newHistory.slice(-8)})
      });
      const data = await res.json();
      const raw  = data.content?.map(b=>b.text||'').join('')||'';
      let parsed = {text:'Não encontrei resultados.',ids:[]};
      try { parsed = JSON.parse(raw.replace(/```json|```/g,'').trim()); } catch { parsed={text:raw,ids:[]}; }
      setAiResult(parsed);
      setChatHistory([...newHistory,{role:'assistant',content:raw}]);
    } catch { setAiResult({text:'Erro de conexão. Tente novamente.',ids:[]}); }
    setLoading(false);
  }

  function clearSearch() { setQuery(''); setAiResult(null); setChatHistory([]); }

  return (
    <div style={{minHeight:'100vh',background:C.bg,fontFamily:"'Segoe UI',sans-serif"}}>
      {/* Header */}
      <div style={{background:`linear-gradient(135deg,${C.navy} 0%,#2E5C8A 100%)`,color:'#fff',padding:'18px 20px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
          <div>
            <div style={{fontWeight:800,fontSize:20}}>🏗️ Portfólio de Imóveis</div>
            <div style={{fontSize:12,opacity:.75,marginTop:2}}>{available.length} disponível(is) · {properties.length} total</div>
          </div>
          <button onClick={onLogout} style={{background:'rgba(255,255,255,.15)',border:'none',color:'#fff',borderRadius:8,padding:'7px 14px',cursor:'pointer',fontSize:13}}>🚪 Sair</button>
        </div>
        {/* Search */}
        <div style={{display:'flex',gap:8}}>
          <div style={{flex:1,position:'relative'}}>
            <input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&aiSearch()}
              placeholder='🔍 Ex: casa 3 quartos perto do centro até 500 mil...'
              style={{width:'100%',border:'none',borderRadius:12,padding:'12px 44px 12px 16px',fontSize:14,outline:'none',boxSizing:'border-box',fontFamily:'inherit',background:'rgba(255,255,255,.95)'}}/>
            {query&&<button onClick={clearSearch} style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',cursor:'pointer',fontSize:18,color:C.gray}}>×</button>}
          </div>
          <button onClick={aiSearch} disabled={!query.trim()||loading}
            style={{background:query.trim()&&!loading?C.orange:'rgba(255,255,255,.3)',color:'#fff',border:'none',borderRadius:12,padding:'0 18px',cursor:'pointer',fontWeight:700,fontSize:14,whiteSpace:'nowrap',transition:'background .2s'}}>
            {loading?'⏳ Buscando...':'🤖 Buscar IA'}
          </button>
        </div>
      </div>

      <div style={{padding:'16px 20px',maxWidth:1100,margin:'0 auto'}}>
        {/* AI Result */}
        {aiResult&&(
          <div style={{background:C.white,borderRadius:14,padding:'14px 18px',marginBottom:20,border:`1px solid ${C.border}`,boxShadow:'0 2px 12px rgba(27,58,92,.07)'}}>
            <div style={{display:'flex',alignItems:'flex-start',gap:10}}>
              <div style={{fontSize:24,flexShrink:0}}>🤖</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,color:C.navy,marginBottom:4,fontSize:14}}>Assistente IA</div>
                <div style={{fontSize:14,color:'#444',lineHeight:1.6}}>{aiResult.text}</div>
              </div>
              <button onClick={clearSearch} style={{background:'none',border:'none',cursor:'pointer',fontSize:20,color:C.gray}}>×</button>
            </div>
          </div>
        )}

        {/* AI highlighted cards */}
        {highlighted?.length>0&&(
          <div style={{marginBottom:24}}>
            <div style={{marginBottom:12}}>
              <span style={{background:C.orange,color:'#fff',borderRadius:20,padding:'4px 14px',fontSize:12,fontWeight:700}}>✨ Sugestões da IA</span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(270px,1fr))',gap:16}}>
              {highlighted.map(p=><Card key={p.id} p={p} onClick={setSelected} isAdmin={false} onEdit={()=>{}} onDelete={()=>{}}/>)}
            </div>
            <div style={{borderTop:`1px solid ${C.border}`,margin:'24px 0 16px'}}/>
          </div>
        )}

        {/* Filters */}
        <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
          <span style={{fontSize:13,color:C.gray,fontWeight:600}}>Filtrar:</span>
          {['Todos',...PROPERTY_TYPES].map(t=>(
            <button key={t} onClick={()=>setFilterType(t)}
              style={{padding:'6px 14px',borderRadius:20,border:`1px solid ${filterType===t?C.navy:C.border}`,background:filterType===t?C.navy:C.white,color:filterType===t?'#fff':C.gray,cursor:'pointer',fontSize:13,fontFamily:'inherit',fontWeight:filterType===t?700:400}}>
              {t==='Todos'?'Todos os tipos':t}
            </button>
          ))}
          <div style={{marginLeft:'auto'}}>
            <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}
              style={{border:`1px solid ${C.border}`,borderRadius:20,padding:'6px 14px',fontSize:13,outline:'none',background:C.white,fontFamily:'inherit',color:C.navy}}>
              <option value='Todos'>Todos os status</option>
              {STATUS_OPTIONS.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div style={{fontSize:13,color:C.gray,marginBottom:14}}>{filtered.length} imóvel(is) encontrado(s)</div>

        {filtered.length===0
          ? <div style={{textAlign:'center',padding:'60px 20px',color:C.gray}}>
              <div style={{fontSize:48,marginBottom:12}}>🔍</div>
              <div style={{fontWeight:700}}>Nenhum imóvel encontrado</div>
            </div>
          : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(270px,1fr))',gap:16}}>
              {filtered.map(p=><Card key={p.id} p={p} onClick={setSelected} isAdmin={false} onEdit={()=>{}} onDelete={()=>{}}/>)}
            </div>
        }
      </div>
      {selected&&<Detail p={selected} onClose={()=>setSelected(null)}/>}
    </div>
  );
}

// ── Admin Panel ────────────────────────────────────────────
function AdminPanel({ properties, reload, onLogout }) {
  const [view,setView]         = useState('list');
  const [editing,setEditing]   = useState(null);
  const [selected,setSelected] = useState(null);
  const [search,setSearch]     = useState('');

  async function handleDelete(p) {
    if (!window.confirm(`Excluir "${p.title}"?`)) return;
    try { await deleteProperty(p.id); await reload(); }
    catch(e) { alert('Erro: '+e.message); }
  }

  const filtered = properties.filter(p=>
    !search || [p.title,p.neighborhood,p.city,p.type].join(' ').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{minHeight:'100vh',background:C.bg,fontFamily:"'Segoe UI',sans-serif"}}>
      <div style={{background:`linear-gradient(135deg,${C.navy} 0%,#2E5C8A 100%)`,color:'#fff',padding:'18px 20px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div>
          <div style={{fontWeight:800,fontSize:20}}>⚙️ Painel Admin</div>
          <div style={{fontSize:12,opacity:.75,marginTop:2}}>{properties.length} imóvel(is) cadastrado(s)</div>
        </div>
        <button onClick={onLogout} style={{background:'rgba(255,255,255,.15)',border:'none',color:'#fff',borderRadius:8,padding:'7px 14px',cursor:'pointer',fontSize:13}}>🚪 Sair</button>
      </div>

      {view==='list'&&(
        <div style={{padding:20,maxWidth:1100,margin:'0 auto'}}>
          <div style={{display:'flex',gap:10,marginBottom:20}}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder='🔍 Buscar imóvel...'
              style={{flex:1,border:`1px solid ${C.border}`,borderRadius:10,padding:'10px 14px',fontSize:14,outline:'none',fontFamily:'inherit'}}/>
            <button onClick={()=>{setEditing(null);setView('form')}}
              style={{background:C.orange,color:'#fff',border:'none',borderRadius:10,padding:'10px 20px',cursor:'pointer',fontWeight:700,fontSize:14,whiteSpace:'nowrap'}}>
              ➕ Novo Imóvel
            </button>
          </div>
          {filtered.length===0
            ? <div style={{textAlign:'center',padding:'60px 20px',color:C.gray}}>
                <div style={{fontSize:48,marginBottom:12}}>🏗️</div>
                <div style={{fontWeight:700,marginBottom:8}}>Nenhum imóvel cadastrado</div>
                <div style={{fontSize:14}}>Clique em "+ Novo Imóvel" para começar</div>
              </div>
            : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(270px,1fr))',gap:16}}>
                {filtered.map(p=><Card key={p.id} p={p} isAdmin onClick={setSelected} onEdit={p=>{setEditing(p);setView('form')}} onDelete={handleDelete}/>)}
              </div>
          }
        </div>
      )}

      {view==='form'&&(
        <div style={{padding:20}}>
          <PropForm initial={editing} onSave={async()=>{await reload();setView('list');setEditing(null);}} onCancel={()=>{setView('list');setEditing(null);}}/>
        </div>
      )}

      {selected&&<Detail p={selected} onClose={()=>setSelected(null)}/>}
    </div>
  );
}

// ── Login ──────────────────────────────────────────────────
function Login({ onLogin }) {
  const [role,setRole] = useState(null);
  const [pwd,setPwd]   = useState('');
  const [err,setErr]   = useState('');

  function tryLogin() {
    if (role==='admin') { if (pwd===ADMIN_PASSWORD) onLogin('admin'); else setErr('Senha incorreta.'); }
    else onLogin('broker');
  }

  return (
    <div style={{minHeight:'100vh',background:`linear-gradient(135deg,${C.navy} 0%,#2E5C8A 100%)`,display:'flex',alignItems:'center',justifyContent:'center',padding:20,fontFamily:"'Segoe UI',sans-serif"}}>
      <div style={{background:C.white,borderRadius:22,padding:'36px 32px',maxWidth:380,width:'100%',boxShadow:'0 24px 60px rgba(0,0,0,.25)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:52,marginBottom:10}}>🏗️</div>
          <div style={{fontWeight:800,fontSize:22,color:C.navy}}>Sistema de Imóveis</div>
          <div style={{fontSize:13,color:C.gray,marginTop:4}}>Selecione seu perfil de acesso</div>
        </div>

        {!role?(
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            <button onClick={()=>setRole('admin')} style={{padding:18,border:`2px solid ${C.navy}`,borderRadius:14,background:'#EEF3FA',cursor:'pointer',textAlign:'left',fontFamily:'inherit'}}
              onMouseOver={e=>e.currentTarget.style.background='#DCE7F5'} onMouseOut={e=>e.currentTarget.style.background='#EEF3FA'}>
              <div style={{fontWeight:700,color:C.navy,fontSize:16}}>⚙️ Administrador</div>
              <div style={{fontSize:12,color:C.gray,marginTop:3}}>Cadastrar e gerenciar imóveis</div>
            </button>
            <button onClick={()=>setRole('broker')} style={{padding:18,border:`2px solid ${C.orange}`,borderRadius:14,background:'#FEF3E2',cursor:'pointer',textAlign:'left',fontFamily:'inherit'}}
              onMouseOver={e=>e.currentTarget.style.background='#FDE8C8'} onMouseOut={e=>e.currentTarget.style.background='#FEF3E2'}>
              <div style={{fontWeight:700,color:C.orange,fontSize:16}}>👷 Corretor</div>
              <div style={{fontSize:12,color:C.gray,marginTop:3}}>Buscar imóveis com IA e catálogo completo</div>
            </button>
          </div>
        ):role==='admin'?(
          <div>
            <button onClick={()=>{setRole(null);setErr('');setPwd('');}} style={{background:'none',border:'none',color:C.gray,cursor:'pointer',marginBottom:16,fontSize:14}}>← Voltar</button>
            <div style={{fontWeight:700,color:C.navy,marginBottom:10}}>🔒 Senha do Administrador</div>
            <input type='password' value={pwd} onChange={e=>{setPwd(e.target.value);setErr('');}} onKeyDown={e=>e.key==='Enter'&&tryLogin()} placeholder='Digite a senha...' autoFocus
              style={{width:'100%',border:`1px solid ${err?C.red:C.border}`,borderRadius:10,padding:'11px 14px',fontSize:15,outline:'none',boxSizing:'border-box',fontFamily:'inherit'}}/>
            {err&&<div style={{color:C.red,fontSize:12,marginTop:6}}>{err}</div>}
            <button onClick={tryLogin} style={{width:'100%',marginTop:14,padding:12,background:C.navy,color:'#fff',border:'none',borderRadius:10,cursor:'pointer',fontWeight:700,fontSize:15,fontFamily:'inherit'}}>Entrar</button>
          </div>
        ):(
          <div>
            <button onClick={()=>setRole(null)} style={{background:'none',border:'none',color:C.gray,cursor:'pointer',marginBottom:16,fontSize:14}}>← Voltar</button>
            <div style={{textAlign:'center',padding:'16px 0 24px'}}>
              <div style={{fontSize:40,marginBottom:8}}>👷</div>
              <div style={{fontWeight:700,color:C.navy,marginBottom:4}}>Acesso de Corretor</div>
              <div style={{fontSize:13,color:C.gray,marginBottom:20}}>Sem senha necessária</div>
              <button onClick={tryLogin} style={{width:'100%',padding:12,background:C.orange,color:'#fff',border:'none',borderRadius:10,cursor:'pointer',fontWeight:700,fontSize:15,fontFamily:'inherit'}}>Entrar como Corretor</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── App Root ───────────────────────────────────────────────
export default function App() {
  const [role,setRole]             = useState(null);
  const [properties,setProperties] = useState([]);
  const [loaded,setLoaded]         = useState(false);

  async function reload() {
    const data = await loadProperties();
    setProperties(data);
  }

  useEffect(()=>{ reload().then(()=>setLoaded(true)); },[]);

  // Realtime: quando qualquer usuário salvar, todos recebem atualização
  useEffect(()=>{
    const channel = supabase
      .channel('imoveis-realtime')
      .on('postgres_changes',{event:'*',schema:'public',table:'imoveis'},()=>reload())
      .subscribe();
    return ()=>supabase.removeChannel(channel);
  },[]);

  if (!loaded) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'sans-serif',color:C.navy}}>
      <div style={{textAlign:'center'}}><div style={{fontSize:48,marginBottom:12}}>🏗️</div><div>Carregando...</div></div>
    </div>
  );

  if (!role) return <Login onLogin={setRole}/>;
  if (role==='admin') return <AdminPanel properties={properties} reload={reload} onLogout={()=>setRole(null)}/>;
  return <BrokerPanel properties={properties} onLogout={()=>setRole(null)}/>;
}
