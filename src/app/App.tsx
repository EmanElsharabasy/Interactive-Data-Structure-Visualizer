import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Network, Sun, Moon, Play, Info, Layers, Database, Search as SearchIcon, Trash2, ArrowLeft, ArrowRight, CheckSquare, Square, Minus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- TYPES & UTILS ---
type LogEntry = { id: string; text: string; type: 'info' | 'highlight' | 'swap' | 'success' | 'error' };

// --- TIME TRAVEL HOOK (STATE MACHINE) ---
function useTimeTravel<T>(initialState: T) {
  const [steps, setSteps] = useState<T[]>([initialState]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextStep = useCallback(() => setCurrentIndex(i => Math.min(i + 1, steps.length - 1)), [steps.length]);
  const prevStep = useCallback(() => setCurrentIndex(i => Math.max(i - 1, 0)), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') nextStep();
      if (e.key === 'ArrowLeft') prevStep();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextStep, prevStep]);

  const runOperation = (generateSteps: (lastState: T) => T[]) => {
    const lastState = steps.length > 0 ? steps[steps.length - 1] : initialState;
    const newSteps = generateSteps(lastState);
    if (newSteps.length > 0) {
      setSteps(newSteps);
      setCurrentIndex(0);
    }
  };

  return { steps, currentIndex, currentStep: steps[currentIndex], nextStep, prevStep, runOperation };
}


