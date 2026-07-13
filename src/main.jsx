import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Search, RotateCcw, Building2, FileCheck2, AlertTriangle, Clock3, Send, XCircle, ChevronRight, MapPinned, FileText, Users, BarChart3 } from 'lucide-react';
import data from './data.json';
import reportRows from './report.json';
import './styles.css';

const STATUS_META = {
  'REGULAR': { label: 'Regular', icon: FileCheck2, className: 'regular' },
  'ENTREGUE': { label: 'Entregue', icon: Send, className: 'entregue' },
  'EM ANÁLISE': { label: 'Em análise', icon: Clock3, className: 'analise' },
  'PENDÊNCIA': { label: 'Com pendência', icon: AlertTriangle, className: 'pendencia' },
  'NÃO ENVIOU': { label: 'Não enviou', icon: XCircle, className: 'nao-enviou' }
};

const RDS = ['AC','AM','AS','MN','MS','RMR','S.A','SC','SI','SM','SP','SSF'];
const YEARS = [2018,2019,2020,2021,2022,2023,2024,2025];
const PERIODS = ['1º Quadrimestre','2º Quadrimestre','3º Quadrimestre','Anual'];

function normalize(value='') {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function parseReport(rows) {
  const summary = rows.slice(2,10).filter(r => r[0]).map(r => ({
    status: String(r[0]).trim(),
    quantity: typeof r[1] === 'number' ? r[1] : null,
    situation: r[2] ? String(r[2]).trim() : '',
    nextAction: r[3] ? String(r[3]).trim() : ''
  }));

  const notes = [];
  let current = null;
  rows.slice(12).forEach(row => {
    const value = row[0];
    if (!value || typeof value !== 'string') return;
    const text = value.trim();
    if (!text) return;
    if (text.toLowerCase().startsWith('considerações')) {
      current = { title: text.replace(/^Considerações\s*-?\s*/i, ''), items: [] };
      notes.push(current);
    } else if (/^\d+\)/.test(text) || text.startsWith('Nesta etapa')) {
      if (!current) {
        current = { title: 'Observações gerais', items: [] };
        notes.push(current);
      }
      current.items.push(text);
    }
  });
  return { summary, notes };
}

function Select({label, value, onChange, children}) {
  return <label className="filter-field"><span>{label}</span><select value={value} onChange={e=>onChange(e.target.value)}>{children}</select></label>
}

