'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useT } from '@/components/I18nProvider';
import SheetTabs, { nextSheetId } from '@/components/SheetTabs';

    

    // --- Icon Components ---
    const IconProps = { fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24" };
    
    const ChevronRight = ({ className }) => <svg {...IconProps} className={className}><polyline points="9 18 15 12 9 6"></polyline></svg>;
    const ChevronDown = ({ className }) => <svg {...IconProps} className={className}><polyline points="6 9 12 15 18 9"></polyline></svg>;
    const ChevronsDown = ({ className }) => <svg {...IconProps} className={className}><polyline points="7 13 12 18 17 13"></polyline><polyline points="7 6 12 11 17 6"></polyline></svg>;
    const ChevronsUp = ({ className }) => <svg {...IconProps} className={className}><polyline points="17 11 12 6 7 11"></polyline><polyline points="17 18 12 13 7 18"></polyline></svg>;
    const Plus = ({ className }) => <svg {...IconProps} className={className}><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>;
    const CheckCircle2 = ({ className }) => <svg {...IconProps} className={className}><circle cx="12" cy="12" r="10"></circle><polyline points="9 12 11 14 15 10"></polyline></svg>;
    const Circle = ({ className }) => <svg {...IconProps} className={className}><circle cx="12" cy="12" r="10"></circle></svg>;
    const Timer = ({ className }) => <svg {...IconProps} className={className}><line x1="10" y1="2" x2="14" y2="2"></line><line x1="12" y1="14" x2="15" y2="11"></line><circle cx="12" cy="14" r="8"></circle></svg>;
    const LayoutTemplate = ({ className }) => <svg {...IconProps} className={className}><rect x="3" y="3" width="18" height="7" rx="2" ry="2"></rect><rect x="3" y="14" width="9" height="7" rx="2" ry="2"></rect><rect x="16" y="14" width="5" height="7" rx="2" ry="2"></rect></svg>;
    const Users = ({ className }) => <svg {...IconProps} className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>;
    const Trash2 = ({ className }) => <svg {...IconProps} className={className}><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>;
    const Pencil = ({ className }) => <svg {...IconProps} className={className}><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>;
    
    const Copy = ({ className }) => <svg {...IconProps} className={className}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>;
    const SearchIcon = ({ className }) => <svg {...IconProps} className={className}><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
    const Maximize2 = ({ className }) => <svg {...IconProps} className={className}><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>;
    const Minimize2 = ({ className }) => <svg {...IconProps} className={className}><polyline points="4 14 10 14 10 20"></polyline><polyline points="20 10 14 10 14 4"></polyline><line x1="14" y1="10" x2="21" y2="3"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>;
    const SlidersHorizontal = ({ className }) => <svg {...IconProps} className={className}><line x1="21" y1="4" x2="14" y2="4"></line><line x1="10" y1="4" x2="3" y2="4"></line><line x1="21" y1="12" x2="12" y2="12"></line><line x1="8" y1="12" x2="3" y2="12"></line><line x1="21" y1="20" x2="16" y2="20"></line><line x1="12" y1="20" x2="3" y2="20"></line><line x1="14" y1="2" x2="14" y2="6"></line><line x1="8" y1="10" x2="8" y2="14"></line><line x1="16" y1="18" x2="16" y2="22"></line></svg>;
    const FilterIcon = ({ className }) => <svg {...IconProps} className={className}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>;
    const AlertCircle = ({ className }) => <svg {...IconProps} className={className}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>;
    const PauseCircle = ({ className }) => <svg {...IconProps} className={className}><circle cx="12" cy="12" r="10"></circle><line x1="10" y1="15" x2="10" y2="9"></line><line x1="14" y1="15" x2="14" y2="9"></line></svg>;
    const XCircle = ({ className }) => <svg {...IconProps} className={className}><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>;
    const Eye = ({ className }) => <svg {...IconProps} className={className}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>;
    const Cloud = ({ className }) => <svg {...IconProps} className={className}><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>;
    const Info = ({ className }) => <svg {...IconProps} className={className}><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>;
    const GripVertical = ({ className }) => <svg {...IconProps} className={className}><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle></svg>;
    const ListTodo = ({ className }) => <svg {...IconProps} className={className}><rect x="3" y="5" width="6" height="6" rx="1"></rect><path d="m3 17 2 2 4-4"></path><path d="M13 6h8"></path><path d="M13 12h8"></path><path d="M13 18h8"></path></svg>;

    const API = '/api/modules/ip-task-management/tasks';
    const toLogin = () => { window.location.href = '/login'; return new Promise(() => {}); };
    const apiLoad = async () => {
      const res = await fetch(API, { cache: 'no-store' });
      if (res.status === 401) return toLogin();
      if (!res.ok) throw new Error('load failed');
      return res.json();
    };
    const apiSave = async (tree, sheets) => {
      const res = await fetch(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sheets, tasks: tree }) });
      if (res.status === 401) return toLogin();
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || 'save failed'); }
    };

    // ID standar: bilangan bulat berurutan 1-9999 (maks+1; jika sudah 9999, pakai nomor kosong terkecil)
    const MAX_ID = 9999;
    const createIdAllocator = (tree) => {
      const used = new Set();
      (function walk(ns) { ns.forEach((n) => { used.add(Number(n.id)); if (n.children) walk(n.children); }); })(tree);
      let cursor = used.size ? Math.max(...used) : 0;
      const next = () => {
        for (let n = cursor + 1; n <= MAX_ID; n++) if (!used.has(n)) { used.add(n); cursor = n; return String(n); }
        for (let n = 1; n <= MAX_ID; n++) if (!used.has(n)) { used.add(n); cursor = n; return String(n); }
        return null;
      };
      next.remaining = MAX_ID - used.size;
      return next;
    };

    const countNodes = (nodes) => nodes.reduce((sum, n) => sum + 1 + (n.children ? countNodes(n.children) : 0), 0);

    const serializeTasks = (nodes) => nodes.map((n) => ({
      ...n,
      segments: (n.segments || []).map((sg) => ({ date: formatForInput(sg.date), hours: sg.hours, remarks: sg.remarks || '' })),
      children: n.children ? serializeTasks(n.children) : [],
    }));

    const findNodeById = (nodes, id) => {
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = findNodeById(node.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    const restoreDates = (nodes) => {
      return nodes.map(node => {
        let updatedNode = { ...node };
        if (updatedNode.segments && Array.isArray(updatedNode.segments)) {
          updatedNode.segments = updatedNode.segments.map(seg => ({
            ...seg,
            date: parseLocal(String(seg.date).slice(0, 10))
          }));
        }
        if (updatedNode.children && Array.isArray(updatedNode.children)) {
          updatedNode.children = restoreDates(updatedNode.children);
        }
        return updatedNode;
      });
    };

    const parseLocal = (ymd) => {
      if (!ymd) return new Date();
      const [y, m, d] = ymd.split('-');
      return new Date(y, m - 1, d);
    };

    const getDaysArray = (start, end) => {
      const arr = [];
      let dt = new Date(start);
      while (dt <= end) {
        arr.push(new Date(dt));
        dt.setDate(dt.getDate() + 1);
      }
      return arr;
    };

    const isSameDay = (date1, date2) => {
      return date1.getFullYear() === date2.getFullYear() &&
             date1.getMonth() === date2.getMonth() &&
             date1.getDate() === date2.getDate();
    };

    const formatDate = (date, locale = 'en-US') => {
      return date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const formatForInput = (date) => {
      const d = new Date(date);
      let month = '' + (d.getMonth() + 1);
      let day = '' + d.getDate();
      const year = d.getFullYear();
      if (month.length < 2) month = '0' + month;
      if (day.length < 2) day = '0' + day;
      return [year, month, day].join('-');
    };

    const CELL_WIDTH = 40;

    const STATUSES = [
      { value: 'plan', label: 'Plan', color: 'bg-slate-300 hover:bg-slate-400', text: 'text-slate-600', icon: Circle },
      { value: 'todo', label: 'To Do', color: 'bg-blue-300 hover:bg-blue-400', text: 'text-blue-600', icon: Circle },
      { value: 'on-progress', label: 'On Progress', color: 'bg-amber-400 hover:bg-amber-500', text: 'text-amber-600', icon: Timer },
      { value: 'waiting', label: 'Waiting/Blocked', color: 'bg-red-400 hover:bg-red-500', text: 'text-red-600', icon: AlertCircle },
      { value: 'in-review', label: 'In Review', color: 'bg-purple-400 hover:bg-purple-500', text: 'text-purple-600', icon: Eye },
      { value: 'done', label: 'Done', color: 'bg-emerald-400 hover:bg-emerald-500', text: 'text-emerald-600', icon: CheckCircle2 },
      { value: 'postponed', label: 'Postponed', color: 'bg-orange-400 hover:bg-orange-500', text: 'text-orange-600', icon: PauseCircle },
      { value: 'cancelled', label: 'Cancelled', color: 'bg-gray-500 hover:bg-gray-600', text: 'text-slate-600', icon: XCircle },
    ];
    
    const ALL_STATUS_OPTIONS = [
      { value: '', label: 'No Status', color: 'bg-slate-100 hover:bg-slate-200', text: 'text-slate-400', icon: Circle },
      ...STATUSES
    ];

    const getStatusConfig = (val) => STATUSES.find(s => s.value === val) || { value: '', label: 'No Status', color: 'bg-slate-100 hover:bg-slate-200', text: 'text-slate-400', icon: Circle };

    export default function TaskManagement() {
      const t = useT();
      const [picMaster, setPicMaster] = useState([]); // master PIC bersama (core.users)
      const [loadError, setLoadError] = useState(false);
      // tasks = pohon SELURUH tugas (semua sheet) = yang disimpan ke server; tugas utama (root) membawa sheetId.
      // sheetTasks = hanya root milik sheet aktif; seluruh tampilan/filter memakai sheetTasks, sedangkan
      // operasi ubah/pindah/duplikat tetap bekerja pada `tasks` penuh (ID unik lintas sheet).
      const [tasks, setTasks] = useState([]);
      const [sheets, setSheets] = useState([]);
      const [activeSheetId, setActiveSheetId] = useState(null);
      const sheetTasks = useMemo(() => tasks.filter((r) => r.sheetId === activeSheetId), [tasks, activeSheetId]);
      const sheetCounts = useMemo(() => { const c = {}; tasks.forEach((r) => { c[r.sheetId] = (c[r.sheetId] || 0) + countNodes([r]); }); return c; }, [tasks]);

      // ---- tata letak: filter bisa diciutkan & mode layar penuh agar tabel tugas seluas mungkin ----
      const rootRef = useRef(null);
      const [showFilters, setShowFilters] = useState(false);
      const [isFullscreen, setIsFullscreen] = useState(false); // fullscreen browser asli
      const [pseudoFocus, setPseudoFocus] = useState(false);  // cadangan bila Fullscreen API tidak tersedia
      useEffect(() => { try { setShowFilters(localStorage.getItem('ipis.tm.filters') === '1'); } catch {} }, []);
      const toggleFilters = () => setShowFilters((v) => { const n = !v; try { localStorage.setItem('ipis.tm.filters', n ? '1' : '0'); } catch {} return n; });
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
      
      const [isDataLoaded, setIsDataLoaded] = useState(false);
      const [saveStatus, setSaveStatus] = useState('saved');
      const initialLoadRef = useRef(true);
      const [toasts, setToasts] = useState([]);

      const [modalState, setModalState] = useState({ isOpen: false, type: null, parentId: null, taskId: null });
      const [summaryModalOpen, setSummaryModalOpen] = useState(false);
      
      const getTodayStr = () => formatForInput(new Date());
      const getEndStr = () => {
        const d = new Date();
        d.setDate(d.getDate() + 11);
        return formatForInput(d);
      };

      const DEFAULT_STATUS_FILTER = ['', 'plan', 'todo', 'on-progress', 'waiting', 'in-review'];

      const [filterStart, setFilterStart] = useState(getTodayStr);
      const [filterEnd, setFilterEnd] = useState(getEndStr);
      const [filterDueDate, setFilterDueDate] = useState('');
      const [filterPic, setFilterPic] = useState(null); 
      const [filterName, setFilterName] = useState('');
      const [filterStatus, setFilterStatus] = useState(DEFAULT_STATUS_FILTER);
      
      const [filterActive, setFilterActive] = useState(false);
      const [filterChildOnly, setFilterChildOnly] = useState(false);
      
      const resetFilters = () => {
        setFilterStart(getTodayStr());
        setFilterEnd(getEndStr());
        setFilterDueDate('');
        setFilterPic(null);
        setFilterName('');
        setFilterStatus(DEFAULT_STATUS_FILTER);
        setFilterActive(false);
        setFilterChildOnly(false);
      };

      const [isStatusFilterOpen, setIsStatusFilterOpen] = useState(false);
      const statusFilterRef = useRef(null);
      const [isPicFilterOpen, setIsPicFilterOpen] = useState(false);
      const picFilterRef = useRef(null);

      const [draggedId, setDraggedId] = useState(null);
      const [dragOverId, setDragOverId] = useState(null);
      const [dropPosition, setDropPosition] = useState(null);
      const [hoveredRowId, setHoveredRowId] = useState(null);

      const [taskName, setTaskName] = useState('');
      const [taskPic, setTaskPic] = useState('');
      const [taskDueDate, setTaskDueDate] = useState('');
      const [taskStatus, setTaskStatus] = useState('');
      const [taskRemarks, setTaskRemarks] = useState('');
      
      const [segmentDate, setSegmentDate] = useState('');
      const [segmentHours, setSegmentHours] = useState('');
      const [segmentRemarks, setSegmentRemarks] = useState('');

      const [activeChecklists, setActiveChecklists] = useState([]);
      const [newChecklistItem, setNewChecklistItem] = useState('');

      const [colWidths, setColWidths] = useState({ name: null, dueDate: null, progress: null, status: null });
      const [resizingCol, setResizingCol] = useState(null);

      const showToast = (message, type = 'success') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
      };

      useEffect(() => {
        const handleClickOutside = (event) => {
          if (statusFilterRef.current && !statusFilterRef.current.contains(event.target)) setIsStatusFilterOpen(false);
          if (picFilterRef.current && !picFilterRef.current.contains(event.target)) setIsPicFilterOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
      }, []);
      
      useEffect(() => {
        let cancelled = false;
        setIsDataLoaded(false);
        fetch('/api/core/pics', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then((p) => { if (!cancelled) setPicMaster(p); }).catch(() => {});
        apiLoad().then(data => {
          if (cancelled) return;
          const loadedSheets = Array.isArray(data?.sheets) ? data.sheets : [];
          let remembered = null; try { remembered = Number(localStorage.getItem('ipis.tm.sheet')); } catch {}
          const initial = loadedSheets.find((x) => x.id === remembered) ?? loadedSheets[0];
          setTasks(restoreDates(Array.isArray(data?.tasks) ? data.tasks : []));
          setSheets(loadedSheets);
          setActiveSheetId(initial ? initial.id : null);
          setIsDataLoaded(true);
        }).catch(err => {
          console.error('Error loading tasks:', err);
          if (cancelled) return;
          // isDataLoaded sengaja tetap false: mencegah simpan otomatis menimpa database dengan data kosong
          setLoadError(true);
          showToast(t('tm.loadFailed'), 'error');
        });
        return () => { cancelled = true; };
      }, []);

      useEffect(() => {
        if (!isDataLoaded) return; 
        if (initialLoadRef.current) {
          initialLoadRef.current = false;
          return;
        }

        setSaveStatus('saving');
        const timer = setTimeout(() => {
          const payloadToSend = serializeTasks(tasks);
          apiSave(payloadToSend, sheets).then(() => {
            setSaveStatus('saved');
            showToast(t('tm.saved'));
          }).catch(err => {
            console.error("Error saving tasks:", err);
            setSaveStatus('error');
            showToast(err?.message && !/^save failed$/.test(err.message) ? err.message : t('tm.saveFailed'), 'error');
          });
        }, 1200);

        return () => clearTimeout(timer);
      }, [tasks, sheets, isDataLoaded]);

      const timelineDays = useMemo(() => {
        return getDaysArray(parseLocal(filterStart), parseLocal(filterEnd));
      }, [filterStart, filterEnd]);

      const handleResizeStart = (e, colKey) => {
        e.preventDefault();
        e.stopPropagation();
        const thElement = e.currentTarget.parentElement;
        const currentWidth = thElement.getBoundingClientRect().width;
        setResizingCol({ key: colKey, startX: e.clientX, startWidth: currentWidth });
        setColWidths(prev => ({ ...prev, [colKey]: currentWidth }));
      };

      useEffect(() => {
        if (!resizingCol) return;
        const handleMouseMove = (e) => {
          const delta = e.clientX - resizingCol.startX;
          const newWidth = Math.max(50, resizingCol.startWidth + delta);
          setColWidths(prev => ({ ...prev, [resizingCol.key]: newWidth }));
        };
        const handleMouseUp = () => setResizingCol(null);

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
        };
      }, [resizingCol, colWidths]);

      const allUniquePics = useMemo(() => {
        const pics = new Set();
        const traverse = (nodes) => {
          nodes.forEach(node => {
            const isLeafNode = !node.children || node.children.length === 0;
            if (isLeafNode) {
              if (node.pic && node.pic.trim() !== '') {
                node.pic.split(',').forEach(p => {
                  const trimmed = p.trim();
                  if (trimmed) pics.add(trimmed);
                });
              } else {
                pics.add('No PIC');
              }
            }
            if (node.children) traverse(node.children);
          });
        };
        traverse(sheetTasks);
        return Array.from(pics).sort((a, b) => a === 'No PIC' ? -1 : (b === 'No PIC' ? 1 : a.localeCompare(b)));
      }, [sheetTasks]);

      const getFilteredTree = (nodes) => {
        if (filterPic === null && !filterName.trim() && filterStatus === null && !filterDueDate && !filterActive && !filterChildOnly) return nodes;
        
        const termName = filterName.toLowerCase().trim();
        const startD = parseLocal(filterStart);
        const endD = parseLocal(filterEnd);
        startD.setHours(0,0,0,0);
        endD.setHours(23,59,59,999);

        return nodes.map(node => {
          const filteredChildren = getFilteredTree(node.children || []);
          const isLeafNode = !node.children || node.children.length === 0;
          
          let matchesPic = true;
          if (filterPic !== null) {
            if (isLeafNode) {
              let nodePics = (node.pic || '').split(',').map(p => p.trim()).filter(Boolean);
              if (nodePics.length === 0) nodePics.push('No PIC');
              matchesPic = filterPic.some(p => nodePics.includes(p));
            } else {
              matchesPic = false;
            }
          }
          
          const matchesName = termName ? (node.name || '').toLowerCase().includes(termName) : true;
          
          let matchesStatus = true;
          if (filterStatus !== null) {
            if (isLeafNode) {
               matchesStatus = filterStatus.includes(node.status || '');
            } else {
               matchesStatus = false;
            }
          }
          
          let matchesDueDate = true;
          if (filterDueDate) {
            if (isLeafNode) {
              matchesDueDate = node.dueDate ? node.dueDate <= filterDueDate : false;
            } else {
              matchesDueDate = false;
            }
          }
          
          let matchesActive = true;
          if (filterActive) {
            if (isLeafNode) {
              matchesActive = (node.segments || []).some(seg => {
                return seg.date >= startD && seg.date <= endD && (Number(seg.hours) >= 0);
              });
            } else {
              matchesActive = false;
            }
          }
          
          let matchesChildOnly = true;
          if (filterChildOnly) {
            matchesChildOnly = isLeafNode;
          }
          
          const isMatch = matchesPic && matchesName && matchesStatus && matchesDueDate && matchesActive && matchesChildOnly;
          
          if (isMatch || filteredChildren.length > 0) {
            return { ...node, children: filteredChildren };
          }
          return null;
        }).filter(Boolean);
      };

      const filteredTasksTree = useMemo(() => getFilteredTree(sheetTasks), [sheetTasks, filterPic, filterName, filterStatus, filterDueDate, filterActive, filterChildOnly, filterStart, filterEnd]);

      const calculateProgress = (checklists) => {
        if (!checklists || checklists.length === 0) return 0;
        const completed = checklists.filter(c => c.isCompleted).length;
        return Math.round((completed / checklists.length) * 100);
      };

      const getTaskTotal = (task) => {
        const startD = parseLocal(filterStart);
        const endD = parseLocal(filterEnd);
        startD.setHours(0,0,0,0);
        endD.setHours(23,59,59,999);

        let total = (task.segments || []).reduce((sum, seg) => {
          if (seg.date >= startD && seg.date <= endD) {
            return sum + (Number(seg.hours) || 0);
          }
          return sum;
        }, 0);

        if (task.children) {
          total += task.children.reduce((sum, child) => sum + getTaskTotal(child), 0);
        }
        return total;
      };

      const dailyTotals = useMemo(() => {
        const totals = {};
        const traverse = (node) => {
          (node.segments || []).forEach(seg => {
            const dateStr = formatForInput(seg.date);
            totals[dateStr] = (totals[dateStr] || 0) + (Number(seg.hours) || 0);
          });
          if (node.children) node.children.forEach(traverse);
        };
        filteredTasksTree.forEach(traverse);
        return totals;
      }, [filteredTasksTree]);

      const getPicTotals = useMemo(() => {
        const totals = {};
        const startD = parseLocal(filterStart);
        const endD = parseLocal(filterEnd);
        startD.setHours(0,0,0,0);
        endD.setHours(23,59,59,999);

        const traverse = (node) => {
          const nodeTotal = (node.segments || []).reduce((sum, seg) => {
            if (seg.date >= startD && seg.date <= endD) {
              return sum + (Number(seg.hours) || 0);
            }
            return sum;
          }, 0);

          if (nodeTotal > 0) {
            const isLeafNode = !node.children || node.children.length === 0;
            if (isLeafNode) {
              const picsArray = (node.pic || '').split(',').map(p => p.trim()).filter(Boolean);
              if (picsArray.length === 0) picsArray.push('No PIC');
              picsArray.forEach(picName => {
                totals[picName] = (totals[picName] || 0) + nodeTotal;
              });
            }
          }
          
          if (node.children) {
            node.children.forEach(traverse);
          }
        };
        filteredTasksTree.forEach(traverse);
        return Object.entries(totals).sort((a, b) => a[1] === b[1] ? 0 : b[1] - a[1]); 
      }, [filteredTasksTree, filterStart, filterEnd]);

      const flattenTasks = (taskList, depth = 0, parentName = '') => {
        let result = [];
        taskList.forEach(task => {
          const totalHours = getTaskTotal(task);
          const isLeafNode = !task.children || task.children.length === 0;
          
          if (filterChildOnly) {
            if (isLeafNode) result.push({ ...task, depth, totalHours, parentName });
            if (task.children && task.children.length > 0) result = result.concat(flattenTasks(task.children, depth + 1, task.name));
          } else {
            result.push({ ...task, depth, totalHours, parentName });
            if (task.isExpanded && task.children && task.children.length > 0) {
              result = result.concat(flattenTasks(task.children, depth + 1, task.name));
            }
          }
        });
        return result;
      };

      const visibleTasks = useMemo(() => flattenTasks(filteredTasksTree), [filteredTasksTree, filterStart, filterEnd, filterChildOnly]);

      const toggleExpand = (id) => {
        const updateNode = (nodes) => nodes.map(node => {
            if (node.id === id) return { ...node, isExpanded: !node.isExpanded };
            if (node.children) return { ...node, children: updateNode(node.children) };
            return node;
          });
        setTasks(updateNode(tasks));
      };

      const expandAll = () => {
        const updateNode = (nodes) => nodes.map(n => ({...n, isExpanded: true, children: n.children ? updateNode(n.children) : []}));
        setTasks(updateNode(tasks));
      };
      
      const collapseAll = () => {
        const updateNode = (nodes) => nodes.map(n => ({...n, isExpanded: false, children: n.children ? updateNode(n.children) : []}));
        setTasks(updateNode(tasks));
      };

      const updateTaskStatus = (id, newStatus) => {
        const updateNode = (nodes) => nodes.map(node => {
            if (node.id === id) return { ...node, status: newStatus };
            if (node.children) return { ...node, children: updateNode(node.children) };
            return node;
          });
        setTasks(updateNode(tasks));
      }

      const handleDragStart = (e, taskId) => setDraggedId(taskId);
      const handleDragOver = (e, taskId) => {
        e.preventDefault();
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const height = rect.height;
        let position = 'child';
        if (y < height * 0.3) position = 'before';
        else if (y > height * 0.7) position = 'after';
        setDragOverId(taskId);
        setDropPosition(position);
      };
      const handleDragEnd = () => { setDraggedId(null); setDragOverId(null); setDropPosition(null); };

      const handleDrop = (e, targetId) => {
        e.preventDefault();
        e.stopPropagation();
        if (!draggedId || draggedId === targetId) { handleDragEnd(); return; }

        let draggedNode = null;
        const findNode = (nodes) => {
          for (const n of nodes) {
            if (n.id === draggedId) draggedNode = n;
            if (n.children) findNode(n.children);
          }
        };
        findNode(tasks);

        const isDescendant = (node, tId) => {
          if (!node.children) return false;
          for (const child of node.children) {
            if (child.id === tId) return true;
            if (isDescendant(child, tId)) return true;
          }
          return false;
        };

        if (draggedNode && isDescendant(draggedNode, targetId)) {
          showToast(t('tm.cannotMove'), 'error');
          handleDragEnd();
          return;
        }

        let nodeToMove = null;
        const removeNode = (nodes) => {
          return nodes.filter(n => {
            if (n.id === draggedId) { nodeToMove = { ...n, sheetId: activeSheetId }; return false; }
            return true;
          }).map(n => ({ ...n, children: n.children ? removeNode(n.children) : [] }));
        };

        const tasksAfterRemoval = removeNode(tasks);
        if (!nodeToMove) { handleDragEnd(); return; }

        const insertNode = (nodes) => {
          let newNodes = [];
          for (const n of nodes) {
            if (n.id === targetId) {
              if (dropPosition === 'before') {
                newNodes.push(nodeToMove);
                newNodes.push({ ...n, children: n.children ? insertNode(n.children) : [] });
              } else if (dropPosition === 'after') {
                newNodes.push({ ...n, children: n.children ? insertNode(n.children) : [] });
                newNodes.push(nodeToMove);
              } else if (dropPosition === 'child') {
                const children = n.children ? [...n.children] : [];
                children.push(nodeToMove);
                newNodes.push({ ...n, children: children, isExpanded: true });
              }
            } else {
               newNodes.push({ ...n, children: n.children ? insertNode(n.children) : [] });
            }
          }
          return newNodes;
        };

        setTasks(insertNode(tasksAfterRemoval));
        handleDragEnd();
      };

      const handleDuplicateTask = (taskId) => {
        const alloc = createIdAllocator(tasks);
        const cloneTaskNode = (node) => {
          const newNode = {
            ...node,
            id: alloc(),
            name: node.name + ' (Copy)',
            checklists: node.checklists ? JSON.parse(JSON.stringify(node.checklists)) : [],
            segments: node.segments ? node.segments.map(seg => ({ ...seg, date: new Date(seg.date) })) : []
          };
          if (node.children && node.children.length > 0) {
            newNode.children = node.children.map(child => cloneTaskNode(child));
          }
          return newNode;
        };
        const nodeToClone = findNodeById(tasks, taskId);
        if (!nodeToClone) return;
        const countNodes = (n) => 1 + (n.children || []).reduce((sum, c) => sum + countNodes(c), 0);
        if (alloc.remaining < countNodes(nodeToClone)) { showToast(t('tm.idFull'), 'error'); return; }
        const clonedNode = cloneTaskNode(nodeToClone);
        const insertAfterId = (nodes) => {
          let newNodes = [];
          for (const n of nodes) {
            newNodes.push(n);
            if (n.id === taskId) newNodes.push(clonedNode);
            else if (n.children && n.children.length > 0) newNodes[newNodes.length - 1].children = insertAfterId(n.children);
          }
          return newNodes;
        };
        setTasks(insertAfterId(tasks));
      };

      const handleSaveTask = () => {
        const cleanPic = (taskPic || '').split(',').map(p => p.trim()).filter(Boolean).join(', ');
        if (isLeafInModal && cleanPic && picMaster.length > 0) {
          const known = new Set(picMaster.map(p => p.initials));
          const unknown = cleanPic.split(', ').filter(p => !known.has(p));
          if (unknown.length > 0) { showToast(t('err.unknownPic', { list: unknown.join(', ') }), 'error'); return; }
        }
        if (modalState.type === 'ADD_TASK') {
          const newId = createIdAllocator(tasks)();
          if (!newId) { showToast(t('tm.idFull'), 'error'); return; }
          const newTask = {
            id: newId,
            sheetId: activeSheetId,
            name: taskName,
            pic: cleanPic,
            dueDate: taskDueDate,
            status: taskStatus,
            remarks: taskRemarks,
            isExpanded: true,
            checklists: [],
            segments: [],
            children: []
          };
          if (!modalState.parentId) setTasks([...tasks, newTask]);
          else {
            const addNode = (nodes) => nodes.map(node => {
                if (node.id === modalState.parentId) return { ...node, children: [...(node.children || []), newTask], isExpanded: true };
                if (node.children) return { ...node, children: addNode(node.children) };
                return node;
              });
            setTasks(addNode(tasks));
          }
        } else if (modalState.type === 'EDIT_TASK') {
          const editNode = (nodes) => nodes.map(node => {
              if (node.id === modalState.taskId) return { ...node, name: taskName, pic: cleanPic, dueDate: taskDueDate, status: taskStatus, remarks: taskRemarks };
              if (node.children) return { ...node, children: editNode(node.children) };
              return node;
            });
          setTasks(editNode(tasks));
        }
        closeModal();
      };

      const handleSaveSegment = () => {
        if (!segmentDate) return;
        const targetDate = parseLocal(segmentDate);
        const hours = segmentHours === '' ? '' : Number(segmentHours);
        const updateSeg = (nodes) => nodes.map(node => {
            if (node.id === modalState.taskId) {
              const existingIdx = (node.segments || []).findIndex(s => isSameDay(s.date, targetDate));
              let updatedSegments = [...(node.segments || [])];
              if (segmentHours !== '') { 
                if (existingIdx >= 0) {
                  updatedSegments[existingIdx].hours = hours; 
                  updatedSegments[existingIdx].remarks = segmentRemarks;
                } else updatedSegments.push({ date: targetDate, hours, remarks: segmentRemarks });
              }
              return { ...node, segments: updatedSegments };
            }
            if (node.children) return { ...node, children: updateSeg(node.children) };
            return node;
          });
        setTasks(updateSeg(tasks));
        closeModal();
      };

      const handleRemoveSegment = () => {
        if (!segmentDate) return;
        const targetDate = parseLocal(segmentDate);
        const updateSeg = (nodes) => nodes.map(node => {
            if (node.id === modalState.taskId) {
              const updatedSegments = (node.segments || []).filter(s => !isSameDay(s.date, targetDate));
              return { ...node, segments: updatedSegments };
            }
            if (node.children) return { ...node, children: updateSeg(node.children) };
            return node;
          });
        setTasks(updateSeg(tasks));
        closeModal();
      };

      const handleDeleteTask = () => {
        const removeNode = (nodes) => {
          return nodes.filter(node => node.id !== modalState.taskId).map(node => {
              if (node.children) return { ...node, children: removeNode(node.children) };
              return node;
            });
        };
        setTasks(removeNode(tasks));
        closeModal();
      };

      const handleAddChecklistItem = () => {
        if (!newChecklistItem.trim()) return;
        setActiveChecklists([...activeChecklists, { id: Math.random().toString(36).substr(2, 9), text: newChecklistItem.trim(), isCompleted: false }]);
        setNewChecklistItem('');
      };

      const handleToggleChecklistItem = (id) => {
        setActiveChecklists(activeChecklists.map(c => c.id === id ? { ...c, isCompleted: !c.isCompleted } : c));
      };

      const handleEditChecklistItem = (id, newText) => {
        setActiveChecklists(activeChecklists.map(c => c.id === id ? { ...c, text: newText } : c));
      };

      const handleDeleteChecklistItem = (id) => {
        setActiveChecklists(activeChecklists.filter(c => c.id !== id));
      };

      const handleSaveChecklist = () => {
        const updateNode = (nodes) => {
          return nodes.map(node => {
            if (node.id === modalState.taskId) return { ...node, checklists: activeChecklists };
            if (node.children) return { ...node, children: updateNode(node.children) };
            return node;
          });
        };
        setTasks(updateNode(tasks));
        closeModal();
      };

      const openAddTaskModal = (parentId = null) => {
        setTaskName(''); setTaskPic(''); setTaskDueDate(''); setTaskStatus(''); setTaskRemarks('');
        setModalState({ isOpen: true, type: 'ADD_TASK', parentId, taskId: null });
      };

      const openEditTaskModal = (task) => {
        setTaskName(task.name); setTaskPic(task.pic || ''); setTaskDueDate(task.dueDate || ''); setTaskStatus(task.status || ''); setTaskRemarks(task.remarks || '');
        setModalState({ isOpen: true, type: 'EDIT_TASK', parentId: null, taskId: task.id });
      };

      const openDeleteTaskModal = (task) => {
        setTaskName(task.name);
        setModalState({ isOpen: true, type: 'DELETE_TASK', parentId: null, taskId: task.id });
      };

      const openChecklistModal = (task) => {
        setTaskName(task.name);
        setActiveChecklists(task.checklists ? JSON.parse(JSON.stringify(task.checklists)) : []);
        setNewChecklistItem('');
        setModalState({ isOpen: true, type: 'CHECKLIST', parentId: null, taskId: task.id });
      };

      const openSegmentModal = (taskId, date, currentHours = '', currentRemarks = '') => {
        setSegmentDate(formatForInput(date)); setSegmentHours(currentHours !== undefined ? currentHours : ''); setSegmentRemarks(currentRemarks || '');
        setModalState({ isOpen: true, type: 'SEGMENT', parentId: null, taskId });
      };

      const closeModal = () => setModalState({ isOpen: false, type: null, parentId: null, taskId: null });

      // ---- sheet: pilih / tambah / ubah nama / hapus ----
      const selectSheet = (id) => {
        setActiveSheetId(id);
        setFilterPic(null);
        try { localStorage.setItem('ipis.tm.sheet', String(id)); } catch {}
      };
      const addSheet = (name) => {
        const id = nextSheetId(sheets);
        if (!id) { showToast(t('err.sheetsInvalid'), 'error'); return; }
        setSheets((prev) => [...prev, { id, name }]);
        selectSheet(id);
      };
      const renameSheet = (id, name) => setSheets((prev) => prev.map((x) => (x.id === id ? { ...x, name } : x)));
      const deleteSheet = (id) => {
        const rest = sheets.filter((x) => x.id !== id);
        if (rest.length === 0) return;
        setTasks((prev) => prev.filter((r) => r.sheetId !== id));
        setSheets(rest);
        if (activeSheetId === id) selectSheet(rest[0].id);
      };

      const editingTaskNode = modalState.taskId ? findNodeById(tasks, modalState.taskId) : null;
      const isLeafInModal = modalState.type === 'ADD_TASK' || (editingTaskNode && (!editingTaskNode.children || editingTaskNode.children.length === 0));

      if (!isDataLoaded) {
        return (
          <div className="flex items-center justify-center h-full bg-slate-50">
            <div className="flex flex-col items-center">
              {loadError ? (
                <>
                  <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                  <h2 className="text-xl font-bold text-slate-700">{t('tm.loadFailed')}</h2>
                  <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg">{t('tm.retry')}</button>
                </>
              ) : (
                <>
                  <Timer className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                  <h2 className="text-xl font-bold text-slate-700">{t('tm.loading')}</h2>
                </>
              )}
            </div>
          </div>
        );
      }

      const activeFilterCount = (filterDueDate ? 1 : 0) + (filterPic !== null ? 1 : 0) + (filterActive ? 1 : 0) + (filterChildOnly ? 1 : 0)
        + (filterStatus === null || (filterStatus.length === DEFAULT_STATUS_FILTER.length && DEFAULT_STATUS_FILTER.every((v) => filterStatus.includes(v))) ? 0 : 1);

      return (
        <div ref={rootRef} className={`min-w-[1280px] flex flex-col bg-slate-50 p-2 font-sans text-slate-800 ${inFocus ? 'overflow-x-auto overflow-y-hidden' : ''} ${pseudoFocus ? 'fixed inset-0 z-[90]' : 'h-full'} ${resizingCol ? 'cursor-col-resize select-none' : ''}`}>
          
          <div className="relative z-[60] w-full mb-2 bg-white px-3 py-2 rounded-xl shadow-sm border border-slate-200 flex-shrink-0">
            <div className="flex flex-nowrap items-center gap-3">
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2 mr-1 min-w-0 flex-shrink whitespace-nowrap" title={t('module.ip-task-management')}><LayoutTemplate className="w-5 h-5 text-blue-600 flex-shrink-0" /> <span className="truncate">{t('module.ip-task-management')}</span></h1>

              <div className="relative flex-1 min-w-[120px] max-w-xs">
                <SearchIcon className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input type="text" aria-label={t('tm.task')} placeholder={t('tm.searchTask')} value={filterName} onChange={e => setFilterName(e.target.value)} className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input type="date" aria-label={t('tm.start')} title={t('tm.start')} value={filterStart} onChange={e => setFilterStart(e.target.value)} className="h-9 text-sm px-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" />
                <span className="text-slate-400">–</span>
                <input type="date" aria-label={t('tm.end')} title={t('tm.end')} value={filterEnd} onChange={e => setFilterEnd(e.target.value)} className="h-9 text-sm px-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" />
              </div>

              <div className="flex items-center gap-2 ml-auto flex-shrink-0">
                <div className="flex items-center gap-1.5 text-xs font-medium bg-slate-50 px-2.5 h-9 rounded-lg border border-slate-200">
                {saveStatus === 'saving' ? (
                  <><Timer className="w-3.5 h-3.5 animate-spin text-amber-500"/> <span className="text-slate-600">{t('tm.saving')}</span></>
                ) : saveStatus === 'error' ? (
                  <><AlertCircle className="w-3.5 h-3.5 text-red-500"/> <span className="text-slate-600">{t('tm.saveError')}</span></>
                ) : (
                  <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500"/> <span className="text-slate-600">{t('tm.savedCloud')}</span></>
                )}
              </div>
                <div className="flex items-center">
                  <button onClick={expandAll} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title={t('tm.expandAll')} aria-label={t('tm.expandAll')}><ChevronsDown className="w-4 h-4" /></button>
                  <button onClick={collapseAll} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title={t('tm.collapseAll')} aria-label={t('tm.collapseAll')}><ChevronsUp className="w-4 h-4" /></button>
                </div>
                <button onClick={toggleFilters} aria-expanded={showFilters} title={t('tm.filter')}
                  className={`relative flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium border transition-colors ${showFilters || activeFilterCount > 0 ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                  <SlidersHorizontal className="w-4 h-4" /> <span>{t('tm.filter')}</span>
                  {activeFilterCount > 0 && <span className="ml-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">{activeFilterCount}</span>}
                </button>
                <button onClick={() => setSummaryModalOpen(true)} title={t('tm.picSummary')} aria-label={t('tm.picSummary')}
                  className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors">
                  <Users className="w-4 h-4" />
                </button>
                <button onClick={toggleFullscreen} title={inFocus ? t('mp.exitFullscreen') : t('mp.fullscreen')} aria-label={inFocus ? t('mp.exitFullscreen') : t('mp.fullscreen')}
                  className="flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
                  {inFocus ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button onClick={() => openAddTaskModal(null)} className="flex items-center gap-1.5 h-9 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"><Plus className="w-4 h-4" /> <span>{t('tm.addMain')}</span></button>
              </div>
            </div>

            {showFilters && (
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-2 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">{t('tm.due')}</label>
                  <input type="date" value={filterDueDate} onChange={e => setFilterDueDate(e.target.value)} className="h-9 text-sm px-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" />
                </div>
                <div ref={picFilterRef}>
              <label className="block text-xs font-semibold text-slate-500 mb-1">{t('tm.picLabel')}</label>
              <div className="relative">
                <button onClick={() => setIsPicFilterOpen(!isPicFilterOpen)} className="h-9 text-sm px-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white w-32 bg-white flex justify-between items-center text-left">
                  <span className="truncate">{filterPic === null ? t('tm.allPics') : t('tm.nSelected', { n: filterPic.length })}</span>
                  <ChevronDown className="w-4 h-4 ml-1 flex-shrink-0 text-slate-400" />
                </button>
                {isPicFilterOpen && (
                  <div className="absolute top-full mt-1 left-0 bg-white border border-slate-200 rounded-md shadow-lg z-50 w-52 py-1 max-h-64 overflow-y-auto">
                    <label className="flex items-center px-3 py-2 hover:bg-slate-50 cursor-pointer border-b border-slate-100">
                      <input type="checkbox" className="mr-2 rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer" checked={filterPic === null} onChange={(e) => setFilterPic(e.target.checked ? null : [])} />
                      <span className="text-sm font-medium text-slate-700">{t('tm.allPics')}</span>
                    </label>
                    {allUniquePics.map(pic => (
                      <label key={pic} className="flex items-center px-3 py-1.5 hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" className="mr-2 rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer" checked={filterPic === null ? true : filterPic.includes(pic)} 
                          onChange={(e) => {
                            const current = filterPic === null ? allUniquePics : filterPic;
                            let newArr = e.target.checked ? [...current, pic] : current.filter(p => p !== pic);
                            if (newArr.length === allUniquePics.length) setFilterPic(null);
                            else setFilterPic(newArr);
                          }} />
                        <span className="text-sm text-slate-700">{pic === 'No PIC' ? t('tm.noPic') : pic}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
                <div ref={statusFilterRef}>
              <label className="block text-xs font-semibold text-slate-500 mb-1">{t('tm.statusLabel')}</label>
              <div className="relative">
                <button onClick={() => setIsStatusFilterOpen(!isStatusFilterOpen)} className="h-9 text-sm px-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white w-36 bg-white flex justify-between items-center text-left">
                  <span className="truncate">{filterStatus === null ? t('tm.allStatuses') : t('tm.nSelected', { n: filterStatus.length })}</span>
                  <ChevronDown className="w-4 h-4 ml-1 flex-shrink-0 text-slate-400" />
                </button>
                {isStatusFilterOpen && (
                  <div className="absolute top-full mt-1 left-0 bg-white border border-slate-200 rounded-md shadow-lg z-50 w-56 py-1 max-h-64 overflow-y-auto">
                    <label className="flex items-center px-3 py-2 hover:bg-slate-50 cursor-pointer border-b border-slate-100">
                      <input type="checkbox" className="mr-2 rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer" checked={filterStatus === null} onChange={(e) => setFilterStatus(e.target.checked ? null : [])} />
                      <span className="text-sm font-medium text-slate-700">{t('tm.allStatuses')}</span>
                    </label>
                    {ALL_STATUS_OPTIONS.map(s => {
                      const StatusIconFilter = s.icon;
                      return (
                        <label key={s.value} className="flex items-center px-3 py-1.5 hover:bg-slate-50 cursor-pointer">
                          <input type="checkbox" className="mr-2 rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer" checked={filterStatus === null ? true : filterStatus.includes(s.value)} 
                            onChange={(e) => {
                              const current = filterStatus === null ? ALL_STATUS_OPTIONS.map(st=>st.value) : filterStatus;
                              let newArr = e.target.checked ? [...current, s.value] : current.filter(st => st !== s.value);
                              if (newArr.length === ALL_STATUS_OPTIONS.length) setFilterStatus(null);
                              else setFilterStatus(newArr);
                            }} />
                          <div className="flex items-center gap-2">
                            <StatusIconFilter className={`w-3.5 h-3.5 ${s.text}`} />
                            <span className="text-sm text-slate-700">{t('tm.status.' + (s.value || 'none'))}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
                <div className="flex items-center gap-4 h-9">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={filterActive} onChange={e => setFilterActive(e.target.checked)} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer" />
                    <span className="text-sm font-medium text-slate-600">{t('tm.active')}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={filterChildOnly} onChange={e => setFilterChildOnly(e.target.checked)} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer" />
                    <span className="text-sm font-medium text-slate-600">{t('tm.child')}</span>
                  </label>
                </div>
                <button onClick={resetFilters} title={t('tm.resetTitle')} className="h-9 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium border border-slate-200">{t('tm.reset')}</button>
              </div>
            )}
          </div>

          {isDataLoaded && sheets.length > 0 && (
            <div className="flex-shrink-0 relative z-40">
              <SheetTabs sheets={sheets} activeId={activeSheetId} counts={sheetCounts}
                onSelect={selectSheet} onAdd={addSheet} onRename={renameSheet} onDelete={deleteSheet} />
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-auto bg-white relative rounded-xl border border-slate-200 shadow-sm">
            <div className="inline-flex min-w-full align-top">
              
              <div className="sticky left-0 z-30 flex-shrink-0 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] border-r border-slate-200">
                <table className="border-collapse" style={{ tableLayout: 'auto' }}>
                  <thead className="bg-slate-50 sticky top-0 z-40">
                    <tr className="border-b border-slate-200" style={{ height: '64px' }}>
                      
                      <th 
                        className={`relative px-3 py-2 font-semibold text-sm text-slate-600 text-center ${colWidths.name ? 'truncate' : 'whitespace-nowrap'}`}
                        style={{ width: colWidths.name ? `${colWidths.name}px` : 'auto', maxWidth: colWidths.name ? `${colWidths.name}px` : 'none', minWidth: '200px' }}
                      >
                        {t('tm.colTask')}
                        <div onMouseDown={(e) => handleResizeStart(e, 'name')} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 z-10" />
                      </th>
                      
                      <th 
                        className={`relative px-4 py-2 font-semibold text-sm text-slate-600 border-l border-slate-200 text-center ${colWidths.dueDate ? 'truncate' : 'whitespace-nowrap'}`}
                        style={{ width: colWidths.dueDate ? `${colWidths.dueDate}px` : 'auto', maxWidth: colWidths.dueDate ? `${colWidths.dueDate}px` : 'none', minWidth: '100px' }}
                      >
                        {t('tm.colDue')}
                        <div onMouseDown={(e) => handleResizeStart(e, 'dueDate')} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 z-10" />
                      </th>

                      <th 
                        className={`relative px-4 py-2 font-semibold text-sm text-slate-600 border-l border-slate-200 text-center ${colWidths.progress ? 'truncate' : 'whitespace-nowrap'}`}
                        style={{ width: colWidths.progress ? `${colWidths.progress}px` : 'auto', maxWidth: colWidths.progress ? `${colWidths.progress}px` : 'none', minWidth: '80px' }}
                      >
                        {t('tm.colProgress')}
                        <div onMouseDown={(e) => handleResizeStart(e, 'progress')} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 z-10" />
                      </th>
                      
                      <th 
                        className={`relative px-4 py-2 font-semibold text-sm text-slate-600 border-l border-slate-200 text-center ${colWidths.status ? 'truncate' : 'whitespace-nowrap'}`}
                        style={{ width: colWidths.status ? `${colWidths.status}px` : 'auto', maxWidth: colWidths.status ? `${colWidths.status}px` : 'none', minWidth: '140px' }}
                      >
                        {t('tm.colStatus')}
                        <div onMouseDown={(e) => handleResizeStart(e, 'status')} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 z-10" />
                      </th>
                      
                    </tr>
                  </thead>
                  <tbody>
                    {sheetTasks.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="p-10 text-center text-slate-500 border-b border-slate-100">
                          <Cloud className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                          <p>{t('tm.noTasks')}</p>
                        </td>
                      </tr>
                    ) : (
                      visibleTasks.map((task) => {
                        const statusCfg = getStatusConfig(task.status);
                        const StatusIcon = statusCfg.icon;
                        const isDragOver = dragOverId === task.id;
                        const isHovered = hoveredRowId === task.id;
                        const isLeafNode = !task.children || task.children.length === 0;

                        return (
                          <tr 
                            key={`left-${task.id}`}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onDragOver={(e) => handleDragOver(e, task.id)}
                            onDrop={(e) => handleDrop(e, task.id)}
                            onDragEnd={handleDragEnd}
                            onMouseEnter={() => setHoveredRowId(task.id)}
                            onMouseLeave={() => setHoveredRowId(null)}
                            className={`group transition-colors h-12
                              ${isDragOver && dropPosition === 'before' ? 'border-t-2 border-t-blue-500' : ''}
                              ${isDragOver && dropPosition === 'after' ? 'border-b-2 border-b-blue-500' : 'border-b border-slate-100'}
                              ${isDragOver && dropPosition === 'child' ? 'bg-blue-50' : (isHovered ? (isLeafNode ? 'bg-slate-50/50' : 'bg-slate-200/60') : (isLeafNode ? 'bg-white' : 'bg-slate-100'))}
                              ${draggedId === task.id ? 'opacity-40' : ''}
                            `}
                          >
                            <td className="px-2 align-middle border-b border-slate-100/50" style={{ width: colWidths.name ? `${colWidths.name}px` : 'auto', maxWidth: colWidths.name ? `${colWidths.name}px` : 'none' }}>
                              <div className={`flex items-center ${colWidths.name ? 'w-full overflow-hidden' : 'w-max min-w-full'}`} style={{ paddingLeft: `${(task.depth * 24) + 8}px` }}>
                                <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing mr-1 flex-shrink-0" />
                                <div className="w-5 flex-shrink-0 flex justify-center">
                                  {task.children && task.children.length > 0 ? (
                                    <button onClick={() => toggleExpand(task.id)} className="text-slate-400 hover:text-slate-700">
                                      {task.isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                    </button>
                                  ) : <span className="w-4 h-4 inline-block"></span>}
                                </div>
                                <span className={`text-sm ml-1 ${colWidths.name ? 'truncate' : 'whitespace-nowrap'} ${task.depth === 0 ? 'font-semibold' : 'text-slate-700'}`}>
                                  {task.name}
                                </span>
                                {(() => {
                                  let tooltipLines = [];
                                  if (task.parentName) tooltipLines.push(`${t('tm.parentTask')}: ${task.parentName}`);
                                  if (isLeafNode) {
                                    tooltipLines.push(`${t('tm.picLabel')} ${task.pic || t('tm.noPic')}`);
                                    tooltipLines.push(`${t('tm.hours')}: ${task.totalHours}`);
                                  }
                                  if (task.remarks) tooltipLines.push(`${t('tm.remarks')}: ${task.remarks}`);
                                  const tooltipText = tooltipLines.join('\n');
                                  
                                  if (!tooltipText) return null;
                                  return (
                                    <div title={tooltipText} className="ml-1.5 flex-shrink-0 text-blue-400 hover:text-blue-600 cursor-help">
                                      <Info className="w-4 h-4" />
                                    </div>
                                  );
                                })()}
                                <div className="opacity-0 group-hover:opacity-100 flex-shrink-0 flex items-center px-1 gap-1 transition-opacity ml-1 bg-white/80 rounded backdrop-blur shadow-sm border border-slate-100">
                                  <button onClick={() => openEditTaskModal(task)} className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded" title={t('tm.editTask')}><Pencil className="w-3.5 h-3.5" /></button>
                                  <button onClick={() => openAddTaskModal(task.id)} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded" title={t('tm.addSub')}><Plus className="w-4 h-4" /></button>
                                  <button onClick={() => handleDuplicateTask(task.id)} className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded" title={t('tm.duplicate')}><Copy className="w-3.5 h-3.5" /></button>
                                  {isLeafNode && (
                                    <button onClick={() => openChecklistModal(task)} className="p-1 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded" title={t('tm.editChecklist')}><ListTodo className="w-3.5 h-3.5" /></button>
                                  )}
                                  <button onClick={() => openDeleteTaskModal(task)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded" title={t('tm.deleteTask')}><Trash2 className="w-3.5 h-3.5" /></button>
                                </div>
                                <div className="flex-1 min-w-0"></div>
                              </div>
                            </td>

                            <td className="px-3 border-l border-slate-200/60 border-b border-slate-100/50 align-middle text-center" style={{ width: colWidths.dueDate ? `${colWidths.dueDate}px` : 'auto', maxWidth: colWidths.dueDate ? `${colWidths.dueDate}px` : 'none' }}>
                              {isLeafNode && task.dueDate ? (
                                <span className="text-xs text-slate-600 font-medium whitespace-nowrap">
                                  {formatDate(parseLocal(task.dueDate), t('locale'))}
                                </span>
                              ) : null}
                            </td>

                            <td className="px-3 border-l border-slate-200/60 border-b border-slate-100/50 align-middle text-center" style={{ width: colWidths.progress ? `${colWidths.progress}px` : 'auto', maxWidth: colWidths.progress ? `${colWidths.progress}px` : 'none' }}>
                              {isLeafNode ? (
                                <span className="text-xs font-semibold text-slate-600">
                                  {(!task.checklists || task.checklists.length === 0) ? '0%' : `${calculateProgress(task.checklists)}%`}
                                </span>
                              ) : null}
                            </td>

                            <td className="px-3 border-l border-slate-200/60 border-b border-slate-100/50 align-middle text-center" style={{ width: colWidths.status ? `${colWidths.status}px` : 'auto', maxWidth: colWidths.status ? `${colWidths.status}px` : 'none' }}>
                              {isLeafNode ? (
                                <div className="relative inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 rounded-full px-2 py-1 text-xs hover:bg-slate-50 w-fit max-w-full">
                                  <StatusIcon className={`w-3.5 h-3.5 flex-shrink-0 ${statusCfg.text}`} />
                                  <span className={`font-medium ${colWidths.status ? 'truncate' : 'whitespace-nowrap'} ${statusCfg.text}`}>{t('tm.status.' + (statusCfg.value || 'none'))}</span>
                                  <select value={task.status || ''} onChange={(e) => updateTaskStatus(task.id, e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer">
                                    {ALL_STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{t('tm.status.' + (s.value || 'none'))}</option>)}
                                  </select>
                                </div>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col relative min-w-max">
                <div className="flex sticky top-0 z-20 bg-slate-50 border-b border-slate-200 h-16 w-fit">
                  {timelineDays.map((day, idx) => {
                    const dateStr = formatForInput(day);
                    const totalHours = dailyTotals[dateStr] || 0;
                    const isToday = isSameDay(day, new Date());
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                    
                    let headerBgClasses = 'bg-slate-50 text-slate-500';
                    let dateClasses = 'font-semibold';
                    let monthClasses = '';
                    
                    if (isToday) {
                      headerBgClasses = 'bg-blue-50 border-x border-blue-200 text-blue-700';
                      dateClasses = 'font-extrabold';
                      monthClasses = 'font-bold';
                    } else if (isWeekend) {
                      headerBgClasses = 'bg-red-50 border-x border-red-100 text-red-500';
                      dateClasses = 'font-extrabold text-red-600';
                      monthClasses = 'font-bold text-red-500';
                    }

                    return (
                      <div 
                        key={idx} 
                        className={`flex-shrink-0 border-r border-slate-200 flex flex-col items-center justify-end pb-2 relative text-xs ${headerBgClasses}`}
                        style={{ width: `${CELL_WIDTH}px`, height: '64px' }}
                      >
                        <div className="absolute top-1 w-full flex justify-center">
                          {totalHours > 0 ? (
                            <span className="bg-blue-100 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm">{totalHours}</span>
                          ) : <span className={`${isWeekend ? 'text-red-200' : 'text-slate-300'} text-[10px]`}>-</span>}
                        </div>
                        <span className={`leading-tight ${dateClasses}`}>{day.getDate()}</span>
                        <span className={`text-[10px] uppercase leading-tight ${monthClasses}`}>{day.toLocaleDateString(t('locale'), { month: 'short' })}</span>
                      </div>
                    );
                  })}
                </div>

                {sheetTasks.length === 0 && <div style={{ height: '140px' }}></div>}

                {sheetTasks.length > 0 && visibleTasks.map((task) => {
                  const statusCfg = getStatusConfig(task.status);
                  const isLeafNode = !task.children || task.children.length === 0;
                  const isDragOver = dragOverId === task.id;
                  const isHovered = hoveredRowId === task.id;

                  return (
                    <div 
                      key={`right-${task.id}`} 
                      onMouseEnter={() => setHoveredRowId(task.id)}
                      onMouseLeave={() => setHoveredRowId(null)}
                      className={`flex transition-colors h-12
                        ${isDragOver && dropPosition === 'before' ? 'border-t-2 border-t-blue-500' : ''}
                        ${isDragOver && dropPosition === 'after' ? 'border-b-2 border-b-blue-500' : 'border-b border-slate-100/50'}
                        ${isDragOver && dropPosition === 'child' ? 'bg-blue-50' : (isHovered ? (isLeafNode ? 'bg-slate-50/50' : 'bg-slate-200/60') : (isLeafNode ? 'bg-transparent' : 'bg-slate-100'))}
                        ${draggedId === task.id ? 'opacity-40' : ''}
                      `}
                      style={{ width: `${timelineDays.length * CELL_WIDTH}px` }}
                    >
                      {timelineDays.map((day, i) => {
                        const isToday = isSameDay(day, new Date());
                        const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                        let cellContent = null;
                        let cellTooltip = undefined;
                        
                        if (isLeafNode) {
                          const segment = task.segments?.find(s => isSameDay(s.date, day));
                          if (segment && segment.hours !== undefined && segment.hours !== '') {
                             cellContent = (
                               <div className={`w-11/12 h-6 rounded flex items-center justify-center shadow-sm opacity-90 transition-colors ${statusCfg.color}`}>
                                 <span className="text-[10px] font-bold text-white drop-shadow-md">{segment.hours}</span>
                               </div>
                             );
                             cellTooltip = segment.remarks;
                          }
                        }

                        const hasStatus = task.status && task.status !== '';
                        const canEditDuration = isLeafNode && hasStatus;

                        return (
                          <div 
                            key={i} 
                            onClick={() => canEditDuration && openSegmentModal(task.id, day, task.segments?.find(s => isSameDay(s.date, day))?.hours, task.segments?.find(s => isSameDay(s.date, day))?.remarks)}
                            className={`border-r border-slate-200/60 flex items-center justify-center relative transition-colors ${canEditDuration ? 'hover:bg-slate-100 cursor-pointer' : (isLeafNode ? 'cursor-not-allowed' : '')} ${isToday ? 'bg-blue-50/30' : (isWeekend ? 'bg-red-50/30' : '')}`}
                            style={{ width: `${CELL_WIDTH}px`, minWidth: `${CELL_WIDTH}px` }}
                            title={cellTooltip}
                          >
                            {isToday && <div className="absolute inset-0 border-x border-blue-200 pointer-events-none opacity-50" />}
                            {isWeekend && !isToday && <div className="absolute inset-0 border-x border-red-100 pointer-events-none opacity-20" />}
                            {cellContent}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {modalState.isOpen && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-white rounded-xl shadow-xl w-[400px] overflow-hidden flex flex-col max-h-[90vh]">
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                  <h2 className="font-bold text-slate-800">
                    {modalState.type === 'ADD_TASK' && (modalState.parentId ? t('tm.addSubTitle') : t('tm.addMainTitle'))}
                    {modalState.type === 'EDIT_TASK' && t('tm.editTitle')}
                    {modalState.type === 'DELETE_TASK' && t('tm.deleteTask')}
                    {modalState.type === 'CHECKLIST' && t('tm.checklistTitle', { name: taskName, pct: calculateProgress(activeChecklists) })}
                    {modalState.type === 'SEGMENT' && (segmentHours !== '' ? t('tm.editDuration') : t('tm.addDuration'))}
                  </h2>
                </div>
                
                <div className="p-6 flex flex-col gap-4 overflow-y-auto">
                  {modalState.type === 'DELETE_TASK' ? (
                    <div className="text-sm text-slate-600">
                      {t('tm.deleteConfirm', { name: taskName })}
                    </div>
                  ) : modalState.type === 'ADD_TASK' || modalState.type === 'EDIT_TASK' ? (
                    <React.Fragment>
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.taskName')}</label>
                        <input type="text" value={taskName} onChange={(e) => setTaskName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder={t('tm.taskNamePh')} />
                      </div>
                      
                      {isLeafInModal && (
                        <React.Fragment>
                          <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.picFull')}</label>
                            {(() => {
                              const selected = (taskPic || '').split(',').map(p => p.trim()).filter(Boolean);
                              const options = picMaster.filter(p => !p.disabled || selected.includes(p.initials));
                              const toggle = (ini) => setTaskPic((selected.includes(ini) ? selected.filter(x => x !== ini) : [...selected, ini]).join(', '));
                              return (
                                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border border-slate-300 rounded-lg">
                                  {options.length === 0 && <span className="text-xs text-slate-400">{t('mp.noPicsAvailable')}</span>}
                                  {options.map(p => (
                                    <button type="button" key={p.initials} title={p.fullName || p.initials} onClick={() => toggle(p.initials)} className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${selected.includes(p.initials) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{p.initials}</button>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.dueDate')}</label>
                            <input type="date" value={taskDueDate} onChange={(e) => setTaskDueDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.statusLabel2')}</label>
                            <select value={taskStatus} onChange={(e) => setTaskStatus(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                              {ALL_STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{t('tm.status.' + (s.value || 'none'))}</option>)}
                            </select>
                          </div>
                        </React.Fragment>
                      )}
                      
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.remarks')}</label>
                        <textarea value={taskRemarks} onChange={(e) => setTaskRemarks(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" rows="2"></textarea>
                      </div>
                    </React.Fragment>
                  ) : modalState.type === 'CHECKLIST' ? (
                    <React.Fragment>
                      <div className="flex flex-col gap-3">
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={newChecklistItem} 
                            onChange={(e) => setNewChecklistItem(e.target.value)} 
                            onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem()}
                            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" 
                            placeholder={t('tm.addChecklistPh')} 
                            autoFocus
                          />
                          <button onClick={handleAddChecklistItem} className="px-4 py-2 bg-[#1e293b] hover:bg-[#334155] text-white text-sm font-medium rounded-lg transition-colors">{t('tm.add')}</button>
                        </div>
                        
                        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto mt-2 p-1">
                          {activeChecklists.length === 0 ? (
                            <div className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-lg">{t('tm.noChecklist')}</div>
                          ) : (
                            [...activeChecklists].sort((a, b) => a.text.localeCompare(b.text)).map(item => (
                              <div key={item.id} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg shadow-sm hover:border-blue-300 transition-colors">
                                <input 
                                  type="checkbox" 
                                  checked={item.isCompleted} 
                                  onChange={() => handleToggleChecklistItem(item.id)}
                                  className="w-4 h-4 cursor-pointer text-blue-600 rounded border-slate-300 focus:ring-blue-500 flex-shrink-0" 
                                />
                                <input 
                                  type="text"
                                  value={item.text}
                                  onChange={(e) => handleEditChecklistItem(item.id, e.target.value)}
                                  className={`flex-1 text-sm bg-transparent border-none focus:outline-none focus:ring-0 p-0 ${item.isCompleted ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}
                                />
                                <button onClick={() => handleDeleteChecklistItem(item.id)} className="text-slate-400 hover:text-red-500 p-1 transition-colors flex-shrink-0" title={t('tm.deleteItem')}>
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </React.Fragment>
                  ) : (
                    <React.Fragment>
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.date')}</label>
                        <input type="date" value={segmentDate} onChange={(e) => setSegmentDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 text-slate-500" readOnly />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.duration')}</label>
                        <input type="number" value={segmentHours} min="0" max="24" onChange={(e) => setSegmentHours(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" autoFocus />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">{t('tm.remarks')}</label>
                        <textarea value={segmentRemarks} onChange={(e) => setSegmentRemarks(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" rows="2"></textarea>
                      </div>
                    </React.Fragment>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                  <div>
                    {modalState.type === 'SEGMENT' && segmentHours !== '' && (
                      <button onClick={handleRemoveSegment} className="flex items-center gap-1 text-sm font-medium text-red-500 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" /> {t('tm.delete')}
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">{t('common.cancel')}</button>
                    <button 
                      onClick={modalState.type === 'DELETE_TASK' ? handleDeleteTask : modalState.type === 'ADD_TASK' || modalState.type === 'EDIT_TASK' ? handleSaveTask : modalState.type === 'CHECKLIST' ? handleSaveChecklist : handleSaveSegment}
                      className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${modalState.type === 'DELETE_TASK' ? 'bg-red-700 hover:bg-red-800' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                      {modalState.type === 'DELETE_TASK' ? t('tm.delete') : t('common.save')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {summaryModalOpen && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-white rounded-xl shadow-xl w-[400px] overflow-hidden flex flex-col max-h-[90vh]">
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                  <h2 className="font-bold text-slate-800 flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600"/> {t('tm.picHoursSummary')}
                  </h2>
                </div>
                <div className="p-0 overflow-y-auto">
                  {getPicTotals.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">{t('tm.noHours')}</div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 bg-slate-50">
                        <tr className="border-b border-slate-100 text-sm text-slate-600">
                          <th className="px-6 py-3 font-medium">{t('tm.picName')}</th>
                          <th className="px-6 py-3 font-medium text-right">{t('tm.totalHours')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getPicTotals.map(([picName, totalHours], idx) => (
                          <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50">
                            <td className="px-6 py-3 text-sm font-medium text-slate-800">{picName === 'No PIC' ? t('tm.noPic') : picName}</td>
                            <td className="px-6 py-3 text-sm text-slate-600 text-right">
                              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md font-bold">{totalHours}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div className="px-6 py-4 border-t border-slate-100 flex justify-end bg-slate-50 shrink-0">
                  <button onClick={() => setSummaryModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">{t('tm.close')}</button>
                </div>
              </div>
            </div>
          )}

          <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-2 pointer-events-none">
            {toasts.map(toast => (
              <div key={toast.id} className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white transition-all transform duration-300 ${toast.type === 'error' ? 'bg-red-700' : 'bg-[#1e293b]'}`}>
                {toast.type === 'error' ? <AlertCircle className="w-4 h-4"/> : <CheckCircle2 className="w-4 h-4"/>}
                {toast.message}
              </div>
            ))}
          </div>

        </div>
      );
    }
