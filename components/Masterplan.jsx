'use client';

import React, { useState, useMemo, useRef, useEffect, Fragment, useCallback, useTransition } from 'react';
import {
  ChevronRight, ChevronDown, Plus, Trash2, Layers, Search, Calendar, Filter, X, Users, Check,
  GripVertical, Info, MessageSquare, MessageCircle, Pencil, PlusCircle, CloudLightning, Copy,
  Loader2, RefreshCw, SlidersHorizontal, Maximize2, Minimize2,
} from 'lucide-react';
import { useT } from '@/components/I18nProvider';
import SheetTabs, { nextSheetId } from '@/components/SheetTabs';

// Antrian simpan: request PUT selalu berurutan agar tidak saling menimpa
let saveChain = Promise.resolve();

// ID standar: bilangan bulat berurutan 1-9999 (maks+1; jika sudah 9999, pakai nomor kosong terkecil)
const MAX_ID = 9999;
function createIdAllocator(tasks) {
  const used = new Set(tasks.map((t) => Number(t.id)));
  let cursor = used.size ? Math.max(...used) : 0;
  const next = () => {
    for (let n = cursor + 1; n <= MAX_ID; n++) if (!used.has(n)) { used.add(n); cursor = n; return String(n); }
    for (let n = 1; n <= MAX_ID; n++) if (!used.has(n)) { used.add(n); cursor = n; return String(n); }
    return null;
  };
  next.remaining = MAX_ID - used.size;
  return next;
}
const idFull = (prev, message) => { queueMicrotask(() => alert(message)); return prev; };
const SYNC_KEYS = { 'Saved': 'saved', 'Saving...': 'saving', 'Loading...': 'loading', 'Error': 'error', 'Not Connected': 'notConnected', 'Unsaved Changes': 'waiting' };

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const TaskNameInput = React.memo(({ task, updateTaskName, showTaskTooltip, hideTooltip }) => {
      const [name, setName] = useState(task.name);
      useEffect(() => { setName(task.name); }, [task.name]);
      return (
        <input type="text" size={1} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => { if (name !== task.name) updateTaskName(task.id, name); }} onMouseEnter={(e) => showTaskTooltip(e, task)} onMouseLeave={hideTooltip} className={`col-start-1 row-start-1 w-full min-w-0 bg-transparent border-none outline-none focus:bg-slate-100 hover:bg-slate-100 rounded px-1 py-1 ${task.parentId === null ? 'font-bold text-base' : 'text-sm'} transition-colors cursor-text`} />
      );
    });

    const TaskRow = React.memo(({ 
      task, hasChildren, isTarget, dropPos, isDraggingThis, currentTaskWidth, currentRowWidth, columns, computedTaskCell, acts
    }) => {
      const t = useT();
      return (
        <Fragment>
          <tr className={`group transition-colors ${isDraggingThis ? 'opacity-50' : 'hover:bg-slate-50'}`}>
            <td rowSpan={2} onDragOver={(e) => acts.handleRowDragOver(e, task.id)} onDragLeave={acts.handleRowDragLeave} onDrop={(e) => acts.handleRowDrop(e, task.id)} className={`p-0 border-b border-r border-slate-200 sticky left-0 z-[30] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] align-top transition-colors ${isDraggingThis ? 'bg-slate-50' : 'bg-white group-hover:bg-slate-50'}`} style={{ width: currentTaskWidth, minWidth: currentTaskWidth, maxWidth: currentTaskWidth }}>
              <div className="relative flex items-center p-3 h-full" style={{ paddingLeft: `${(task.level * 24) + 12}px` }}>
                {isTarget && dropPos === 'before' && <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500 z-30" />}
                {isTarget && dropPos === 'after' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 z-30" />}
                {isTarget && dropPos === 'inside' && <div className="absolute inset-0 bg-blue-500/10 pointer-events-none z-10" />}
                
                <div draggable onDragStart={(e) => acts.handleRowDragStart(e, task.id)} onDragEnd={acts.handleRowDragEnd} className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-600 mr-2 z-10 flex-shrink-0" title={t('mp.dragReorder')}><GripVertical size={16} /></div>
                <button onClick={() => acts.toggleExpand(task.id)} className={`w-6 h-6 flex items-center justify-center mr-1 rounded hover:bg-slate-200 flex-shrink-0 z-10 ${!hasChildren && 'invisible'}`}>{task.isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
                
                <div className="flex items-center gap-1 z-10">
                  <div className="grid items-center">
                    <span className={`invisible col-start-1 row-start-1 whitespace-pre px-1 py-1 pointer-events-none ${task.parentId === null ? 'font-bold text-base' : 'text-sm'}`}>{task.name || " "}</span>
                    <TaskNameInput task={task} updateTaskName={acts.updateTaskName} showTaskTooltip={acts.showTaskTooltip} hideTooltip={acts.hideTooltip} />
                  </div>
                  {task.remarks && <button className="flex-shrink-0 focus:outline-none" onMouseEnter={(e) => acts.showTaskTooltip(e, task)} onMouseLeave={acts.hideTooltip} onClick={() => acts.openTaskRemarkModal(task.id)}><Info size={16} className="text-blue-500 cursor-help hover:text-blue-600 transition-colors" /></button>}
                </div>

                <div className="flex gap-1 ml-1 opacity-0 group-hover:opacity-100 z-10 flex-shrink-0 transition-opacity duration-200">
                  <button onClick={(e) => { const inputEl = e.currentTarget.parentElement.previousElementSibling.querySelector('input'); if(inputEl) inputEl.focus(); }} className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded" title={t('mp.editName')}><Pencil size={16} /></button>
                  <button onClick={() => acts.addSubtask(task.id)} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded" title={t('mp.addSub')}><PlusCircle size={16} /></button>
                  <button onClick={() => acts.duplicateTask(task.id)} className="p-1 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded" title={t('mp.duplicate')}><Copy size={16} /></button>
                  <button onClick={() => acts.openTaskRemarkModal(task.id)} className="p-1 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded" title={t('mp.editRemarks')}><MessageCircle size={16} /></button>
                  <button onClick={() => acts.deleteTask(task.id)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded ml-1" title={t('mp.delete')}><Trash2 size={16} /></button>
                </div>
              </div>
            </td>
            <td className="p-2 border-b border-r border-slate-200 text-center text-xs font-semibold text-slate-500 bg-slate-50 align-middle sticky z-[20] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]" style={{ width: currentRowWidth, minWidth: currentRowWidth, maxWidth: currentRowWidth, left: currentTaskWidth }}>{t('mp.plan')}</td>
            {columns.map((col, colIndex) => {
              const isFilled = !!computedTaskCell.plan[col.key]?.isFilled;
              const cellClasses = hasChildren ? (isFilled ? 'bg-amber-300 cursor-not-allowed' : 'bg-slate-50/50 cursor-default') : (isFilled ? 'bg-amber-300 hover:bg-amber-400 cursor-grab active:cursor-grabbing' : 'hover:bg-slate-100 cursor-pointer');
              return (
                <td key={`plan-${task.id}-${col.key}`} onClick={() => { if(!hasChildren) acts.openCellDetailModal(task.id, 'plan', col.key); }} onDragOver={(e) => { if(!hasChildren) e.preventDefault(); }} onDrop={(e) => { if(!hasChildren) acts.handleCellDrop(e, task.id, 'plan', colIndex); }} draggable={!hasChildren && (isFilled || false)} onDragStart={(e) => { if(!hasChildren) acts.handleCellDragStart(e, task.id, 'plan', colIndex); }} onDragEnd={acts.handleCellDragEnd} className={`border-b border-r border-slate-200 p-0.5 transition-colors ${cellClasses}`}>
                  <div className="relative w-full h-8 group/cell" onMouseEnter={(e) => acts.showTooltip(e, task.id, 'plan', col.key, hasChildren)} onMouseLeave={acts.hideTooltip} />
                </td>
              );
            })}
          </tr>
          <tr className="group hover:bg-slate-50 transition-colors">
            <td className="p-2 border-b border-r border-slate-200 text-center text-xs font-semibold text-slate-500 bg-slate-50 align-middle sticky z-[20] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]" style={{ width: currentRowWidth, minWidth: currentRowWidth, maxWidth: currentRowWidth, left: currentTaskWidth }}>{t('mp.actual')}</td>
            {columns.map((col, colIndex) => {
              const isFilled = !!computedTaskCell.actual[col.key]?.isFilled;
              const cellClasses = hasChildren ? (isFilled ? 'bg-emerald-400 cursor-not-allowed' : 'bg-slate-50/50 cursor-default') : (isFilled ? 'bg-emerald-400 hover:bg-emerald-500 cursor-grab active:cursor-grabbing' : 'hover:bg-slate-100 cursor-pointer');
              return (
                <td key={`actual-${task.id}-${col.key}`} onClick={() => { if(!hasChildren) acts.openCellDetailModal(task.id, 'actual', col.key); }} onDragOver={(e) => { if(!hasChildren) e.preventDefault(); }} onDrop={(e) => { if(!hasChildren) acts.handleCellDrop(e, task.id, 'actual', colIndex); }} draggable={!hasChildren && (isFilled || false)} onDragStart={(e) => { if(!hasChildren) acts.handleCellDragStart(e, task.id, 'actual', colIndex); }} onDragEnd={acts.handleCellDragEnd} className={`border-b border-r border-slate-200 p-0.5 transition-colors ${cellClasses}`}>
                  <div className="relative w-full h-8 group/cell" onMouseEnter={(e) => acts.showTooltip(e, task.id, 'actual', col.key, hasChildren)} onMouseLeave={acts.hideTooltip} />
                </td>
              );
            })}
          </tr>
        </Fragment>
      );
    });

    export default function Masterplan() {
      const t = useT();
      const tRef = useRef(t); tRef.current = t; // callbacks dengan deps [] tetap memakai bahasa terbaru
      const getInitialDates = () => {
        const now = new Date(); const later = new Date(now.getFullYear(), now.getMonth() + 18, 1);
        return { sYear: now.getFullYear(), sMonth: MONTH_NAMES[now.getMonth()], eYear: later.getFullYear(), eMonth: MONTH_NAMES[later.getMonth()] };
      };

      // allTasks = SELURUH aktivitas (semua sheet) = yang disimpan ke server. `tasks` = hanya aktivitas milik sheet aktif;
      // seluruh tampilan/perhitungan memakai `tasks`, sedangkan setTasks tetap mengubah allTasks (ID unik lintas sheet).
      const [allTasks, setTasks] = useState([]);
      const [sheets, setSheets] = useState([]);
      const [activeSheetId, setActiveSheetId] = useState(null);
      const activeSheetRef = useRef(null); activeSheetRef.current = activeSheetId;

      // ---- tata letak: filter bisa diciutkan & mode layar penuh agar tabel jadwal seluas mungkin ----
      const rootRef = useRef(null);
      const [showFilters, setShowFilters] = useState(false);
      const [isFullscreen, setIsFullscreen] = useState(false); // fullscreen browser asli
      const [pseudoFocus, setPseudoFocus] = useState(false);  // cadangan bila Fullscreen API tidak tersedia
      useEffect(() => { try { setShowFilters(localStorage.getItem('ipis.mp.filters') === '1'); } catch {} }, []);
      const toggleFilters = () => setShowFilters((v) => { const n = !v; try { localStorage.setItem('ipis.mp.filters', n ? '1' : '0'); } catch {} return n; });
      useEffect(() => {
        const onFs = () => setIsFullscreen(document.fullscreenElement === rootRef.current);
        const onKey = (e) => { if (e.key === 'Escape') setPseudoFocus(false); };
        document.addEventListener('fullscreenchange', onFs); window.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('keydown', onKey); };
      }, []);
      const toggleFullscreen = () => {
        if (isFullscreen) { document.exitFullscreen?.(); return; }
        if (pseudoFocus) { setPseudoFocus(false); return; }
        const el = rootRef.current;
        if (el?.requestFullscreen) el.requestFullscreen().catch(() => setPseudoFocus(true)); else setPseudoFocus(true);
      };
      const inFocus = isFullscreen || pseudoFocus;
      const tasks = useMemo(() => allTasks.filter((x) => x.sheetId === activeSheetId), [allTasks, activeSheetId]);
      const sheetCounts = useMemo(() => { const c = {}; allTasks.forEach((x) => { c[x.sheetId] = (c[x.sheetId] || 0) + 1; }); return c; }, [allTasks]);
      const [picMaster, setPicMaster] = useState([]); // shared PIC master (core.users)
      const initialDates = useRef(getInitialDates()).current;

      const [startPeriod, setStartPeriod] = useState(`${initialDates.sYear}-${String(MONTH_NAMES.indexOf(initialDates.sMonth) + 1).padStart(2, '0')}`);
      const [endPeriod, setEndPeriod] = useState(`${initialDates.eYear}-${String(MONTH_NAMES.indexOf(initialDates.eMonth) + 1).padStart(2, '0')}`);
      
      const [searchInput, setSearchInput] = useState('');
      const [searchTerm, setSearchTerm] = useState('');
      
      const [isPending, startTransition] = useTransition();

      useEffect(() => {
        const timeoutId = setTimeout(() => { 
          startTransition(() => { setSearchTerm(searchInput); }); 
        }, 400); 
        return () => clearTimeout(timeoutId);
      }, [searchInput]);

      const [showOnlyChildren, setShowOnlyChildren] = useState(false);
      const [selectedPICs, setSelectedPICs] = useState([]);
      const [isAllPicsSelected, setIsAllPicsSelected] = useState(true);
      const [isPicDropdownOpen, setIsPicDropdownOpen] = useState(false);
      const picDropdownRef = useRef(null);
      const [filterType, setFilterType] = useState('all');
      const [colWidths, setColWidths] = useState({});

      const [dragInfo, setDragInfo] = useState(null);
      const isDragging = useRef(false);
      const [draggingRowId, setDraggingRowId] = useState(null);
      const [dragOverRowTarget, setDragOverRowTarget] = useState(null);
      
      const [taskRemarkModal, setTaskRemarkModal] = useState(null);
      const [cellDetailModal, setCellDetailModal] = useState(null);
      
      const [tooltip, setTooltip] = useState(null);
      const tooltipTimeout = useRef(null);
      const hoverIntentTimer = useRef(null);

      const prevRangeRef = useRef('');
      const hasAutoCollapsed = useRef(false);

      const [syncStatus, setSyncStatus] = useState('Loading...');
      const [dataLoaded, setDataLoaded] = useState(false);
      const saveTimeoutRef = useRef(null);
      const isFirstLoad = useRef(true);

      const relationsHash = useMemo(() => tasks.map(t => `${t.id}-${t.parentId}`).join('|'), [tasks]);
      const scheduleHash = useMemo(() => tasks.map(t => `${t.id}-${t.parentId}-${JSON.stringify(t.plan)}-${JSON.stringify(t.actual)}-${JSON.stringify(t.details)}`).join('|'), [tasks]);

      const taskRelations = useMemo(() => {
        const parentMap = {}; const childrenCount = {};
        tasks.forEach(t => { 
          parentMap[t.id] = t.parentId; 
          if (t.parentId) childrenCount[t.parentId] = (childrenCount[t.parentId] || 0) + 1; 
        });
        return { parentMap, childrenCount };
      }, [relationsHash]);

      const columns = useMemo(() => {
        const cols = [];
        const [sYear, sMonth] = startPeriod.split('-').map(Number);
        const [eYear, eMonth] = endPeriod.split('-').map(Number);
        for (let y = sYear; y <= eYear; y++) {
          for (let m = 1; m <= 12; m++) {
            if (y === sYear && m < sMonth) continue;
            if (y === eYear && m > eMonth) continue;
            const monthName = MONTH_NAMES[m - 1];
            cols.push({ key: `${y}-${monthName}`, year: y, month: monthName });
          }
        }
        return cols;
      }, [startPeriod, endPeriod]);

      useEffect(() => {
        const loadData = async () => {
          setSyncStatus('Loading...');
          try {
            const res = await fetch('/api/modules/ip-masterplan/tasks', { cache: 'no-store' });
            if (res.status === 401) { window.location.href = '/login'; return; }
            if (!res.ok) throw new Error(await res.text());
            const data = await res.json();
            const rows = Array.isArray(data?.tasks) ? data.tasks : [];
            const loadedSheets = Array.isArray(data?.sheets) ? data.sheets : [];
            fetch('/api/core/pics', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then(setPicMaster).catch(() => {});
            let remembered = null; try { remembered = Number(localStorage.getItem('ipis.mp.sheet')); } catch {}
            const initial = loadedSheets.find((x) => x.id === remembered) ?? loadedSheets[0];
            startTransition(() => { setTasks(rows); setSheets(loadedSheets); setActiveSheetId(initial ? initial.id : null); });
            setSyncStatus('Saved'); setDataLoaded(true);
          } catch (e) {
            // dataLoaded sengaja tetap false: mencegah auto-save menimpa DB dengan data kosong
            console.error('Load error:', e); setSyncStatus('Error');
          }
        };
        loadData();
      }, []);

      const saveToServer = useCallback((dataToSave, sheetsToSave) => {
          setSyncStatus('Saving...');
          saveChain = saveChain.then(async () => {
            try {
              const res = await fetch('/api/modules/ip-masterplan/tasks', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sheets: sheetsToSave, tasks: dataToSave }) });
              if (res.status === 401) { window.location.href = '/login'; return; }
            if (!res.ok) throw new Error(await res.text());
              setSyncStatus('Saved');
            } catch (e) { console.error('Save error:', e); setSyncStatus('Error'); }
          });
      }, []);

      useEffect(() => {
        if (!dataLoaded) return;
        if (isFirstLoad.current) { isFirstLoad.current = false; return; }
        setSyncStatus('Unsaved Changes');
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => { saveToServer(allTasks, sheets); }, 1500); 
        return () => clearTimeout(saveTimeoutRef.current);
      }, [allTasks, sheets, dataLoaded, saveToServer]);

      const computedCells = useMemo(() => {
        const map = {}; const taskMap = {}; const childrenMap = {};
        tasks.forEach(t => { 
          taskMap[t.id] = t; 
          const pId = t.parentId; 
          if (!childrenMap[pId]) childrenMap[pId] = []; 
          childrenMap[pId].push(t); 
        });
        
        const compute = (taskId) => {
          if (map[taskId]) return map[taskId];
          const task = taskMap[taskId]; if (!task) return null;
          const children = childrenMap[taskId] || [];
          const result = { plan: {}, actual: {} };
          
          if (children.length === 0) {
            ['plan', 'actual'].forEach(type => {
               if (task[type]) {
                   Object.keys(task[type]).forEach(monthKey => {
                      if (task[type][monthKey]) {
                         const details = task.details?.[type]?.[monthKey] || {};
                         let pics = details.pics || [];
                         if (details.pic && pics.length === 0 && details.pic.trim() !== '') pics = [details.pic.trim()];
                         result[type][monthKey] = { isFilled: true, pics, remarks: details.remarks || '' };
                      }
                   });
               }
            });
          } else {
            children.forEach(child => {
               const childResult = compute(child.id);
               if (childResult) {
                   ['plan', 'actual'].forEach(type => {
                      Object.keys(childResult[type]).forEach(monthKey => {
                         if (childResult[type][monthKey] && childResult[type][monthKey].isFilled) {
                            if (!result[type][monthKey]) result[type][monthKey] = { isFilled: true, pics: new Set(), remarks: '' };
                            if (childResult[type][monthKey].pics) {
                                childResult[type][monthKey].pics.forEach(p => { if (p && p.trim() !== '') result[type][monthKey].pics.add(p.trim()); });
                            }
                         }
                      });
                   });
               }
            });
            ['plan', 'actual'].forEach(type => {
               Object.keys(result[type]).forEach(monthKey => { if (result[type][monthKey].pics instanceof Set) result[type][monthKey].pics = Array.from(result[type][monthKey].pics).sort(); });
            });
          }
          map[taskId] = result; return result;
        };
        tasks.forEach(t => compute(t.id)); return map;
      }, [scheduleHash]);

      const handleCollapseEmpty = useCallback(() => {
        const visibleKeys = columns.map(c => c.key);
        setTasks(prev => {
          let hasChanges = false;
          const nextTasks = prev.map(task => {
            if (!taskRelations.childrenCount[task.id]) return task;
            
            const cTask = computedCells[task.id] || { plan: {}, actual: {} };
            let hasData = false;
            
            visibleKeys.forEach(key => {
              if (cTask.plan[key]?.isFilled || cTask.actual[key]?.isFilled) hasData = true;
            });
            
            if (!hasData && task.isExpanded !== false) {
              hasChanges = true;
              return { ...task, isExpanded: false };
            }
            if (hasData && task.isExpanded !== true) {
              hasChanges = true;
              return { ...task, isExpanded: true };
            }
            return task;
          });
          return hasChanges ? nextTasks : prev;
        });
      }, [columns, computedCells, taskRelations]);

      useEffect(() => {
        if (dataLoaded && tasks.length > 0 && Object.keys(computedCells).length > 0) {
          const currentRange = `${startPeriod}_${endPeriod}`;
          if (prevRangeRef.current !== currentRange) {
            prevRangeRef.current = currentRange;
            setTimeout(() => { startTransition(() => { handleCollapseEmpty(); }); }, 150);
          }
        }
      }, [dataLoaded, startPeriod, endPeriod, tasks.length, computedCells, handleCollapseEmpty]);

      const allPICs = useMemo(() => {
        const pics = new Set();
        pics.add("No PIC"); 
        
        Object.values(computedCells).forEach(cTask => {
          ['plan', 'actual'].forEach(type => {
             if (cTask[type]) {
                Object.values(cTask[type]).forEach(cell => {
                   if (cell && cell.isFilled) {
                      if (cell.pics && cell.pics.length > 0) {
                         cell.pics.forEach(p => pics.add(p));
                      } else {
                         pics.add("No PIC");
                      }
                   }
                });
             }
          });
        });
        return Array.from(pics).sort((a, b) => {
          if (a === "No PIC") return -1;
          if (b === "No PIC") return 1;
          return a.localeCompare(b);
        });
      }, [computedCells]);

      const visibleTasks = useMemo(() => {
        const visibleKeys = columns.map(c => c.key);
        const taskMap = {}; const childrenMap = {};
        tasks.forEach(t => { 
          taskMap[t.id] = t; 
          const pId = t.parentId; 
          if (!childrenMap[pId]) childrenMap[pId] = []; 
          childrenMap[pId].push(t); 
        });

        const matchFilter = (task) => {
          let matchText = true; if (searchTerm) matchText = task.name.toLowerCase().includes(searchTerm.toLowerCase());
          let matchStatus = true; const cTask = computedCells[task.id] || { plan: {}, actual: {} };
          let hasPlan = false; let hasActual = false;
          visibleKeys.forEach(key => { if (cTask.plan[key] && cTask.plan[key].isFilled) hasPlan = true; if (cTask.actual[key] && cTask.actual[key].isFilled) hasActual = true; });

          if (filterType !== 'all') {
            if (filterType === 'plan-only') matchStatus = hasPlan && !hasActual;
            if (filterType === 'actual-only') matchStatus = !hasPlan && hasActual;
            if (filterType === 'both') matchStatus = hasPlan && hasActual;
            if (filterType === 'plan-or-actual') matchStatus = hasPlan || hasActual;
            if (filterType === 'empty') matchStatus = !hasPlan && !hasActual;
          }
          
          let matchPic = true;
          if (!isAllPicsSelected) {
            matchPic = false;
            if (selectedPICs.length > 0) {
              const hasChildren = !!taskRelations.childrenCount[task.id];
              if (!hasChildren) {
                if (!hasPlan && !hasActual) {
                  if (selectedPICs.includes("No PIC")) matchPic = true;
                } else {
                  const hasMatchingPic = ['plan', 'actual'].some(type => visibleKeys.some(key => {
                    const cell = cTask[type][key]; 
                    if (!cell || !cell.isFilled) return false;
                    if (!cell.pics || cell.pics.length === 0) return selectedPICs.includes("No PIC");
                    return cell.pics.some(p => selectedPICs.includes(p));
                  }));
                  if (hasMatchingPic) matchPic = true;
                }
              }
            }
          }
          return matchText && matchStatus && matchPic;
        };

        const matchedTaskIds = new Set();
        const checkMatchRecursive = (taskId) => {
          const task = taskMap[taskId]; if (!task) return false;
          const children = childrenMap[taskId] || []; let childrenMatch = false;
          children.forEach(child => { if (checkMatchRecursive(child.id)) childrenMatch = true; });
          const isMatch = matchFilter(task) || childrenMatch;
          if (isMatch) matchedTaskIds.add(taskId); return isMatch;
        };
        
        tasks.filter(t => t.parentId === null || t.parentId === undefined).forEach(t => checkMatchRecursive(t.id));

        const flatten = (parentId, level) => {
          let result = []; const children = childrenMap[parentId] || [];
          for (let child of children) {
            if (!matchedTaskIds.has(child.id) && (searchTerm || (!isAllPicsSelected) || filterType !== 'all')) continue;
            const parent = parentId ? taskMap[parentId] : null;
            const isForcedExpand = (searchTerm || (!isAllPicsSelected) || filterType !== 'all');
            if (parent && !parent.isExpanded && !isForcedExpand) continue;
            result.push({ ...child, level });
            if (child.isExpanded || isForcedExpand) result = result.concat(flatten(child.id, level + 1));
          }
          return result;
        };
        
        let flattenedData = flatten(null, 0);
        if (showOnlyChildren) flattenedData = flattenedData.filter(t => !taskRelations.childrenCount[t.id]);
        return flattenedData;
      }, [tasks, columns, searchTerm, filterType, isAllPicsSelected, selectedPICs, showOnlyChildren, computedCells, taskRelations]);

      const addTask = useCallback(() => { setTasks(prev => { const id = createIdAllocator(prev)(); if (!id) return idFull(prev, tRef.current('mp.idFull')); return [...prev, { id, sheetId: activeSheetRef.current, parentId: null, name: tRef.current('mp.newActivity'), remarks: '', plan: {}, actual: {}, details: { plan: {}, actual: {} }, isExpanded: true }]; }); }, []);
      const addSubtask = useCallback((parentId) => { setTasks(prev => { const id = createIdAllocator(prev)(); if (!id) return idFull(prev, tRef.current('mp.idFull')); const parentSheetId = prev.find(p => p.id === parentId)?.sheetId ?? activeSheetRef.current; return prev.map(t => t.id === parentId ? { ...t, isExpanded: true } : t).concat({ id, sheetId: parentSheetId, parentId: parentId, name: tRef.current('mp.newSubActivity'), remarks: '', plan: {}, actual: {}, details: { plan: {}, actual: {} }, isExpanded: true }); }); }, []);
      const duplicateTask = useCallback((taskId) => {
        setTasks(prev => {
          const getDescendants = (pId, all) => { const ch = all.filter(t => t.parentId === pId); let res = [...ch]; ch.forEach(c => { res = res.concat(getDescendants(c.id, all)); }); return res; };
          const src = prev.find(t => t.id === taskId); if (!src) return prev;
          const desc = getDescendants(taskId, prev); const idMap = {}; const newTasks = []; const alloc = createIdAllocator(prev); if (alloc.remaining < 1 + desc.length) return idFull(prev, tRef.current('mp.idFull'));
          const createCopy = (task) => { const newId = alloc(); idMap[task.id] = newId; return { ...JSON.parse(JSON.stringify(task)), id: newId, parentId: task.parentId ? (idMap[task.parentId] || task.parentId) : null, name: idMap[task.id] === idMap[taskId] ? `${task.name} (Copy)` : task.name }; };
          newTasks.push(createCopy(src)); desc.forEach(d => { newTasks.push(createCopy(d)); });
          const nextTasks = [...prev]; const srcIdx = nextTasks.findIndex(t => t.id === taskId);
          let insIdx = srcIdx; if (desc.length > 0) insIdx = nextTasks.findIndex(t => t.id === desc[desc.length - 1].id);
          nextTasks.splice(insIdx + 1, 0, ...newTasks); return nextTasks;
        });
      }, []);
      const updateTaskName = useCallback((id, newName) => { setTasks(prev => prev.map(t => t.id === id ? { ...t, name: newName } : t)); }, []);
      const toggleExpand = useCallback((id) => setTasks(prev => prev.map(t => t.id === id ? { ...t, isExpanded: !t.isExpanded } : t)), []);
      const deleteTask = useCallback((id) => { setTasks(prev => { const getChIds = (pId, all) => { const ch = all.filter(t => t.parentId === pId); let ids = ch.map(c => c.id); ch.forEach(c => { ids = ids.concat(getChIds(c.id, all)); }); return ids; }; const idsToDel = [id, ...getChIds(id, prev)]; return prev.filter(t => !idsToDel.includes(t.id)); }); }, []);

      const openCellDetailModal = useCallback((taskId, type, monthKey) => {
        if (isDragging.current || taskRelations.childrenCount[taskId]) return;
        const task = tasks.find(t => t.id === taskId);
        const isFilled = task[type]?.[monthKey]; const details = task.details?.[type]?.[monthKey] || { pics: [], remarks: '' };
        let currentPics = details.pics || []; if (details.pic && currentPics.length === 0) currentPics = [details.pic];
        setCellDetailModal({ taskId, type, monthKey, picInput: currentPics.join(', '), remarks: details.remarks || '', error: '', isFilled }); setTooltip(null);
      }, [tasks, taskRelations]);

      const saveCellDetails = () => {
        if (!cellDetailModal) return;
        const finalPics = cellDetailModal.picInput.split(',').map(p => p.trim()).filter(p => p !== '');
        
        if (finalPics.length === 0) {
          setCellDetailModal(prev => ({ ...prev, error: t('mp.picRequired') }));
          return;
        }

        if (picMaster.length > 0) {
          const known = new Set(picMaster.map(p => p.initials));
          const unknown = finalPics.filter(p => !known.has(p));
          if (unknown.length > 0) {
            setCellDetailModal(prev => ({ ...prev, error: t('err.unknownPic', { list: unknown.join(', ') }) }));
            return;
          }
        }

        setTasks(prev => prev.map(t => {
          if (t.id === cellDetailModal.taskId) {
            const newDetails = JSON.parse(JSON.stringify(t.details || { plan: {}, actual: {} }));
            if (!newDetails[cellDetailModal.type]) newDetails[cellDetailModal.type] = {};
            newDetails[cellDetailModal.type][cellDetailModal.monthKey] = { pics: finalPics, remarks: cellDetailModal.remarks };
            const newStatus = JSON.parse(JSON.stringify(t[cellDetailModal.type] || {})); newStatus[cellDetailModal.monthKey] = true;
            return { ...t, details: newDetails, [cellDetailModal.type]: newStatus };
          }
          return t;
        })); setCellDetailModal(null);
      };

      const clearCellDetails = () => {
        if (!cellDetailModal) return;
        setTasks(prev => prev.map(t => {
          if (t.id === cellDetailModal.taskId) {
            const newDetails = JSON.parse(JSON.stringify(t.details || { plan: {}, actual: {} }));
            if (newDetails[cellDetailModal.type]?.[cellDetailModal.monthKey]) delete newDetails[cellDetailModal.type][cellDetailModal.monthKey];
            const newStatus = JSON.parse(JSON.stringify(t[cellDetailModal.type] || {})); newStatus[cellDetailModal.monthKey] = false;
            return { ...t, details: newDetails, [cellDetailModal.type]: newStatus };
          }
          return t;
        })); setCellDetailModal(null);
      };

      // ---- sheet: pilih / tambah / ubah nama / hapus ----
      const selectSheet = useCallback((id) => {
        startTransition(() => { setActiveSheetId(id); setSelectedPICs([]); setIsAllPicsSelected(true); setTooltip(null); });
        try { localStorage.setItem('ipis.mp.sheet', String(id)); } catch {}
      }, []);
      const addSheet = (name) => {
        const id = nextSheetId(sheets);
        if (!id) { alert(t('err.sheetsInvalid')); return; }
        setSheets((prev) => [...prev, { id, name }]);
        selectSheet(id);
      };
      const renameSheet = (id, name) => setSheets((prev) => prev.map((x) => (x.id === id ? { ...x, name } : x)));
      const deleteSheet = (id) => {
        const rest = sheets.filter((x) => x.id !== id);
        if (rest.length === 0) return;
        setTasks((prev) => prev.filter((x) => x.sheetId !== id));
        setSheets(rest);
        if (activeSheetId === id) selectSheet(rest[0].id);
      };

      const openTaskRemarkModal = useCallback((taskId) => { const task = tasks.find(t => t.id === taskId); if (task) { setTaskRemarkModal({ taskId, remarks: task.remarks || '' }); setTooltip(null); } }, [tasks]);
      const saveTaskRemarks = () => { if (taskRemarkModal) setTasks(prev => prev.map(t => t.id === taskRemarkModal.taskId ? { ...t, remarks: taskRemarkModal.remarks } : t)); setTaskRemarkModal(null); };

      const showTooltip = useCallback((e, taskId, type, monthKey, hasChildren) => {
        if (isDragging.current) return;
        const cellData = computedCells[taskId]?.[type]?.[monthKey];
        if (cellData && cellData.isFilled) {
          if (hoverIntentTimer.current) clearTimeout(hoverIntentTimer.current); if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current);
          const rect = e.currentTarget.getBoundingClientRect();
          hoverIntentTimer.current = setTimeout(() => setTooltip({ taskId, type, monthKey, pics: cellData.pics || [], remarks: cellData.remarks || '', x: rect.left + (rect.width / 2), y: rect.top, isCell: true, hasChildren }), 250);
        }
      }, [computedCells]);

      const showTaskTooltip = useCallback((e, task) => {
        if (isDragging.current || !task.remarks) return;
        if (hoverIntentTimer.current) clearTimeout(hoverIntentTimer.current); if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current);
        const rect = e.currentTarget.getBoundingClientRect();
        hoverIntentTimer.current = setTimeout(() => setTooltip({ isTask: true, taskId: task.id, title: task.name, remarks: task.remarks, x: rect.left + (rect.width / 2), y: rect.top }), 300);
      }, []);

      const hideTooltip = useCallback(() => { if (hoverIntentTimer.current) clearTimeout(hoverIntentTimer.current); tooltipTimeout.current = setTimeout(() => setTooltip(null), 100); }, []);

      const handleCellDragStart = useCallback((e, taskId, type, colIndex) => {
        isDragging.current = true; if (taskRelations.childrenCount[taskId]) { e.preventDefault(); return; }
        const task = tasks.find(t => t.id === taskId); if (!task || !task[type]?.[columns[colIndex].key]) { e.preventDefault(); return; }
        let startIdx = colIndex, endIdx = colIndex;
        while (startIdx > 0 && task[type]?.[columns[startIdx - 1].key]) startIdx--;
        while (endIdx < columns.length - 1 && task[type]?.[columns[endIdx + 1].key]) endIdx++;
        const blockOffsets = []; for (let i = startIdx; i <= endIdx; i++) blockOffsets.push(i - colIndex);
        setDragInfo({ taskId, type, sourceColIndex: colIndex, blockOffsets });
      }, [taskRelations, tasks, columns]);

      const handleCellDrop = useCallback((e, targetTaskId, targetType, targetColIndex) => {
        e.preventDefault(); if (!dragInfo || taskRelations.childrenCount[targetTaskId]) { setDragInfo(null); return; }
        setTasks(prev => {
          const newTasks = JSON.parse(JSON.stringify(prev)); const srcTask = newTasks.find(t => t.id === dragInfo.taskId); const movingDetails = {};
          if (srcTask) {
            if (!srcTask.details) srcTask.details = { plan: {}, actual: {} };
            dragInfo.blockOffsets.forEach(offset => {
              const col = columns[dragInfo.sourceColIndex + offset];
              if (col) {
                if (srcTask[dragInfo.type]) srcTask[dragInfo.type][col.key] = false;
                if (srcTask.details[dragInfo.type]?.[col.key]) { movingDetails[offset] = srcTask.details[dragInfo.type][col.key]; delete srcTask.details[dragInfo.type][col.key]; }
              }
            });
          }
          const tgtTask = newTasks.find(t => t.id === targetTaskId);
          if (tgtTask) {
            if (!tgtTask.details) tgtTask.details = { plan: {}, actual: {} }; if (!tgtTask[targetType]) tgtTask[targetType] = {}; if (!tgtTask.details[targetType]) tgtTask.details[targetType] = {};
            dragInfo.blockOffsets.forEach(offset => {
              const col = columns[targetColIndex + offset];
              if (col) { tgtTask[targetType][col.key] = true; if (movingDetails[offset]) tgtTask.details[targetType][col.key] = movingDetails[offset]; }
            });
          }
          return newTasks;
        }); setDragInfo(null);
      }, [dragInfo, taskRelations, columns]);

      const handleCellDragEnd = useCallback(() => { setTimeout(() => { isDragging.current = false; }, 50); setDragInfo(null); }, []);
      
      const handleRowDragStart = useCallback((e, taskId) => { e.dataTransfer.effectAllowed = 'move'; setTimeout(() => setDraggingRowId(taskId), 0); }, []);
      const handleRowDragOver = useCallback((e, targetTaskId) => {
        e.preventDefault(); 
        if (!draggingRowId || draggingRowId === targetTaskId) return;
        let isDescendant = false; let currentId = targetTaskId;
        while (currentId) { if (currentId === draggingRowId) { isDescendant = true; break; } currentId = taskRelations.parentMap[currentId]; }
        if (isDescendant) return;
        const rect = e.currentTarget.getBoundingClientRect(); const y = e.clientY - rect.top;
        let pos = 'inside'; if (y < rect.height / 4) pos = 'before'; else if (y > (rect.height * 3) / 4) pos = 'after';
        setDragOverRowTarget(prev => prev?.id === targetTaskId && prev?.position === pos ? prev : { id: targetTaskId, position: pos });
      }, [draggingRowId, taskRelations]);

      const handleRowDragLeave = useCallback(() => setDragOverRowTarget(null), []);

      const handleRowDrop = useCallback((e, targetTaskId) => {
        e.preventDefault(); if (!draggingRowId || !dragOverRowTarget || draggingRowId === targetTaskId) return;
        setTasks(prev => {
          const next = [...prev]; const dIdx = next.findIndex(t => t.id === draggingRowId); if (dIdx === -1) return prev;
          const dTask = { ...next[dIdx] }; next.splice(dIdx, 1);
          const tIdx = next.findIndex(t => t.id === targetTaskId); const tTask = next[tIdx];
          if (dragOverRowTarget.position === 'before' || dragOverRowTarget.position === 'after') { dTask.parentId = tTask.parentId; next.splice(dragOverRowTarget.position === 'before' ? tIdx : tIdx + 1, 0, dTask); }
          else { dTask.parentId = tTask.id; tTask.isExpanded = true; next.splice(tIdx + 1, 0, dTask); }
          return next;
        }); setDraggingRowId(null); setDragOverRowTarget(null);
      }, [draggingRowId, dragOverRowTarget]);

      const rowActions = useMemo(() => ({
        handleRowDragOver, handleRowDragLeave, handleRowDrop, handleRowDragStart, handleRowDragEnd: () => { setDraggingRowId(null); setDragOverRowTarget(null); },
        toggleExpand, updateTaskName, showTaskTooltip, hideTooltip, openTaskRemarkModal, addSubtask, duplicateTask, deleteTask, openCellDetailModal,
        handleCellDrop, handleCellDragStart, handleCellDragEnd, showTooltip
      }), [handleRowDragOver, handleRowDragLeave, handleRowDrop, handleRowDragStart, toggleExpand, updateTaskName, showTaskTooltip, hideTooltip, openTaskRemarkModal, addSubtask, duplicateTask, deleteTask, openCellDetailModal, handleCellDrop, handleCellDragStart, handleCellDragEnd, showTooltip]);


      const startResize = (e, colKey) => {
        e.preventDefault(); e.stopPropagation(); const startX = e.clientX; const startWidth = e.target.closest('th').getBoundingClientRect().width;
        const doDrag = (dragEvent) => setColWidths(prev => ({ ...prev, [colKey]: Math.max(40, startWidth + dragEvent.clientX - startX) }));
        const stopDrag = () => { document.removeEventListener('mousemove', doDrag); document.removeEventListener('mouseup', stopDrag); };
        document.addEventListener('mousemove', doDrag); document.addEventListener('mouseup', stopDrag);
      };

      useEffect(() => { const hScroll = () => { if (tooltip) setTooltip(null); }; window.addEventListener('scroll', hScroll, true); return () => window.removeEventListener('scroll', hScroll, true); }, [tooltip]);
      useEffect(() => { const hClickOut = (e) => { if (picDropdownRef.current && !picDropdownRef.current.contains(e.target)) setIsPicDropdownOpen(false); }; document.addEventListener('mousedown', hClickOut); return () => document.removeEventListener('mousedown', hClickOut); }, []);

      const optimalTaskWidth = useMemo(() => {
        if (typeof document === 'undefined') return 350;
        let maxLen = 350;
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          visibleTasks.forEach(task => {
            const indent = (task.level * 24) + 12;
            const isRoot = task.parentId === null;
            ctx.font = isRoot ? 'bold 16px system-ui, -apple-system, sans-serif' : '14px system-ui, -apple-system, sans-serif';
            const textWidth = ctx.measureText(task.name || " ").width;
            const staticSpace = 240; 
            const totalWidth = indent + textWidth + staticSpace;
            if (totalWidth > maxLen) maxLen = totalWidth;
          });
        } catch (e) {}
        return Math.min(Math.ceil(maxLen), 800);
      }, [visibleTasks]);

      const currentTaskWidth = colWidths['task'] || optimalTaskWidth;
      const currentRowWidth = colWidths['row'] || 90;

      const activeFilterCount = (filterType !== 'all' ? 1 : 0) + (!isAllPicsSelected ? 1 : 0) + (showOnlyChildren ? 1 : 0);

      return (
        <div ref={rootRef} className={`min-w-[1280px] bg-slate-50 p-2 text-sm font-sans text-slate-800 flex flex-col ${inFocus ? 'overflow-x-auto overflow-y-hidden' : 'overflow-hidden'} ${pseudoFocus ? 'fixed inset-0 z-[90]' : 'h-full'}`}>
          
          <div className="relative z-[60] w-full mb-2 bg-white px-3 py-2 rounded-xl shadow-sm border border-slate-200 flex-shrink-0">
            <div className="flex flex-nowrap items-center gap-3">
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2 mr-1 min-w-0 flex-shrink whitespace-nowrap" title={t('module.ip-masterplan')}><Layers size={20} className="text-blue-600 flex-shrink-0" /> <span className="truncate">{t('module.ip-masterplan')}</span></h1>

              <div className="relative flex-1 min-w-[120px] max-w-xs">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input type="text" aria-label={t('mp.searchActivity')} placeholder={t('mp.searchActivity') + '...'} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Calendar size={14} className="text-slate-400" />
                <input type="month" aria-label={t('mp.startPeriod')} title={t('mp.startPeriod')} value={startPeriod} onChange={(e) => startTransition(() => { setStartPeriod(e.target.value); })} className="w-[9.5rem] h-9 px-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                <span className="text-slate-400">–</span>
                <input type="month" aria-label={t('mp.endPeriod')} title={t('mp.endPeriod')} value={endPeriod} onChange={(e) => startTransition(() => { setEndPeriod(e.target.value); })} className="w-[9.5rem] h-9 px-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
              </div>

              <div className="flex items-center gap-2 ml-auto flex-shrink-0">
                <div className="flex items-center gap-2 px-2.5 h-9 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 shadow-sm transition-all">
                  {syncStatus === 'Saving...' || syncStatus === 'Loading...' ? <Loader2 size={14} className="animate-spin text-blue-500" /> : syncStatus === 'Error' || syncStatus === 'Not Connected' ? <CloudLightning size={14} className={syncStatus === 'Error' ? "text-red-500" : "text-amber-500"} /> : syncStatus === 'Unsaved Changes' ? <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div> : <Check size={14} className="text-emerald-500" />}
                  <span>{t('mp.sync.' + (SYNC_KEYS[syncStatus] ?? 'error'))}</span>
                </div>
                <button onClick={toggleFilters} aria-expanded={showFilters} title={t('mp.filters')}
                  className={`relative flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium border transition-colors ${showFilters || activeFilterCount > 0 ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                  <SlidersHorizontal size={15} /> <span>{t('mp.filters')}</span>
                  {activeFilterCount > 0 && <span className="ml-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">{activeFilterCount}</span>}
                </button>
                <button onClick={toggleFullscreen} title={inFocus ? t('mp.exitFullscreen') : t('mp.fullscreen')} aria-label={inFocus ? t('mp.exitFullscreen') : t('mp.fullscreen')}
                  className="flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
                  {inFocus ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button onClick={addTask} className="flex items-center gap-1.5 h-9 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"><Plus size={16} /> <span>{t('mp.newActivity')}</span></button>
              </div>
            </div>

            {showFilters && (
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-2 items-end">
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5"><Filter size={14} /> {t('mp.contentFilter')}</label>
                  <select value={filterType} onChange={(e) => startTransition(() => { setFilterType(e.target.value); })} className="min-w-[140px] h-9 px-3 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="all">{t('mp.allActivities')}</option>
                  <option value="plan-only">{t('mp.planOnly')}</option>
                  <option value="actual-only">{t('mp.actualOnly')}</option>
                  <option value="both">{t('mp.planAndActual')}</option>
                  <option value="plan-or-actual">{t('mp.planOrActual')}</option>
                  <option value="empty">{t('mp.emptySchedule')}</option>
                </select>
                </div>
                <div className="w-full sm:w-auto min-w-[180px] relative" ref={picDropdownRef}>
                <label className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5"><Users size={14} /> {t('mp.searchPic')}</label>
                <div onClick={() => setIsPicDropdownOpen(!isPicDropdownOpen)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white cursor-pointer flex justify-between items-center hover:border-slate-300">
                  <span className={isAllPicsSelected ? "text-slate-800 font-medium" : (selectedPICs.length === 0 ? "text-slate-400 truncate" : "text-slate-800 font-medium")}>{isAllPicsSelected ? t('mp.allPics') : (selectedPICs.length === 0 ? t('mp.noneSelected') : t('mp.nSelected', { n: selectedPICs.length }))}</span><ChevronDown size={16} className={`text-slate-400 transition-transform ${isPicDropdownOpen ? 'rotate-180' : ''}`} />
                </div>
                {isPicDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-[70] max-h-60 overflow-y-auto">
                    {allPICs.length === 0 ? <div className="p-3 text-center text-sm text-slate-400 italic">{t('mp.noPicsFound')}</div> : (
                      <div className="p-1">
                        <div onClick={(e) => { 
                          e.stopPropagation(); 
                          startTransition(() => {
                            if (!isAllPicsSelected) {
                              setIsAllPicsSelected(true);
                              setSelectedPICs([]); 
                            } else {
                              setIsAllPicsSelected(false);
                              setSelectedPICs([]);
                            }
                          });
                        }} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer border-b border-slate-100">
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${isAllPicsSelected ? 'bg-blue-600 border-blue-600' : 'border-slate-300'}`}>{isAllPicsSelected && <Check size={12} className="text-white" strokeWidth={3} />}</div><span className="text-sm font-semibold text-slate-800">{t('mp.allPics')}</span>
                        </div>
                        {allPICs.map(pic => {
                          const isChecked = isAllPicsSelected || selectedPICs.includes(pic);
                          return (
                            <div key={pic} onClick={(e) => { 
                              e.stopPropagation(); 
                              startTransition(() => {
                                if (isAllPicsSelected) {
                                  setIsAllPicsSelected(false);
                                  setSelectedPICs([pic]);
                                } else {
                                  const newSelected = selectedPICs.includes(pic) ? selectedPICs.filter(p => p !== pic) : [...selectedPICs, pic];
                                  if (newSelected.length === allPICs.length) {
                                    setIsAllPicsSelected(true);
                                    setSelectedPICs([]);
                                  } else {
                                    setSelectedPICs(newSelected);
                                  }
                                }
                              });
                            }} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer">
                              <div className={`w-4 h-4 rounded border flex items-center justify-center ${isChecked ? 'bg-blue-600 border-blue-600' : 'border-slate-300'}`}>{isChecked && <Check size={12} className="text-white" strokeWidth={3} />}</div><span className="text-sm text-slate-700 truncate">{pic === 'No PIC' ? t('mp.noPic') : pic}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
                <div className="flex items-center gap-2 h-9">
                  <input type="checkbox" id="childOnly" checked={showOnlyChildren} onChange={(e) => startTransition(() => { setShowOnlyChildren(e.target.checked); })} className="w-4 h-4 text-blue-600 rounded border-slate-300 cursor-pointer" />
                  <label htmlFor="childOnly" className="text-sm font-medium text-slate-700 cursor-pointer">{t('mp.child')}</label>
                </div>
                <div className="flex items-end"><button onClick={() => { startTransition(() => { const defaults = getInitialDates(); setStartPeriod(`${defaults.sYear}-${String(MONTH_NAMES.indexOf(defaults.sMonth) + 1).padStart(2, '0')}`); setEndPeriod(`${defaults.eYear}-${String(MONTH_NAMES.indexOf(defaults.eMonth) + 1).padStart(2, '0')}`); setSearchInput(''); setSearchTerm(''); setSelectedPICs([]); setIsAllPicsSelected(true); setFilterType('all'); setShowOnlyChildren(false); setTasks(prev => prev.map(t => ({...t, isExpanded: true}))); }); }} className="flex items-center justify-center gap-1.5 h-9 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium border border-slate-200"><RefreshCw size={14} /> {t('mp.reset')}</button></div>
              </div>
            )}
          </div>

          {dataLoaded && sheets.length > 0 && (
            <SheetTabs sheets={sheets} activeId={activeSheetId} counts={sheetCounts}
              onSelect={selectSheet} onAdd={addSheet} onRename={renameSheet} onDelete={deleteSheet} />
          )}

          {!dataLoaded ? (
            <div className="flex-1 w-full flex flex-col items-center justify-center p-12 bg-white rounded-xl shadow-sm border border-slate-200"><Loader2 size={32} className="animate-spin text-blue-500 mb-4" /><p className="text-slate-600 font-medium">{syncStatus === 'Error' ? t('mp.loadFailed') : t('mp.loading')}</p></div>
          ) : (
          <div className={`flex-1 min-h-0 w-full overflow-auto bg-white rounded-xl shadow-sm border border-slate-200 relative z-10 transition-opacity duration-200 ${isPending ? 'opacity-50' : 'opacity-100'}`}>
            <table className="border-separate border-spacing-0 min-w-max w-full">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs">
                  <th className="sticky top-0 left-0 bg-slate-100 p-2 border-b border-r border-slate-200 text-center whitespace-nowrap z-[50] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] font-semibold" style={{ width: currentTaskWidth, minWidth: currentTaskWidth, maxWidth: currentTaskWidth }}>
                    {t('mp.activityHeader')} <div onMouseDown={(e) => startResize(e, 'task')} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500 z-30 touch-none" />
                  </th>
                  <th className="sticky top-0 bg-slate-100 p-2 border-b border-r border-slate-200 text-center font-semibold z-[45] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]" style={{ width: currentRowWidth, minWidth: currentRowWidth, maxWidth: currentRowWidth, left: currentTaskWidth }}>
                    {t('mp.planActual')} <div onMouseDown={(e) => startResize(e, 'row')} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500 z-30 touch-none" />
                  </th>
                  {columns.map(col => (
                    <th key={`${col.year}-${col.month}`} className="sticky top-0 bg-slate-100 p-2 border-b border-r border-slate-200 text-center z-[40]" style={{ width: colWidths[col.key] || 60, minWidth: colWidths[col.key] || 60, maxWidth: colWidths[col.key] || 60 }}>
                      <div className="text-[10px] text-slate-500">{col.year}</div><div className="text-xs font-bold">{t('month.' + col.month)}</div><div onMouseDown={(e) => startResize(e, col.key)} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500 z-30 touch-none" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleTasks.length === 0 ? <tr><td colSpan={2 + columns.length} className="p-8 text-center text-slate-400">{t('mp.noActivities')}</td></tr> : 
                 visibleTasks.map((task) => (
                    <TaskRow 
                      key={task.id} 
                      task={task}
                      hasChildren={!!taskRelations.childrenCount[task.id]}
                      isTarget={dragOverRowTarget?.id === task.id}
                      dropPos={dragOverRowTarget?.position}
                      isDraggingThis={draggingRowId === task.id}
                      currentTaskWidth={currentTaskWidth}
                      currentRowWidth={currentRowWidth}
                      columns={columns}
                      computedTaskCell={computedCells[task.id] || { plan: {}, actual: {} }}
                      acts={rowActions}
                    />
                 ))
                }
              </tbody>
            </table>
          </div>
          )}

          {tooltip && (
            <div className="fixed z-[100] flex flex-col bg-[#0f172a] text-white text-xs rounded-lg p-3 w-56 shadow-2xl transform -translate-x-1/2 -translate-y-full border border-[#334155] pointer-events-auto" style={{ top: tooltip.y - 10, left: tooltip.x }} onMouseEnter={() => { if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current); }} onMouseLeave={hideTooltip}>
              {tooltip.isTask ? <><div className="font-bold border-b border-[#334155] pb-2 mb-2 truncate text-blue-300">{tooltip.title}</div><div className="whitespace-pre-wrap">{tooltip.remarks}</div></> : <><div className="font-bold border-b border-[#334155] pb-2 mb-2 text-blue-300">PIC: {tooltip.pics?.length > 0 ? tooltip.pics.join(', ') : '-'}</div><div className="whitespace-pre-wrap">{tooltip.remarks}</div></>}
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-[#0f172a]"></div>
            </div>
          )}
          
          {cellDetailModal && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Layers size={16} className="text-blue-600"/>
                    {t('mp.cellDetails')}
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full uppercase tracking-wider ml-1">
                      {t('mp.' + cellDetailModal.type)} • {cellDetailModal.monthKey ? `${t('month.' + cellDetailModal.monthKey.split('-')[1])} ${cellDetailModal.monthKey.split('-')[0]}` : ''}
                    </span>
                  </h3>
                  <button onClick={() => setCellDetailModal(null)} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">PIC <span className="text-red-500">*</span></label>
                    {(() => {
                      const selected = cellDetailModal.picInput.split(',').map(p => p.trim()).filter(Boolean);
                      const options = picMaster.filter(p => !p.disabled || selected.includes(p.initials));
                      const toggle = (ini) => setCellDetailModal({ ...cellDetailModal, error: '', picInput: (selected.includes(ini) ? selected.filter(x => x !== ini) : [...selected, ini]).join(', ') });
                      return (
                        <div className={`flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border rounded-lg ${cellDetailModal.error ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-200'}`}>
                          {options.length === 0 && <span className="text-xs text-slate-400">{t('mp.noPicsAvailable')}</span>}
                          {options.map(p => (
                            <button type="button" key={p.initials} title={p.fullName || p.initials} onClick={() => toggle(p.initials)} className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${selected.includes(p.initials) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{p.initials}</button>
                          ))}
                        </div>
                      );
                    })()}
                    {cellDetailModal.error && <p className="text-red-500 text-xs mt-1.5 font-medium">{cellDetailModal.error}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">{t('mp.remarks')}</label>
                    <textarea value={cellDetailModal.remarks} onChange={(e) => setCellDetailModal({...cellDetailModal, remarks: e.target.value})} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-blue-500 resize-none" rows={3} />
                  </div>
                </div>
                <div className="p-4 border-t bg-slate-50 flex justify-between gap-2">
                  <div>{cellDetailModal.isFilled && <button onClick={clearCellDetails} className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-1.5"><Trash2 size={14}/> {t('mp.clear')}</button>}</div>
                  <div className="flex gap-2"><button onClick={() => setCellDetailModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">{t('common.cancel')}</button><button onClick={saveCellDetails} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">{t('common.save')}</button></div>
                </div>
              </div>
            </div>
          )}
          
          {taskRemarkModal && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50"><h3 className="font-semibold text-slate-800 flex items-center gap-2"><MessageSquare size={16} className="text-blue-600"/>{t('mp.activityRemarks')}</h3><button onClick={() => setTaskRemarkModal(null)} className="text-slate-400 hover:text-slate-700"><X size={18} /></button></div>
                <div className="p-5"><label className="block text-xs font-semibold text-slate-500 mb-2">{t('mp.remarks')}</label><textarea value={taskRemarkModal.remarks} onChange={(e) => setTaskRemarkModal({...taskRemarkModal, remarks: e.target.value})} className="w-full px-3 py-3 border border-slate-200 rounded-lg text-sm outline-none focus:ring-blue-500 resize-none" rows={6} /></div>
                <div className="p-4 border-t bg-slate-50 flex justify-end gap-2"><button onClick={() => setTaskRemarkModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">{t('common.cancel')}</button><button onClick={saveTaskRemarks} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">{t('common.save')}</button></div>
              </div>
            </div>
          )}
        </div>
      );
    }