function App() {
  const [filters, setFilters] = useState({ ano:'', modelo:'', periodo:'', rd:'', busca:'' });
  const [selectedStatus, setSelectedStatus] = useState('');
  const [tab, setTab] = useState('dashboard');
  const [page, setPage] = useState(1);
  const pageSize = 18;
  const report = useMemo(() => parseReport(reportRows), []);

  const update = (key, value) => { setFilters(f => ({...f,[key]:value})); setPage(1); };
  const reset = () => { setFilters({ano:'',modelo:'',periodo:'',rd:'',busca:''}); setSelectedStatus(''); setPage(1); };

  const baseFiltered = useMemo(() => data.filter(item => {
    if (filters.ano && String(item.ano) !== filters.ano) return false;
    if (filters.modelo && item.modelo !== filters.modelo) return false;
    if (filters.periodo && item.periodo !== filters.periodo) return false;
    if (filters.rd && item.rd !== filters.rd) return false;
    if (filters.busca && !normalize(item.municipio).includes(normalize(filters.busca))) return false;
    return true;
  }), [filters]);

  const displayed = useMemo(() => selectedStatus ? baseFiltered.filter(i => i.status === selectedStatus) : baseFiltered, [baseFiltered, selectedStatus]);
  const counts = useMemo(() => Object.keys(STATUS_META).reduce((acc,status) => {
    acc[status] = baseFiltered.filter(i=>i.status===status).length;
    return acc;
  },{}), [baseFiltered]);

  const municipalities = useMemo(() => new Set(displayed.map(i=>i.municipio)).size, [displayed]);
  const totalPages = Math.max(1, Math.ceil(displayed.length/pageSize));
  const paged = displayed.slice((page-1)*pageSize, page*pageSize);

  const yearStats = useMemo(() => YEARS.map(year => {
    const rows = baseFiltered.filter(i => i.ano === year);
    return {year,total:rows.length, pending:rows.filter(i=>['PENDÊNCIA','NÃO ENVIOU'].includes(i.status)).length};
  }).filter(x=>x.total), [baseFiltered]);
  const maxYear = Math.max(...yearStats.map(x=>x.total),1);

  return <div className="app-shell">
    <header className="hero">
      <div className="hero-inner">
        <div className="brand-mark"><Building2 size={31}/></div>
        <div>
          <span className="eyebrow">FEAS-PE · acompanhamento interno</span>
          <h1>Panorama Geral das Prestações de Contas dos Municípios ao FEAS</h1>
          <p>Painel de acompanhamento interno das prestações de contas ao FEAS-PE. Utilize os indicadores de status para visualizar a relação de municípios correspondente ao filtro selecionado, facilitando o monitoramento e a gestão das pendências.</p>
        </div>
      </div>
    </header>

    <main className="container">
      <nav className="tabs">
        <button className={tab==='dashboard'?'active':''} onClick={()=>setTab('dashboard')}><BarChart3 size={18}/> Visão geral</button>
        <button className={tab==='relatorio'?'active':''} onClick={()=>setTab('relatorio')}><FileText size={18}/> Relatório gerencial</button>
      </nav>

      <section className="filter-card">
        <div className="filter-grid">
          <Select label="Ano" value={filters.ano} onChange={v=>update('ano',v)}><option value="">Todos os anos</option>{YEARS.map(y=><option key={y}>{y}</option>)}</Select>
          <Select label="Modelo" value={filters.modelo} onChange={v=>update('modelo',v)}><option value="">Todos os modelos</option><option>Anual</option><option>Quadrimestral</option></Select>
          <Select label="Período" value={filters.periodo} onChange={v=>update('periodo',v)}><option value="">Todos os períodos</option>{PERIODS.map(p=><option key={p}>{p}</option>)}</Select>
          <Select label="Região de Desenvolvimento" value={filters.rd} onChange={v=>update('rd',v)}><option value="">Todas as RDs</option>{RDS.map(rd=><option key={rd}>{rd}</option>)}</Select>
          <label className="filter-field search-field"><span>Buscar município</span><div><Search size={18}/><input value={filters.busca} onChange={e=>update('busca',e.target.value)} placeholder="Digite o nome do município" /></div></label>
          <button className="reset-btn" onClick={reset}><RotateCcw size={17}/> Limpar filtros</button>
        </div>
      </section>

      {tab === 'dashboard' ? <>
        <section className="kpi-grid">
          <article className="overview-kpi"><div className="kpi-icon"><Users/></div><div><span>Registros filtrados</span><strong>{baseFiltered.length.toLocaleString('pt-BR')}</strong><small>{new Set(baseFiltered.map(i=>i.municipio)).size} municípios</small></div></article>
          {Object.entries(STATUS_META).map(([status,meta]) => {
            const Icon = meta.icon;
            return <button key={status} className={`status-card ${meta.className} ${selectedStatus===status?'selected':''}`} onClick={()=>{setSelectedStatus(s=>s===status?'':status);setPage(1)}}>
              <div className="status-top"><Icon size={22}/><ChevronRight size={17}/></div><strong>{counts[status]||0}</strong><span>{meta.label}</span><small>{baseFiltered.length ? ((counts[status]||0)/baseFiltered.length*100).toFixed(1) : '0.0'}% do filtro</small>
            </button>
          })}
        </section>

        <section className="content-grid">
          <article className="panel chart-panel">
            <div className="panel-heading"><div><span className="section-label">Distribuição temporal</span><h2>Registros por ano</h2></div><span className="model-note">Quadrimestral até 2023 · Anual a partir de 2024</span></div>
            <div className="year-chart">
              {yearStats.map(item => <div className="year-row" key={item.year}><span>{item.year}</span><div className="bar-track"><div className="bar-total" style={{width:`${item.total/maxYear*100}%`}}></div><div className="bar-pending" style={{width:`${item.pending/maxYear*100}%`}}></div></div><strong>{item.total}</strong></div>)}
            </div>
            <div className="legend"><span><i className="legend-total"></i>Total</span><span><i className="legend-pending"></i>Pendência / não envio</span></div>
          </article>
          <article className="panel summary-panel">
            <div className="panel-heading"><div><span className="section-label">Leitura rápida</span><h2>Situação do recorte</h2></div></div>
            <div className="summary-list">
              <div><span>Modelo predominante</span><strong>{baseFiltered.filter(i=>i.modelo==='Quadrimestral').length >= baseFiltered.filter(i=>i.modelo==='Anual').length ? 'Quadrimestral' : 'Anual'}</strong></div>
              <div><span>RDs no recorte</span><strong>{new Set(baseFiltered.map(i=>i.rd)).size}</strong></div>
              <div><span>Municípios com pendência</span><strong>{new Set(baseFiltered.filter(i=>['PENDÊNCIA','NÃO ENVIOU'].includes(i.status)).map(i=>i.municipio)).size}</strong></div>
              <div><span>Status selecionado</span><strong>{selectedStatus ? STATUS_META[selectedStatus].label : 'Todos'}</strong></div>
            </div>
          </article>
        </section>

        <section className="panel table-panel">
          <div className="panel-heading table-title"><div><span className="section-label">Relação detalhada</span><h2>{selectedStatus ? `Municípios — ${STATUS_META[selectedStatus].label}` : 'Todos os registros'}</h2><p>{displayed.length.toLocaleString('pt-BR')} registros · {municipalities} municípios distintos</p></div>{selectedStatus&&<button className="clear-status" onClick={()=>setSelectedStatus('')}>Remover filtro de status</button>}</div>
          <div className="table-wrap"><table><thead><tr><th>Município</th><th>RD</th><th>Ano</th><th>Modelo</th><th>Período</th><th>Status</th><th>Nº Termo</th><th>CNPJ</th></tr></thead><tbody>{paged.map((item,idx)=><tr key={`${item.municipio}-${item.ano}-${item.periodo}-${idx}`}><td><strong>{item.municipio}</strong></td><td>{item.rd}</td><td>{item.ano}</td><td>{item.modelo}</td><td>{item.periodo}</td><td><span className={`status-pill ${STATUS_META[item.status]?.className||''}`}>{STATUS_META[item.status]?.label||item.status}</span></td><td>{item.termo}</td><td>{item.cnpj}</td></tr>)}</tbody></table>{!paged.length&&<div className="empty-state"><MapPinned size={32}/><strong>Nenhum registro encontrado</strong><span>Revise os filtros selecionados.</span></div>}</div>
          <div className="pagination"><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>Página {page} de {totalPages}</span><button disabled={page===totalPages} onClick={()=>setPage(p=>p+1)}>Próxima</button></div>
        </section>
      </> : <section className="report-layout">
        <article className="panel report-intro"><span className="section-label">Prestação de contas 2024</span><h2>Síntese gerencial e encaminhamentos</h2><p>Organização textual das informações registradas na aba “Relatório” da planilha, com foco na situação encontrada, providências adotadas e próximas ações.</p></article>
        <div className="report-summary-grid">{report.summary.map((item,index)=><article className="report-status-card" key={index}><div className="report-number">{item.quantity ?? '—'}</div><div><h3>{item.status}</h3>{item.situation&&<p><b>Situação:</b> {item.situation}</p>}{item.nextAction&&<p><b>Próxima ação:</b> {item.nextAction}</p>}</div></article>)}</div>
        <div className="report-notes">{report.notes.map((section,index)=><article className="panel note-section" key={index}><div className="note-number">{String(index+1).padStart(2,'0')}</div><div><h2>{section.title}</h2>{section.items.map((text,i)=><p key={i}>{text.replace(/^\d+\)\s*/, '')}</p>)}</div></article>)}</div>
      </section>}
    </main>
    <footer>Fonte: planilha “Prestação de Contas - FEAS.xlsx” · Painel interno FEAS-PE</footer>
  </div>
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