// --- MAIN APP COMPONENT ---
export default function App() {
  const [view, setView] = useState<'home' | 'heap' | 'rbt' | 'hash'>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');

  return (
    <div className={`h-screen flex flex-col bg-background text-foreground font-sans transition-colors duration-300 ${theme === 'dark' ? 'dark' : ''} overflow-hidden`}>
      {/* Navigation */}
      <nav className="shrink-0 z-50 w-full border-b border-border bg-surface/80 backdrop-blur-md h-16 flex items-center">
        <div className="w-full max-w-[1600px] mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center space-x-2 text-primary cursor-pointer" onClick={() => setView('home')}>
            <Database className="w-6 h-6" />
            <span className="font-bold text-lg tracking-tight text-foreground hidden sm:block">DS<span className="text-primary">Visualizer</span></span>
          </div>
          
          <div className="flex items-center space-x-1 md:space-x-2 overflow-x-auto no-scrollbar">
            {[{ id: 'home', label: 'Home' }, { id: 'heap', label: 'Max-Heap' }, { id: 'rbt', label: 'Red-Black Tree' }, { id: 'hash', label: 'Hash Table' }].map(link => (
              <button 
                key={link.id} onClick={() => setView(link.id as any)} 
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${view === link.id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                {link.label}
              </button>
            ))}
          </div>

          <button onClick={toggleTheme} className="p-2 rounded-full text-muted-foreground hover:bg-muted transition-colors ml-2 shrink-0">
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        {view === 'home' && <HomeView setView={setView} />}
        {view === 'heap' && <MaxHeapView />}
        {view === 'rbt' && <RedBlackTreeView />}
        {view === 'hash' && <HashTableView />}
      </main>
    </div>
  );
}


// --- SHARED UI COMPONENTS ---
function LayoutContainer({ children }: { children: React.ReactNode }) {
  return <div className="h-full max-w-[1600px] mx-auto p-4 flex flex-col gap-4">{children}</div>;
}

function LogPanel({ logs }: { logs: LogEntry[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [logs]);

  return (
    <div className="h-full flex flex-col bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30">
        <h3 className="font-semibold flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground"><Info className="w-4 h-4 text-primary" /> Algorithm Steps</h3>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {logs.length === 0 && <p className="text-muted-foreground text-sm italic text-center mt-10">Waiting for operation...</p>}
        {logs.map((log, i) => (
          <motion.div 
            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={`${log.id}-${i}`} 
            className={`text-[13px] font-mono p-3 rounded-lg border leading-relaxed shadow-sm
              ${log.type === 'info' ? 'bg-background border-border text-foreground' : ''}
              ${log.type === 'highlight' ? 'bg-highlight/10 border-highlight/30 text-highlight' : ''}
              ${log.type === 'swap' ? 'bg-swap/10 border-swap/30 text-swap' : ''}
              ${log.type === 'success' ? 'bg-green-500/10 border-green-500/30 text-green-600 dark:text-green-400' : ''}
              ${log.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400' : ''}
            `}
          >
            {log.text}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function TimeTravelControls({ currentIndex, totalSteps, nextStep, prevStep }: any) {
  return (
    <div className="flex items-center gap-3 bg-muted/50 p-2 rounded-xl border border-border ml-auto">
      <button onClick={prevStep} disabled={currentIndex === 0} className="px-3 py-1.5 rounded bg-background border border-border text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all active:scale-95 flex items-center gap-1" title="Previous Step (Left Arrow)">
        <ArrowLeft className="w-4 h-4" /> <span className="text-sm font-semibold hidden sm:inline">Prev Step</span>
      </button>
      <div className="text-sm font-mono font-bold min-w-[70px] text-center text-primary">
        {totalSteps > 0 ? `${currentIndex + 1} / ${totalSteps}` : '0 / 0'}
      </div>
      <button onClick={nextStep} disabled={totalSteps === 0 || currentIndex === totalSteps - 1} className="px-3 py-1.5 rounded bg-background border border-border text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all active:scale-95 flex items-center gap-1" title="Next Step (Right Arrow)">
        <span className="text-sm font-semibold hidden sm:inline">Next Step</span> <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}


// --- HOME VIEW ---
function HomeView({ setView }: { setView: (v: 'heap'|'rbt'|'hash') => void }) {
  return (
    <div className="min-h-full flex flex-col items-center justify-center text-center py-20 px-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
          Master Algorithms <br className="hidden md:block"/> <span className="text-primary">Step-by-Step</span>
        </h1>
        <p className="text-xl text-muted-foreground mb-12 leading-relaxed max-w-2xl mx-auto">
          State-machine powered interactive visualizer. Perform operations and manually navigate forward and backward in time to see exactly how data structures adapt.
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { id: 'heap', title: 'Max-Heap', icon: Layers, desc: 'Priority queues & heapify mechanics' },
            { id: 'rbt', title: 'Red-Black Tree', icon: Network, desc: 'Self-balancing BST & rotations' },
            { id: 'hash', title: 'Hash Table', icon: Database, desc: 'Hashing, modulo & separate chaining' },
          ].map((item) => (
            <div key={item.id} onClick={() => setView(item.id as any)} className="bg-surface border border-border rounded-2xl p-6 text-left cursor-pointer hover:border-primary/50 hover:shadow-lg transition-all group">
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <item.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
              <p className="text-muted-foreground text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}


// --- MAX-HEAP VIEW ---
type HeapStep = { heap: number[]; activeIndices: number[]; swapIndices: number[]; log: LogEntry };

function MaxHeapView() {
  const [inputValue, setInputValue] = useState('');
  
  const initialState: HeapStep = {
    heap: [90, 75, 80, 40, 50, 60, 70, 10, 20],
    activeIndices: [], swapIndices: [],
    log: { id: 'init', text: 'Max-Heap initialized. Ready for operations.', type: 'info' }
  };

  const { steps, currentIndex, currentStep, nextStep, prevStep, runOperation } = useTimeTravel<HeapStep>(initialState);

  const handlePush = () => {
    const val = inputValue.trim() ? parseInt(inputValue) : Math.floor(Math.random() * 99) + 1;
    setInputValue('');
    
    runOperation((lastState) => {
      const curr = [...lastState.heap];
      if (curr.length >= 31) return [{...lastState, log: {id: Date.now()+'', text: "Heap full (max 31).", type: 'error'}}];
      
      const newSteps: HeapStep[] = [];
      const push = (a: number[], s: number[], t: string, type: LogEntry['type'] = 'info') => 
        newSteps.push({ heap: [...curr], activeIndices: a, swapIndices: s, log: { id: Math.random()+'', text: t, type } });

      push([], [], `Starting insertion of ${val}...`, 'info');
      curr.push(val);
      let idx = curr.length - 1;
      push([idx], [], `Appended ${val} to end of array (index ${idx}).`, 'info');

      while (idx > 0) {
        let parentIdx = Math.floor((idx - 1) / 2);
        push([idx, parentIdx], [], `Comparing node ${curr[idx]} with parent ${curr[parentIdx]}.`, 'highlight');

        if (curr[idx] > curr[parentIdx]) {
          push([idx, parentIdx], [idx, parentIdx], `Node ${curr[idx]} > Parent ${curr[parentIdx]}. Swapping (Heapify-Up).`, 'swap');
          [curr[idx], curr[parentIdx]] = [curr[parentIdx], curr[idx]];
          push([parentIdx], [], `Swapped. Node is now at index ${parentIdx}.`, 'info');
          idx = parentIdx;
        } else {
          push([idx], [], `Node ${curr[idx]} <= Parent ${curr[parentIdx]}. Heap property satisfied.`, 'success');
          break;
        }
      }
      push([], [], `Insertion of ${val} complete.`, 'success');
      return newSteps;
    });
  };

  const handlePop = () => {
    runOperation((lastState) => {
      const curr = [...lastState.heap];
      if (curr.length === 0) return [{...lastState, log: {id: Math.random()+'', text: "Heap is empty.", type: 'error'}}];
      
      const newSteps: HeapStep[] = [];
      const push = (a: number[], s: number[], t: string, type: LogEntry['type'] = 'info') => 
        newSteps.push({ heap: [...curr], activeIndices: a, swapIndices: s, log: { id: Math.random()+'', text: t, type } });

      const maxVal = curr[0];
      if (curr.length === 1) {
        curr.pop();
        push([], [], `Extracted root ${maxVal}. Heap is now empty.`, 'success');
        return newSteps;
      }

      const last = curr.pop()!;
      push([0], [0], `Extracting max value ${maxVal}...`, 'highlight');
      curr[0] = last;
      push([0], [], `Moved last element ${last} to root.`, 'info');

      let idx = 0;
      while (true) {
        let left = 2 * idx + 1;
        let right = 2 * idx + 2;
        let largest = idx;

        if (left < curr.length && curr[left] > curr[largest]) largest = left;
        if (right < curr.length && curr[right] > curr[largest]) largest = right;

        const compareNodes = [idx];
        if (left < curr.length) compareNodes.push(left);
        if (right < curr.length) compareNodes.push(right);
        
        push(compareNodes, [], `Comparing node ${curr[idx]} with children to find maximum.`, 'highlight');

        if (largest !== idx) {
          push([idx, largest], [idx, largest], `Child ${curr[largest]} is larger. Swapping (Heapify-Down).`, 'swap');
          [curr[idx], curr[largest]] = [curr[largest], curr[idx]];
          push([largest], [], `Swapped. Node is now at index ${largest}.`, 'info');
          idx = largest;
        } else {
          push([idx], [], `Node ${curr[idx]} is >= its children. Heap property satisfied.`, 'success');
          break;
        }
      }
      push([], [], `Extraction of ${maxVal} complete.`, 'success');
      return newSteps;
    });
  };

  const logs = steps.slice(0, currentIndex + 1).map(s => s.log);

  return (
    <LayoutContainer>
      <div className="shrink-0 bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-4">
        <input 
          type="number" value={inputValue} onChange={e => setInputValue(e.target.value)} placeholder="Auto"
          className="w-24 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary font-mono"
        />
        <button onClick={handlePush} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 flex items-center gap-2 transition-transform active:scale-95">
          <Play className="w-4 h-4" /> Push
        </button>
        <button onClick={handlePop} className="bg-surface border border-border text-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-muted flex items-center gap-2 transition-transform active:scale-95">
          <Trash2 className="w-4 h-4 text-swap" /> Pop
        </button>
        
        <TimeTravelControls currentIndex={currentIndex} totalSteps={steps.length} nextStep={nextStep} prevStep={prevStep} />
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
        <div className="md:w-[70%] h-full flex flex-col gap-4 min-h-0">
          <div className="flex-[2] bg-surface border border-border rounded-xl p-4 overflow-hidden relative shadow-sm flex items-center justify-center">
            <h3 className="absolute top-4 left-4 text-xs font-bold uppercase tracking-widest text-muted-foreground z-10">Tree View</h3>
            <HeapTreeSVG heap={currentStep.heap} activeIndices={currentStep.activeIndices} swapIndices={currentStep.swapIndices} />
          </div>
          
          <div className="flex-[1] bg-surface border border-border rounded-xl p-4 overflow-hidden shadow-sm shrink-0 flex flex-col">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4 shrink-0">Array View</h3>
            <div className="flex flex-wrap gap-2 overflow-y-auto max-h-[calc(100%-2rem)] pb-2">
              {currentStep.heap.length === 0 && <span className="text-sm text-muted-foreground italic">Empty Heap</span>}
              {currentStep.heap.map((val, idx) => {
                const isSwap = currentStep.swapIndices.includes(idx);
                const isActive = currentStep.activeIndices.includes(idx) && !isSwap;
                return (
                  <div key={idx} className="flex flex-col items-center group min-w-[48px]">
                    <div className={`w-12 h-12 flex items-center justify-center rounded-lg border-2 font-mono font-bold transition-all duration-300 transform
                        ${isSwap ? 'border-swap bg-swap/10 text-swap scale-110 z-10' : isActive ? 'border-highlight bg-highlight/10 text-highlight scale-105 z-10' : 'border-border bg-background text-foreground'}
                      `}>
                      {val}
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground mt-1">{idx}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className="md:w-[30%] h-[300px] md:h-full shrink-0">
          <LogPanel logs={logs} />
        </div>
      </div>
    </LayoutContainer>
  );
}

function HeapTreeSVG({ heap, activeIndices, swapIndices }: any) {
  if (heap.length === 0) return null;
  
  // Math formulation to guarantee no overlap & dynamic zoom
  const d = Math.ceil(Math.log2(heap.length + 1));
  const leafSpacing = 70;
  const deepestNodes = Math.pow(2, Math.max(0, d - 1));
  const totalW = Math.max(600, deepestNodes * leafSpacing);
  const totalH = Math.max(300, d * 75 + 40);

  const vX = -totalW / 2 - 20;
  const viewBox = `${vX} 0 ${totalW + 40} ${totalH}`;
  const radius = 22;

  const getCoords = (index: number) => {
    if (index === 0) return { x: 0, y: 40 };
    const level = Math.floor(Math.log2(index + 1));
    const indexInLevel = index - (Math.pow(2, level) - 1);
    const nodesInLevel = Math.pow(2, level);
    const step = totalW / nodesInLevel;
    const x = (indexInLevel + 0.5) * step - (totalW / 2);
    const y = level * 75 + 40;
    return { x, y };
  };

  const nodes = heap.map((val: number, i: number) => ({ val, i, ...getCoords(i) }));

  return (
    <svg viewBox={viewBox} className="w-full h-full max-h-full">
      {heap.map((_, i) => {
        if (i === 0) return null;
        const parent = Math.floor((i - 1) / 2);
        const pNode = nodes[parent]; const cNode = nodes[i];
        const isSwap = swapIndices.includes(i) && swapIndices.includes(parent);
        const isActive = activeIndices.includes(i) && activeIndices.includes(parent);
        return (
          <line key={`link-${i}`} x1={pNode.x} y1={pNode.y} x2={cNode.x} y2={cNode.y} strokeWidth="2" 
            className="transition-colors duration-300" stroke={isSwap ? 'var(--swap)' : isActive ? 'var(--highlight)' : 'var(--border)'} />
        );
      })}
      {nodes.map((node: any) => {
        const isSwap = swapIndices.includes(node.i);
        const isActive = activeIndices.includes(node.i) && !isSwap;
        return (
          <g key={node.i} className="transition-all duration-300" transform={`translate(${node.x}, ${node.y})`}>
            <circle r={radius} className="transition-all duration-300" fill={isSwap ? 'var(--swap)' : isActive ? 'var(--highlight)' : 'var(--background)'}
              stroke={isSwap ? 'var(--swap)' : isActive ? 'var(--highlight)' : 'var(--border)'} strokeWidth="2" fillOpacity={isSwap||isActive ? 0.2 : 1} />
            <text textAnchor="middle" alignmentBaseline="central" dy="1" className={`font-mono text-sm font-bold pointer-events-none ${isSwap ? 'fill-[var(--swap)]' : isActive ? 'fill-[var(--highlight)]' : 'fill-[var(--foreground)]'}`}>
              {node.val}
            </text>
          </g>
        );
      })}
    </svg>
  );
}


// --- RED-BLACK TREE VIEW ---
type RBTColor = 'RED' | 'BLACK';
class RBTNode {
  val: number; color: RBTColor; id: string;
  left: RBTNode | null = null; right: RBTNode | null = null; parent: RBTNode | null = null;
  x: number = 0; y: number = 0;
  constructor(val: number, id?: string) { this.val = val; this.color = 'RED'; this.id = id || Math.random().toString(36).substring(2); }
  clone(): RBTNode { const n = new RBTNode(this.val, this.id); n.color = this.color; return n; }
}

function cloneTree(node: RBTNode | null, parent: RBTNode | null = null): RBTNode | null {
  if (!node) return null;
  const n = node.clone();
  n.parent = parent;
  n.left = cloneTree(node.left, n);
  n.right = cloneTree(node.right, n);
  return n;
}

type RBTStep = { root: RBTNode | null; activeNodes: string[]; highlightNodes: string[]; searchPointer: string | null; log: LogEntry };

function RedBlackTreeView() {
  const [inputValue, setInputValue] = useState('');
  const [allowDuplicates, setAllowDuplicates] = useState(false);

  const initialState: RBTStep = {
    root: null, activeNodes: [], highlightNodes: [], searchPointer: null,
    log: { id: 'init', text: 'Red-Black Tree ready.', type: 'info' }
  };

  const { steps, currentIndex, currentStep, nextStep, prevStep, runOperation } = useTimeTravel<RBTStep>(initialState);

  const handleInsert = () => {
    const val = inputValue.trim() ? parseInt(inputValue) : Math.floor(Math.random() * 99) + 1;
    setInputValue('');

    runOperation((lastState) => {
      const newSteps: RBTStep[] = [];
      let currentRoot = cloneTree(lastState.root);
      
      const push = (a: string[], h: string[], sp: string | null, t: string, type: LogEntry['type'] = 'info') => {
        newSteps.push({ root: cloneTree(currentRoot), activeNodes: a, highlightNodes: h, searchPointer: sp, log: { id: Math.random()+'', text: t, type } });
      };

      push([], [], null, `Starting insertion for ${val}...`, 'info');

      let z = new RBTNode(val);
      let y: RBTNode | null = null;
      let x = currentRoot;

      while (x !== null) {
        y = x;
        push([x.id], [], null, `Comparing ${val} with ${x.val}.`, 'highlight');
        if (z.val < x.val) x = x.left;
        else if (z.val > x.val) x = x.right;
        else {
          if (!allowDuplicates) {
            push([x.id], [], null, `Value ${val} already exists. Allow Duplicates is OFF. Aborting.`, 'error');
            return newSteps;
          } else {
            push([x.id], [], null, `Value ${val} already exists. Allow Duplicates is ON. Routing right.`, 'highlight');
            x = x.right;
          }
        }
      }

      z.parent = y;
      if (y === null) {
        currentRoot = z;
      } else if (z.val < y.val) {
        y.left = z;
      } else {
        y.right = z;
      }

      push([z.id], [], null, `Inserted ${val} as a RED node. Starting fixup...`, 'info');

      const leftRotate = (n: RBTNode) => {
        let rightChild = n.right!;
        n.right = rightChild.left;
        if (rightChild.left) rightChild.left.parent = n;
        rightChild.parent = n.parent;
        if (!n.parent) currentRoot = rightChild;
        else if (n === n.parent.left) n.parent.left = rightChild;
        else n.parent.right = rightChild;
        rightChild.left = n;
        n.parent = rightChild;
      };

      const rightRotate = (n: RBTNode) => {
        let leftChild = n.left!;
        n.left = leftChild.right;
        if (leftChild.right) leftChild.right.parent = n;
        leftChild.parent = n.parent;
        if (!n.parent) currentRoot = leftChild;
        else if (n === n.parent.right) n.parent.right = leftChild;
        else n.parent.left = leftChild;
        leftChild.right = n;
        n.parent = leftChild;
      };

      while (z.parent && z.parent.color === 'RED') {
        let gp = z.parent.parent;
        if (!gp) break;

        if (z.parent === gp.left) {
          let uncle = gp.right;
          if (uncle && uncle.color === 'RED') {
            push([], [z.parent.id, uncle.id, gp.id], null, "Case 1: Uncle is RED. Recolor parent & uncle BLACK, grandparent RED.", 'swap');
            z.parent.color = 'BLACK'; uncle.color = 'BLACK'; gp.color = 'RED'; z = gp;
            push([z.id], [], null, "Moved focus to grandparent.", 'info');
          } else {
            if (z === z.parent.right) {
              z = z.parent;
              push([z.id], [], null, "Case 2: Node is Right child, Uncle BLACK. Left Rotate on parent.", 'swap');
              leftRotate(z);
              push([z.id], [], null, "Rotated Left.", 'info');
            }
            push([], [z.parent!.id, z.parent!.parent!.id], null, "Case 3: Node Left child, Uncle BLACK. Recolor parent BLACK, grandparent RED. Right Rotate.", 'swap');
            z.parent!.color = 'BLACK'; z.parent!.parent!.color = 'RED';
            rightRotate(z.parent!.parent!);
            push([z.id], [], null, "Rotated Right. Fixup complete for this subtree.", 'info');
          }
        } else {
          let uncle = gp.left;
          if (uncle && uncle.color === 'RED') {
            push([], [z.parent.id, uncle.id, gp.id], null, "Case 1: Uncle is RED. Recolor parent & uncle BLACK, grandparent RED.", 'swap');
            z.parent.color = 'BLACK'; uncle.color = 'BLACK'; gp.color = 'RED'; z = gp;
            push([z.id], [], null, "Moved focus to grandparent.", 'info');
          } else {
            if (z === z.parent.left) {
              z = z.parent;
              push([z.id], [], null, "Case 2: Node is Left child, Uncle BLACK. Right Rotate on parent.", 'swap');
              rightRotate(z);
              push([z.id], [], null, "Rotated Right.", 'info');
            }
            push([], [z.parent!.id, z.parent!.parent!.id], null, "Case 3: Node Right child, Uncle BLACK. Recolor parent BLACK, grandparent RED. Left Rotate.", 'swap');
            z.parent!.color = 'BLACK'; z.parent!.parent!.color = 'RED';
            leftRotate(z.parent!.parent!);
            push([z.id], [], null, "Rotated Left. Fixup complete for this subtree.", 'info');
          }
        }
      }

      if (currentRoot!.color === 'RED') {
        currentRoot!.color = 'BLACK';
        push([], [], null, "Root must be BLACK. Recoloring root.", 'info');
      }

      push([], [], null, `Insertion complete.`, 'success');
      return newSteps;
    });
  };

  const handleSearch = () => {
    const val = parseInt(inputValue);
    if (!val) return;

    runOperation((lastState) => {
      const newSteps: RBTStep[] = [];
      const push = (a: string[], h: string[], sp: string | null, t: string, type: LogEntry['type'] = 'info') => {
        newSteps.push({ root: lastState.root, activeNodes: a, highlightNodes: h, searchPointer: sp, log: { id: Math.random()+'', text: t, type } });
      };

      push([], [], null, `Searching for ${val}...`, 'info');
      let current = lastState.root;

      while (current) {
        push([current.id], [], current.id, `At node ${current.val}. ${val === current.val ? 'Found it!' : val < current.val ? 'Go left.' : 'Go right.'}`, val === current.val ? 'success' : 'highlight');
        if (current.val === val) break;
        current = val < current.val ? current.left : current.right;
      }
      
      if (!current) push([], [], null, `Value ${val} not found in the tree.`, 'error');
      else push([], [], current.id, `Search complete. Target found.`, 'success');

      return newSteps;
    });
  };

  const handleErase = () => {
    const val = parseInt(inputValue);
    if (!val) return;
    setInputValue('');

    runOperation((lastState) => {
      const newSteps: RBTStep[] = [];
      let currentRoot = cloneTree(lastState.root);
      
      const push = (a: string[], h: string[], sp: string | null, t: string, type: LogEntry['type'] = 'info') => {
        newSteps.push({ root: cloneTree(currentRoot), activeNodes: a, highlightNodes: h, searchPointer: sp, log: { id: Math.random()+'', text: t, type } });
      };

      push([], [], null, `Starting erase for ${val}...`, 'info');

      // 1. Find the node
      let z = currentRoot;
      while (z !== null) {
        push([z.id], [], z.id, `Searching for value to erase... at node ${z.val}`, 'highlight');
        if (val === z.val) {
          break;
        } else if (val < z.val) {
          z = z.left;
        } else {
          z = z.right;
        }
      }

      if (!z) {
        push([], [], null, `Value ${val} not found. Cannot erase.`, 'error');
        return newSteps;
      }

      push([z.id], [], null, `Node ${val} found. Proceeding with deletion.`, 'success');

      // Helper rotations
      const leftRotate = (n: RBTNode) => {
        let rightChild = n.right!;
        n.right = rightChild.left;
        if (rightChild.left) rightChild.left.parent = n;
        rightChild.parent = n.parent;
        if (!n.parent) currentRoot = rightChild;
        else if (n === n.parent.left) n.parent.left = rightChild;
        else n.parent.right = rightChild;
        rightChild.left = n;
        n.parent = rightChild;
      };

      const rightRotate = (n: RBTNode) => {
        let leftChild = n.left!;
        n.left = leftChild.right;
        if (leftChild.right) leftChild.right.parent = n;
        leftChild.parent = n.parent;
        if (!n.parent) currentRoot = leftChild;
        else if (n === n.parent.right) n.parent.right = leftChild;
        else n.parent.left = leftChild;
        leftChild.right = n;
        n.parent = leftChild;
      };

      let y = z; 
      let yOriginalColor = y.color;
      let x: RBTNode | null = null;
      let xParent: RBTNode | null = null;

      if (z.left === null) {
        x = z.right;
        xParent = z.parent;
        if (!z.parent) currentRoot = x;
        else if (z === z.parent.left) z.parent.left = x;
        else z.parent.right = x;
        if (x) x.parent = xParent;
        push([], [], null, `Node has <= 1 child. Spliced node out.`, 'info');
      } else if (z.right === null) {
        x = z.left;
        xParent = z.parent;
        if (!z.parent) currentRoot = x;
        else if (z === z.parent.left) z.parent.left = x;
        else z.parent.right = x;
        if (x) x.parent = xParent;
        push([], [], null, `Node has <= 1 child. Spliced node out.`, 'info');
      } else {
        y = z.right;
        while (y.left !== null) y = y.left;
        yOriginalColor = y.color;
        x = y.right;

        push([y.id], [z.id], null, `Node found, replacing with in-order successor ${y.val}.`, 'info');
        
        if (y.parent === z) {
          xParent = y;
        } else {
          xParent = y.parent;
          if (y.parent) y.parent.left = x;
          if (x) x.parent = y.parent;
          y.right = z.right;
          if (y.right) y.right.parent = y;
        }

        if (!z.parent) currentRoot = y;
        else if (z === z.parent.left) z.parent.left = y;
        else z.parent.right = y;
        y.parent = z.parent;
        y.color = z.color;
        y.left = z.left;
        if (y.left) y.left.parent = y;
        
        push([y.id], [], null, `Replaced node with in-order successor.`, 'info');
      }

      const getColor = (n: RBTNode | null) => n ? n.color : 'BLACK';

      if (yOriginalColor === 'BLACK') {
        push([], [], null, `Original color was BLACK. Fixing double black violation...`, 'error');
        
        while (x !== currentRoot && getColor(x) === 'BLACK') {
          if (x === (xParent ? xParent.left : null)) {
            let w = xParent!.right;
            if (getColor(w) === 'RED') {
              push([], w ? [w.id, xParent!.id] : [], null, "Fixing double black violation: performing color flip. Sibling is RED. Left rotate parent.", 'swap');
              if (w) w.color = 'BLACK';
              xParent!.color = 'RED';
              leftRotate(xParent!);
              w = xParent!.right;
              push([], [], null, "Rotated Left.", 'info');
            }
            if (getColor(w?.left || null) === 'BLACK' && getColor(w?.right || null) === 'BLACK') {
              push([], w ? [w.id] : [], null, "Fixing double black violation: performing color flip. Sibling and children are BLACK. Move focus up.", 'swap');
              if (w) w.color = 'RED';
              x = xParent;
              xParent = x ? x.parent : null;
            } else {
              if (getColor(w?.right || null) === 'BLACK') {
                push([], w?.left ? [w.left.id, w.id] : [], null, "Fixing double black: performing Right Rotation on sibling.", 'swap');
                if (w!.left) w!.left.color = 'BLACK';
                if (w) w.color = 'RED';
                rightRotate(w!);
                w = xParent!.right;
                push([], [], null, "Rotated Right.", 'info');
              }
              push([], w ? [w.id, xParent!.id] : [], null, "Fixing double black: performing Left Rotation on parent.", 'swap');
              if (w) w.color = xParent!.color;
              xParent!.color = 'BLACK';
              if (w?.right) w.right.color = 'BLACK';
              leftRotate(xParent!);
              push([], [], null, "Rotated Left. Double black violation fixed.", 'success');
              x = currentRoot;
              break;
            }
          } else {
            let w = xParent!.left;
            if (getColor(w) === 'RED') {
              push([], w ? [w.id, xParent!.id] : [], null, "Fixing double black violation: performing color flip. Sibling is RED. Right rotate parent.", 'swap');
              if (w) w.color = 'BLACK';
              xParent!.color = 'RED';
              rightRotate(xParent!);
              w = xParent!.left;
              push([], [], null, "Rotated Right.", 'info');
            }
            if (getColor(w?.right || null) === 'BLACK' && getColor(w?.left || null) === 'BLACK') {
              push([], w ? [w.id] : [], null, "Fixing double black violation: performing color flip. Sibling and children are BLACK. Move focus up.", 'swap');
              if (w) w.color = 'RED';
              x = xParent;
              xParent = x ? x.parent : null;
            } else {
              if (getColor(w?.left || null) === 'BLACK') {
                push([], w?.right ? [w.right.id, w.id] : [], null, "Fixing double black: performing Left Rotation on sibling.", 'swap');
                if (w!.right) w!.right.color = 'BLACK';
                if (w) w.color = 'RED';
                leftRotate(w!);
                w = xParent!.left;
                push([], [], null, "Rotated Left.", 'info');
              }
              push([], w ? [w.id, xParent!.id] : [], null, "Fixing double black: performing Right Rotation on parent.", 'swap');
              if (w) w.color = xParent!.color;
              xParent!.color = 'BLACK';
              if (w?.left) w.left.color = 'BLACK';
              rightRotate(xParent!);
              push([], [], null, "Rotated Right. Double black violation fixed.", 'success');
              x = currentRoot;
              break;
            }
          }
        }
        if (x) x.color = 'BLACK';
        push([], [], null, "Ensure node is BLACK.", 'info');
      }

      push([], [], null, `Erase of ${val} complete.`, 'success');
      return newSteps;
    });
  };

  const handleClear = () => runOperation(() => [initialState]);

  // --- Dynamic Layout & Zoom-to-Fit ---
  const getDepth = (n: RBTNode|null): number => n ? 1 + Math.max(getDepth(n.left), getDepth(n.right)) : 0;
  const depth = getDepth(currentStep.root);
  const initialHSpacing = Math.max(120, Math.pow(2, depth - 2) * 45); 

  const buildLayout = (node: RBTNode | null, x: number, y: number, hSpacing: number) => {
    if (!node) return;
    node.x = x; node.y = y;
    if (node.left) buildLayout(node.left, x - hSpacing, y + 80, hSpacing / 2);
    if (node.right) buildLayout(node.right, x + hSpacing, y + 80, hSpacing / 2);
  };
  buildLayout(currentStep.root, 0, 40, initialHSpacing);

  let minX = 0, maxX = 0, maxY = 0;
  const measure = (node: RBTNode | null) => {
    if (!node) return;
    if (node.x < minX) minX = node.x;
    if (node.x > maxX) maxX = node.x;
    if (node.y > maxY) maxY = node.y;
    measure(node.left); measure(node.right);
  };
  measure(currentStep.root);

  const paddingX = 70; const paddingY = 70;
  const vWidth = Math.max(maxX - minX + paddingX * 2, 700);
  const vHeight = Math.max(maxY + paddingY * 2, 400);
  const vX = minX - paddingX;
  const viewBox = `${vX} 0 ${vWidth} ${vHeight}`;

  const renderNodes = (node: RBTNode | null): React.ReactNode[] => {
    if (!node) return [];
    let res: React.ReactNode[] = [];
    if (node.left) {
      res.push(<line key={`l-${node.id}`} x1={node.x} y1={node.y} x2={node.left.x} y2={node.left.y} stroke="var(--border)" strokeWidth="2" />);
      res = res.concat(renderNodes(node.left));
    }
    if (node.right) {
      res.push(<line key={`r-${node.id}`} x1={node.x} y1={node.y} x2={node.right.x} y2={node.right.y} stroke="var(--border)" strokeWidth="2" />);
      res = res.concat(renderNodes(node.right));
    }
    
    const isActive = currentStep.activeNodes.includes(node.id);
    const isHighlight = currentStep.highlightNodes.includes(node.id);
    const bgFill = node.color === 'RED' ? 'var(--rbt-red)' : 'var(--rbt-black)';

    res.push(
      <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="transition-all duration-300">
        <circle r="22" fill={bgFill} stroke={isActive || isHighlight ? 'var(--highlight)' : 'var(--border)'} 
          strokeWidth={isActive || isHighlight ? 4 : 2} className="transition-all duration-300 shadow-md" 
          filter={isHighlight ? 'drop-shadow(0 0 8px var(--highlight))' : 'none'}
        />
        <text textAnchor="middle" alignmentBaseline="central" dy="1" fill="#ffffff" className="font-mono font-bold text-sm pointer-events-none">
          {node.val}
        </text>

        {/* Visual Search Pointer */}
        {currentStep.searchPointer === node.id && (
          <g>
             <circle r="34" fill="none" stroke="var(--highlight)" strokeWidth="3" strokeDasharray="6 6" opacity="0.8">
                <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite" />
             </circle>
             <polygon points="-8,-48 8,-48 0,-28" fill="var(--highlight)">
                <animateTransform attributeName="transform" type="translate" values="0,0; 0,-8; 0,0" dur="1s" repeatCount="indefinite" />
             </polygon>
          </g>
        )}
      </g>
    );
    return res;
  };

  const logs = steps.slice(0, currentIndex + 1).map(s => s.log);

  return (
    <LayoutContainer>
      <div className="shrink-0 bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-4">
        <input 
          type="number" value={inputValue} onChange={e => setInputValue(e.target.value)} placeholder="Value"
          className="w-24 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary font-mono"
        />
        <button onClick={handleInsert} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 flex items-center gap-2 active:scale-95">
          <Play className="w-4 h-4" /> Insert
        </button>
        <button onClick={handleErase} disabled={!inputValue} className="bg-surface border border-border text-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-muted disabled:opacity-50 flex items-center gap-2 active:scale-95">
          <Minus className="w-4 h-4 text-swap" /> Erase
        </button>
        <button onClick={handleSearch} disabled={!inputValue} className="bg-surface border border-border text-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-muted disabled:opacity-50 flex items-center gap-2 active:scale-95">
          <SearchIcon className="w-4 h-4 text-highlight" /> Search
        </button>
        <button onClick={handleClear} className="bg-surface border border-border text-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-muted disabled:opacity-50 flex items-center gap-2 active:scale-95">
          <Trash2 className="w-4 h-4 text-muted-foreground" /> Clear
        </button>
        
        <div className="flex items-center gap-2 ml-2 md:ml-4 border-l border-border pl-2 md:pl-4">
          <button onClick={() => setAllowDuplicates(!allowDuplicates)} className="flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors">
             {allowDuplicates ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-muted-foreground" />}
             Allow Duplicates
          </button>
        </div>

        <TimeTravelControls currentIndex={currentIndex} totalSteps={steps.length} nextStep={nextStep} prevStep={prevStep} />
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
        <div className="md:w-[70%] h-full bg-surface border border-border rounded-xl p-4 overflow-hidden flex items-center justify-center relative shadow-sm min-h-[400px]">
          <h3 className="absolute top-4 left-4 text-xs font-bold uppercase tracking-widest text-muted-foreground z-10">Tree View</h3>
          <div className="w-full h-full flex items-center justify-center relative">
            {currentStep.root ? (
              <svg viewBox={viewBox} className="w-full h-full max-h-full absolute inset-0">
                {renderNodes(currentStep.root)}
              </svg>
            ) : (
              <p className="text-muted-foreground italic">Tree is empty. Insert a node.</p>
            )}
          </div>
        </div>
        <div className="md:w-[30%] h-[300px] md:h-full shrink-0">
          <LogPanel logs={logs} />
        </div>
      </div>
    </LayoutContainer>
  );
}


// --- HASH TABLE VIEW ---
type HashNode = { key: string, val: string, id: string };
type HashStep = { buckets: HashNode[][]; hashVisual: {key: string, code: number | null, index: number | null} | null; activeBucket: number | null; activeNodeId: string | null; log: LogEntry };

function HashTableView() {
  const NUM_BUCKETS = 8;
  const [inputKey, setInputKey] = useState('');

  const initialState: HashStep = {
    buckets: Array.from({length: NUM_BUCKETS}, () => []),
    hashVisual: null, activeBucket: null, activeNodeId: null,
    log: { id: 'init', text: `Hash Table initialized with ${NUM_BUCKETS} buckets.`, type: 'info' }
  };

  const { steps, currentIndex, currentStep, nextStep, prevStep, runOperation } = useTimeTravel<HashStep>(initialState);

  const hashString = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash += str.charCodeAt(i);
    return hash;
  };

  const cloneBuckets = (buckets: HashNode[][]) => buckets.map(chain => [...chain]);

  const handleInsert = () => {
    const key = inputKey.trim();
    if (!key) return;
    setInputKey('');

    runOperation((lastState) => {
      const newSteps: HashStep[] = [];
      const buckets = cloneBuckets(lastState.buckets);
      
      const push = (visual: any, bId: number | null, nId: string | null, t: string, type: LogEntry['type'] = 'info') => {
        newSteps.push({ buckets: cloneBuckets(buckets), hashVisual: visual, activeBucket: bId, activeNodeId: nId, log: { id: Math.random()+'', text: t, type } });
      };

      push(null, null, null, `Inserting key: "${key}"`, 'info');
      
      push({ key, code: null, index: null }, null, null, `Passing "${key}" to Hash Function...`, 'highlight');
      const hashCode = hashString(key);
      push({ key, code: hashCode, index: null }, null, null, `Hash function computed: charCode sum = ${hashCode}`, 'highlight');

      const index = hashCode % NUM_BUCKETS;
      push({ key, code: hashCode, index }, null, null, `Modulo: ${hashCode} % ${NUM_BUCKETS} = ${index}. Target bucket is ${index}.`, 'highlight');
      push(null, index, null, `Navigating to Bucket [${index}].`, 'info');

      const currentBucket = buckets[index];
      let found = false;
      
      if (currentBucket.length === 0) {
        push(null, index, null, `Bucket [${index}] is empty. Creating new node.`, 'info');
      } else {
        push(null, index, null, `Collision! Bucket [${index}] has items. Traversing linked list...`, 'swap');
        for (let i = 0; i < currentBucket.length; i++) {
          push(null, index, currentBucket[i].id, `Comparing with key "${currentBucket[i].key}"...`, 'highlight');
          if (currentBucket[i].key === key) {
            found = true;
            push(null, index, currentBucket[i].id, `Key "${key}" already exists! Value updated.`, 'success');
            break;
          }
        }
      }

      if (!found) {
        currentBucket.push({ key, val: "val", id: Math.random().toString(36).substring(2) });
        push(null, index, null, `Appended "${key}" to bucket [${index}]'s linked list.`, 'success');
      }

      push(null, null, null, `Operation complete.`, 'info');
      return newSteps;
    });
  };

  const handleSearch = () => {
    const key = inputKey.trim();
    if (!key) return;

    runOperation((lastState) => {
      const newSteps: HashStep[] = [];
      const buckets = cloneBuckets(lastState.buckets);
      
      const push = (visual: any, bId: number | null, nId: string | null, t: string, type: LogEntry['type'] = 'info') => {
        newSteps.push({ buckets: cloneBuckets(buckets), hashVisual: visual, activeBucket: bId, activeNodeId: nId, log: { id: Math.random()+'', text: t, type } });
      };

      push(null, null, null, `Searching for key: "${key}"`, 'info');
      const hashCode = hashString(key);
      const index = hashCode % NUM_BUCKETS;
      
      push({ key, code: hashCode, index }, null, null, `Hash computation: ${hashCode} % ${NUM_BUCKETS} = bucket ${index}.`, 'highlight');
      push(null, index, null, `Checking Bucket [${index}]...`, 'info');

      const currentBucket = buckets[index];
      let found = false;
      
      if (currentBucket.length === 0) {
        push(null, index, null, `Bucket [${index}] is empty. Key not found.`, 'error');
      } else {
        push(null, index, null, `Traversing linked list...`, 'info');
        for (let i = 0; i < currentBucket.length; i++) {
          push(null, index, currentBucket[i].id, `Comparing with key "${currentBucket[i].key}"...`, 'highlight');
          if (currentBucket[i].key === key) {
            found = true;
            push(null, index, currentBucket[i].id, `Found key "${key}"!`, 'success');
            break;
          }
        }
        if (!found) push(null, index, null, `End of list reached. Key "${key}" not found.`, 'error');
      }

      return newSteps;
    });
  };

  const logs = steps.slice(0, currentIndex + 1).map(s => s.log);

  // Math sizing for auto-fit SVG Hash Table
  const bucketSpacing = 50;
  const bucketHeight = 40;
  const nodeWidth = 70;
  const nodeSpacing = 100;
  
  const totalHeight = NUM_BUCKETS * bucketSpacing + 20;
  const maxChain = Math.max(0, ...currentStep.buckets.map(b => b.length));
  const totalWidth = Math.max(400, 110 + maxChain * nodeSpacing + 20);

  return (
    <LayoutContainer>
      <div className="shrink-0 bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-4">
        <input 
          type="text" value={inputKey} onChange={e => setInputKey(e.target.value)} placeholder="e.g. Apple"
          className="w-32 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary font-mono"
        />
        <button onClick={handleInsert} disabled={!inputKey} className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 active:scale-95">
          <Play className="w-4 h-4" /> Insert
        </button>
        <button onClick={handleSearch} disabled={!inputKey} className="bg-surface border border-border text-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-muted disabled:opacity-50 flex items-center gap-2 active:scale-95">
          <SearchIcon className="w-4 h-4 text-highlight" /> Search
        </button>
        
        <TimeTravelControls currentIndex={currentIndex} totalSteps={steps.length} nextStep={nextStep} prevStep={prevStep} />
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
        <div className="md:w-[70%] h-full bg-surface border border-border rounded-xl overflow-hidden relative shadow-sm min-h-[400px] flex flex-col">
          <h3 className="absolute top-4 left-6 text-xs font-bold uppercase tracking-widest text-muted-foreground z-10 shrink-0">Hash Table</h3>
          
          <div className="h-[90px] shrink-0 w-full pt-10 px-4">
            {currentStep.hashVisual && (
              <div className="h-full w-full flex items-center justify-center p-3 bg-muted/40 border border-border rounded-xl text-sm font-mono transition-opacity duration-300">
                <div className="px-3 py-1 bg-background border border-border rounded">"{currentStep.hashVisual.key}"</div>
                <span className="mx-3 text-muted-foreground">→</span>
                <div className="px-3 py-1 bg-primary/10 text-primary border border-primary/30 rounded flex items-center gap-2 shadow-sm">
                  Hash Function 
                  {currentStep.hashVisual.code !== null && <span className="font-bold text-base">= {currentStep.hashVisual.code}</span>}
                </div>
                {currentStep.hashVisual.index !== null && (
                  <>
                    <span className="mx-3 text-muted-foreground">→</span>
                    <div className="px-4 py-1 bg-highlight/15 text-highlight border border-highlight/40 rounded shadow-sm">
                      % {NUM_BUCKETS} = <span className="font-bold text-lg">{currentStep.hashVisual.index}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 w-full p-4 flex items-center justify-center overflow-hidden">
             <svg viewBox={`0 0 ${totalWidth} ${totalHeight}`} className="w-full h-full max-h-full">
               {currentStep.buckets.map((chain, i) => {
                 const startY = i * bucketSpacing + 10;
                 const isBucketActive = currentStep.activeBucket === i;
                 return (
                   <g key={`bucket-${i}`}>
                     {/* Bucket Index Box */}
                     <rect x={10} y={startY} width={50} height={bucketHeight} rx={8} 
                        fill={isBucketActive ? 'var(--highlight)' : 'var(--background)'} fillOpacity={isBucketActive ? 0.15 : 1}
                        stroke={isBucketActive ? 'var(--highlight)' : 'var(--border)'} strokeWidth="2" className="transition-all duration-300" />
                     <text x={35} y={startY + bucketHeight/2 + 5} textAnchor="middle" 
                        fill={isBucketActive ? 'var(--highlight)' : 'var(--muted-foreground)'} 
                        className="font-mono font-bold text-sm transition-colors">[{i}]</text>
                        
                     {/* Chain Nodes */}
                     {chain.length === 0 && <text x={80} y={startY + bucketHeight/2 + 4} fill="var(--muted-foreground)" className="italic text-sm opacity-50">null</text>}
                     
                     {chain.map((node, j) => {
                        const nX = 90 + j * nodeSpacing;
                        const isActive = currentStep.activeNodeId === node.id;
                        const lineStartX = j === 0 ? 60 : nX - nodeSpacing + nodeWidth;
                        return (
                          <g key={node.id}>
                            <line x1={lineStartX} y1={startY + bucketHeight/2} x2={nX} y2={startY + bucketHeight/2} stroke="var(--border)" strokeWidth="2" />
                            <polygon points={`${nX-6},${startY+bucketHeight/2-4} ${nX},${startY+bucketHeight/2} ${nX-6},${startY+bucketHeight/2+4}`} fill="var(--border)" />
                            
                            <rect x={nX} y={startY} width={nodeWidth} height={bucketHeight} rx={8} 
                               fill={isActive ? 'var(--swap)' : 'var(--background)'} fillOpacity={isActive ? 0.15 : 1}
                               stroke={isActive ? 'var(--swap)' : 'var(--border)'} strokeWidth="2" className="transition-all duration-300" />
                            <text x={nX + nodeWidth/2} y={startY + bucketHeight/2 + 5} textAnchor="middle" 
                               fill={isActive ? 'var(--swap)' : 'var(--foreground)'}
                               className="font-mono text-[13px] font-semibold transition-colors">{node.key}</text>
                          </g>
                        )
                     })}
                   </g>
                 )
               })}
             </svg>
          </div>
        </div>
        
        <div className="md:w-[30%] h-[300px] md:h-full shrink-0">
          <LogPanel logs={logs} />
        </div>
      </div>
    </LayoutContainer>
  );
}
