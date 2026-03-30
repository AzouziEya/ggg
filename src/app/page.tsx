"use client";

import { useState, useRef, useEffect, useCallback, Fragment } from "react";

// ─── TYPES ────────────────────────────────────────────────────────────────────

interface ProspectData {
  metier: string;
  offre: string;
  prix: string;
  nbClients: string;
  ca: string;
  leads: string;
  leadsQualifies: string;
  acquisition: string;
  probleme: string;
  objectif: string;
  reve: string;
  objections: string;
}

type ActionType =
  | "boom"
  | "reformulation"
  | "objection"
  | "question"
  | "transition"
  | "post_call";

interface ParsedSection {
  title: string;
  emoji: string;
  content: string;
  key: string;
}

interface Score {
  probability: number;
  painLevel: number;
  callQuality: number;
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const STEPS = [
  "Brise-glace",
  "Ouverture",
  "Récap profil",
  "Discovery",
  "Reformulation",
  "Recadrage",
  "Transition",
  "Positionnement",
  "Close",
  "Objections",
];

const SECTION_STYLES: Record<
  string,
  { bg: string; border: string; title: string; dot: string }
> = {
  "🔥": {
    bg: "bg-orange-950/40",
    border: "border-orange-500/20",
    title: "text-orange-400",
    dot: "bg-orange-500",
  },
  "🎯": {
    bg: "bg-blue-950/40",
    border: "border-blue-500/20",
    title: "text-blue-400",
    dot: "bg-blue-500",
  },
  "🔴": {
    bg: "bg-red-950/40",
    border: "border-red-500/20",
    title: "text-red-400",
    dot: "bg-red-500",
  },
  "🟡": {
    bg: "bg-yellow-950/40",
    border: "border-yellow-500/20",
    title: "text-yellow-400",
    dot: "bg-yellow-500",
  },
  "💸": {
    bg: "bg-emerald-950/40",
    border: "border-emerald-500/20",
    title: "text-emerald-400",
    dot: "bg-emerald-500",
  },
  "⚠️": {
    bg: "bg-amber-950/40",
    border: "border-amber-500/20",
    title: "text-amber-400",
    dot: "bg-amber-500",
  },
  "✅": {
    bg: "bg-teal-950/40",
    border: "border-teal-500/20",
    title: "text-teal-400",
    dot: "bg-teal-500",
  },
  "❌": {
    bg: "bg-rose-950/40",
    border: "border-rose-500/20",
    title: "text-rose-400",
    dot: "bg-rose-500",
  },
  "💡": {
    bg: "bg-purple-950/40",
    border: "border-purple-500/20",
    title: "text-purple-400",
    dot: "bg-purple-500",
  },
  "📊": {
    bg: "bg-cyan-950/40",
    border: "border-cyan-500/20",
    title: "text-cyan-400",
    dot: "bg-cyan-500",
  },
  "🔗": {
    bg: "bg-indigo-950/40",
    border: "border-indigo-500/20",
    title: "text-indigo-400",
    dot: "bg-indigo-500",
  },
  "⚡": {
    bg: "bg-yellow-950/40",
    border: "border-yellow-500/20",
    title: "text-yellow-400",
    dot: "bg-yellow-500",
  },
};

const DEFAULT_STYLE = {
  bg: "bg-gray-900/50",
  border: "border-gray-700/20",
  title: "text-gray-300",
  dot: "bg-gray-500",
};

const INITIAL: ProspectData = {
  metier: "",
  offre: "",
  prix: "",
  nbClients: "",
  ca: "",
  leads: "",
  leadsQualifies: "",
  acquisition: "",
  probleme: "",
  objectif: "",
  reve: "",
  objections: "",
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function getFirstEmoji(text: string): string {
  const m = text.match(
    /[\u{1F300}-\u{1F9FF}\u{2600}-\u{27FF}]|⚠️|✅|❌|💡|💸|📊|🔴|🟡|🎯|🔥|🔗|⚡/u
  );
  return m ? m[0] : "";
}

function parseOutput(raw: string): ParsedSection[] {
  if (!raw.trim()) return [];
  const results: ParsedSection[] = [];
  const parts = raw.split(/(?=\n## )/);
  let preamble = "";

  for (const part of parts) {
    const trimmed = part.replace(/^\n/, "");
    if (trimmed.startsWith("## ")) {
      if (preamble.trim()) {
        results.push({
          title: "",
          emoji: "",
          content: preamble.trim(),
          key: `pre-${results.length}`,
        });
        preamble = "";
      }
      const nl = trimmed.indexOf("\n");
      const title = nl === -1 ? trimmed.slice(3) : trimmed.slice(3, nl);
      const content = nl === -1 ? "" : trimmed.slice(nl + 1).trim();
      const emoji = getFirstEmoji(title);
      results.push({ title: title.trim(), emoji, content, key: title.trim() });
    } else {
      preamble += part;
    }
  }
  if (preamble.trim())
    results.push({
      title: "",
      emoji: "",
      content: preamble.trim(),
      key: `tail-${results.length}`,
    });

  return results;
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*\n]+?\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="font-semibold text-white">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    )
  );
}

function renderContent(content: string): React.ReactNode {
  const lines = content.split("\n");
  return (
    <div className="space-y-0.5">
      {lines.map((line, i) => {
        const t = line.trim();
        if (!t) return <div key={i} className="h-1.5" />;

        if (
          t.startsWith("- ") ||
          t.startsWith("• ") ||
          t.startsWith("▸ ")
        ) {
          return (
            <div key={i} className="flex items-start gap-2 py-0.5">
              <span className="text-gray-500 mt-0.5 shrink-0 text-xs">▸</span>
              <span className="text-sm text-gray-200 leading-relaxed">
                {renderInline(t.slice(2))}
              </span>
            </div>
          );
        }

        const numMatch = t.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2 py-0.5">
              <span className="text-gray-500 mt-0.5 shrink-0 text-xs w-4">
                {numMatch[1]}.
              </span>
              <span className="text-sm text-gray-200 leading-relaxed">
                {renderInline(numMatch[2])}
              </span>
            </div>
          );
        }

        if (t.startsWith("###")) {
          return (
            <p key={i} className="text-xs font-semibold text-gray-400 mt-2 mb-1 uppercase tracking-wider">
              {t.replace(/^###\s*/, "")}
            </p>
          );
        }

        if (t.startsWith("[") && t.endsWith("]")) {
          return (
            <p key={i} className="text-sm text-gray-500 italic">
              {renderInline(t)}
            </p>
          );
        }

        return (
          <p key={i} className="text-sm text-gray-200 leading-relaxed">
            {renderInline(line)}
          </p>
        );
      })}
    </div>
  );
}

function computeScore(data: ProspectData, notes: string): Score {
  let pts = 0;
  const fields: (keyof ProspectData)[] = [
    "metier", "offre", "prix", "nbClients", "ca", "leads",
    "leadsQualifies", "probleme", "objectif", "reve", "objections",
  ];
  fields.forEach((f) => { if (data[f].trim()) pts += 7; });
  if (data.probleme.length > 100) pts += 8;
  else if (data.probleme.length > 50) pts += 5;
  else if (data.probleme.length > 20) pts += 2;
  if (notes.length > 300) pts += 10;
  else if (notes.length > 100) pts += 6;
  else if (notes.length > 30) pts += 3;

  const text = (data.probleme + " " + notes).toLowerCase();
  const painKws = ["problème","bloqué","frustré","perd","rate","manque","impossible","difficile","urgence","urgent","critique","stressé","épuisé","saturé","débordé"];
  let pain = 0;
  painKws.forEach((k) => { if (text.includes(k)) pain++; });

  return {
    probability: Math.min(Math.round((pts / 90) * 95), 95),
    painLevel: Math.min(pain, 10),
    callQuality: Math.min(Math.round(pts / 9), 10),
  };
}

// ─── SCORE RING ────────────────────────────────────────────────────────────────

function ScoreRing({
  value,
  max,
  color,
  label,
}: {
  value: number;
  max: number;
  color: string;
  label: string;
}) {
  const r = 16;
  const circ = 2 * Math.PI * r;
  const fill = circ * Math.min(value / max, 1);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative">
        <svg
          width="44"
          height="44"
          className="-rotate-90"
          style={{ transform: "rotate(-90deg)" }}
        >
          <circle cx="22" cy="22" r={r} fill="none" stroke="#1a1a2e" strokeWidth="3.5" />
          <circle
            cx="22"
            cy="22"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="3.5"
            strokeDasharray={`${fill} ${circ - fill}`}
            strokeLinecap="round"
            className="ring-fill"
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center text-xs font-bold"
          style={{ color }}
        >
          {value}
        </span>
      </div>
      <span className="text-[9px] text-gray-500 uppercase tracking-wider font-medium">
        {label}
      </span>
    </div>
  );
}

// ─── OUTPUT SECTION ────────────────────────────────────────────────────────────

function OutputSection({
  section,
  idx,
  isLast,
  isStreaming,
}: {
  section: ParsedSection;
  idx: number;
  isLast: boolean;
  isStreaming: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const s = SECTION_STYLES[section.emoji] ?? DEFAULT_STYLE;

  const copy = () => {
    const text = section.title
      ? `${section.title}\n\n${section.content}`
      : section.content;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!section.title) {
    return (
      <div className="px-1 pb-3 text-sm text-gray-400 leading-relaxed section-enter">
        {renderContent(section.content)}
      </div>
    );
  }

  return (
    <div
      className={`${s.bg} border ${s.border} rounded-xl overflow-hidden mb-3 section-enter`}
      style={{ animationDelay: `${idx * 60}ms` }}
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className={`w-1.5 h-1.5 rounded-full ${s.dot} shrink-0`} />
          <h3 className={`font-semibold text-sm ${s.title}`}>{section.title}</h3>
        </div>
        <button
          onClick={copy}
          className="text-[11px] text-gray-600 hover:text-gray-300 transition-colors px-2 py-0.5 rounded hover:bg-white/5"
        >
          {copied ? "✓ Copié" : "Copier"}
        </button>
      </div>
      <div className="px-4 py-3">
        {renderContent(section.content)}
        {isLast && isStreaming && (
          <span className="inline-block w-0.5 h-4 bg-indigo-400 ml-1 animate-pulse" />
        )}
      </div>
    </div>
  );
}

// ─── FORM FIELD ────────────────────────────────────────────────────────────────

function Field({
  label,
  value,
  onChange,
  placeholder,
  rows,
  small,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  small?: boolean;
}) {
  const base =
    "w-full bg-white/[0.04] border border-white/8 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-700 focus:outline-none focus:border-indigo-500/40 focus:bg-white/[0.06] transition-all resize-none";
  return (
    <div className={small ? "" : "space-y-1"}>
      <label className="block text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1">
        {label}
      </label>
      {rows ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows}
          className={base}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={base}
        />
      )}
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function ClosingBrain() {
  const [data, setData] = useState<ProspectData>(INITIAL);
  const [notes, setNotes] = useState("");
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeAction, setActiveAction] = useState<ActionType | null>(null);
  const [stepIdx, setStepIdx] = useState(3);
  const [objInput, setObjInput] = useState("");
  const [showObjField, setShowObjField] = useState(false);
  const [copyAll, setCopyAll] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const score = computeScore(data, notes);
  const sections = parseOutput(output);

  const upd = (field: keyof ProspectData) => (v: string) =>
    setData((prev) => ({ ...prev, [field]: v }));

  // Auto-scroll output
  useEffect(() => {
    if (isLoading) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [output, isLoading]);

  const generate = useCallback(
    async (action: ActionType) => {
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setIsLoading(true);
      setOutput("");
      setActiveAction(action);

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            prospectData: data,
            notes,
            currentStep: STEPS[stepIdx],
            objection: objInput,
          }),
          signal: ctrl.signal,
        });

        if (!res.body) {
          setOutput("## ❌ Erreur\n\nPas de réponse du serveur.");
          return;
        }

        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let acc = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += dec.decode(value, { stream: true });
          setOutput(acc);
        }
        acc += dec.decode();
        setOutput(acc);
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
        setOutput(
          `## ❌ Erreur\n\n${e instanceof Error ? e.message : "Erreur inconnue"}`
        );
      } finally {
        setIsLoading(false);
      }
    },
    [data, notes, stepIdx, objInput]
  );

  const handleObjBtn = () => {
    if (!showObjField) {
      setShowObjField(true);
    } else if (objInput.trim()) {
      generate("objection");
    } else {
      setShowObjField(false);
    }
  };

  const copyAllOutput = () => {
    navigator.clipboard.writeText(output).then(() => {
      setCopyAll(true);
      setTimeout(() => setCopyAll(false), 2000);
    });
  };

  // Score color helpers
  const probColor =
    score.probability >= 70
      ? "#10b981"
      : score.probability >= 40
      ? "#f59e0b"
      : "#ef4444";
  const painColor =
    score.painLevel >= 7
      ? "#ef4444"
      : score.painLevel >= 4
      ? "#f97316"
      : "#6b7280";
  const qualityColor =
    score.callQuality >= 7
      ? "#10b981"
      : score.callQuality >= 4
      ? "#f59e0b"
      : "#6b7280";

  return (
    <div className="h-screen flex flex-col bg-[#07070e] text-white overflow-hidden">
      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <header className="flex items-center gap-4 px-4 py-3 border-b border-white/[0.06] bg-[#09090f] shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 bg-gradient-to-br from-orange-500 to-pink-600 rounded-lg flex items-center justify-center text-sm font-black">
            ⚡
          </div>
          <div>
            <div className="text-sm font-black tracking-tight gradient-text">
              CLOSING BRAIN
            </div>
            <div className="text-[9px] text-gray-600 uppercase tracking-widest -mt-0.5">
              Assistant IA • Temps Réel
            </div>
          </div>
        </div>

        {/* Step tracker */}
        <div className="flex-1 flex items-center gap-1 overflow-x-auto scrollbar-none px-2">
          {STEPS.map((step, i) => {
            const isDone = i < stepIdx;
            const isActive = i === stepIdx;
            return (
              <button
                key={step}
                onClick={() => setStepIdx(i)}
                className={`shrink-0 px-2 py-1 rounded text-[10px] font-semibold transition-all ${
                  isActive
                    ? "bg-indigo-600 text-white step-active shadow-lg shadow-indigo-900/40"
                    : isDone
                    ? "bg-emerald-900/40 text-emerald-400 border border-emerald-700/30"
                    : "bg-white/[0.03] text-gray-600 border border-white/[0.05] hover:border-white/10 hover:text-gray-400"
                }`}
              >
                <span className="mr-1 opacity-50">{i + 1}</span>
                {step}
              </button>
            );
          })}
        </div>

        {/* Score panel */}
        <div className="flex items-center gap-4 shrink-0 border-l border-white/[0.06] pl-4">
          <ScoreRing
            value={score.probability}
            max={100}
            color={probColor}
            label="Closing %"
          />
          <ScoreRing
            value={score.painLevel}
            max={10}
            color={painColor}
            label="Douleur"
          />
          <ScoreRing
            value={score.callQuality}
            max={10}
            color={qualityColor}
            label="Qualité"
          />
        </div>
      </header>

      {/* ── BODY ────────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">
        {/* ── LEFT PANEL ──────────────────────────────────────────────────── */}
        <aside className="w-[400px] shrink-0 flex flex-col border-r border-white/[0.06] bg-[#09090f] overflow-hidden">
          {/* Scrollable form */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {/* Row: Métier + Offre */}
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Métier"
                value={data.metier}
                onChange={upd("metier")}
                placeholder="Coach, Consultant…"
              />
              <Field
                label="Offre"
                value={data.offre}
                onChange={upd("offre")}
                placeholder="Programme, Agence…"
              />
            </div>

            {/* Row: Prix + Clients */}
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Prix / Ticket"
                value={data.prix}
                onChange={upd("prix")}
                placeholder="3 000€, 10K€…"
              />
              <Field
                label="# Clients"
                value={data.nbClients}
                onChange={upd("nbClients")}
                placeholder="0, 5, 20…"
              />
            </div>

            {/* Row: CA + Leads */}
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="CA mensuel"
                value={data.ca}
                onChange={upd("ca")}
                placeholder="5K€/mois…"
              />
              <Field
                label="Leads/semaine"
                value={data.leads}
                onChange={upd("leads")}
                placeholder="10, 30…"
              />
            </div>

            {/* Row: Leads Q + Acquisition */}
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Leads qualifiés"
                value={data.leadsQualifies}
                onChange={upd("leadsQualifies")}
                placeholder="5/semaine…"
              />
              <Field
                label="Acquisition"
                value={data.acquisition}
                onChange={upd("acquisition")}
                placeholder="LinkedIn, Ads…"
              />
            </div>

            {/* Problème */}
            <Field
              label='⚡ Problème (ses mots exacts)'
              value={data.probleme}
              onChange={upd("probleme")}
              placeholder='"Je n&apos;arrive pas à… parce que…"'
              rows={3}
            />

            {/* Row: Objectif + Rêve */}
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Objectif mensuel"
                value={data.objectif}
                onChange={upd("objectif")}
                placeholder="50K€/mois…"
              />
              <Field
                label="Rêve final"
                value={data.reve}
                onChange={upd("reve")}
                placeholder="Liberté, Impact…"
              />
            </div>

            {/* Objections */}
            <Field
              label="Objections identifiées"
              value={data.objections}
              onChange={upd("objections")}
              placeholder="Trop cher, Pas le bon moment…"
              rows={2}
            />
          </div>

          {/* Notes live */}
          <div className="border-t border-white/[0.06] px-4 py-3 shrink-0">
            <label className="block text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1.5">
              📝 Notes live du call
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tape ici pendant le call… Ce qu'il dit, ses réactions, ses hésitations…"
              rows={4}
              className="w-full bg-white/[0.03] border border-white/[0.07] rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-700 focus:outline-none focus:border-indigo-500/30 focus:bg-white/[0.05] transition-all resize-none"
            />
          </div>

          {/* Objection specific input */}
          {showObjField && (
            <div className="border-t border-white/[0.06] px-4 py-2.5 shrink-0 bg-red-950/20">
              <label className="block text-[10px] font-medium text-red-400 uppercase tracking-wider mb-1.5">
                🔴 Objection à traiter
              </label>
              <input
                autoFocus
                value={objInput}
                onChange={(e) => setObjInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && objInput.trim()) generate("objection");
                }}
                placeholder='"C&apos;est trop cher" / "J&apos;ai besoin d&apos;y réfléchir"…'
                className="w-full bg-white/[0.04] border border-red-500/20 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-700 focus:outline-none focus:border-red-500/40 transition-all"
              />
            </div>
          )}

          {/* Action buttons */}
          <div className="border-t border-white/[0.06] px-4 py-3 space-y-2 shrink-0">
            {/* BOOM button */}
            <button
              onClick={() => generate("boom")}
              disabled={isLoading}
              className="boom-glow w-full py-3 rounded-xl font-black text-sm tracking-wide bg-gradient-to-r from-orange-600 via-pink-600 to-indigo-600 hover:from-orange-500 hover:via-pink-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg"
            >
              {isLoading && activeAction === "boom" ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  GÉNÉRATION EN COURS…
                </span>
              ) : (
                "⚡ BOOM — GÉNÉRER TOUT"
              )}
            </button>

            {/* Secondary buttons */}
            <div className="grid grid-cols-5 gap-1.5">
              {(
                [
                  { label: "🔥 Refo", action: "reformulation" as ActionType },
                  { label: "🛡️ Obj", action: "objection" as ActionType, special: true },
                  { label: "❓ Quest", action: "question" as ActionType },
                  { label: "🔗 Trans", action: "transition" as ActionType },
                  { label: "📊 Post", action: "post_call" as ActionType },
                ] as { label: string; action: ActionType; special?: boolean }[]
              ).map(({ label, action, special }) => (
                <button
                  key={action}
                  onClick={() =>
                    special ? handleObjBtn() : generate(action)
                  }
                  disabled={isLoading && activeAction !== action}
                  className={`py-2 rounded-lg text-[11px] font-semibold transition-all border ${
                    special && showObjField
                      ? "bg-red-900/40 border-red-500/30 text-red-300 hover:bg-red-900/60"
                      : activeAction === action && isLoading
                      ? "bg-indigo-900/40 border-indigo-500/30 text-indigo-300 animate-pulse"
                      : "bg-white/[0.04] border-white/[0.08] text-gray-400 hover:bg-white/[0.08] hover:text-gray-200 hover:border-white/15"
                  } disabled:opacity-30 disabled:cursor-not-allowed`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ── RIGHT PANEL (OUTPUT) ──────────────────────────────────────────── */}
        <main className="flex-1 overflow-y-auto relative">
          {/* Toolbar */}
          {output && (
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-2 bg-[#07070e]/90 backdrop-blur border-b border-white/[0.04]">
              <div className="flex items-center gap-2">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${isLoading ? "bg-orange-400 animate-pulse" : "bg-emerald-400"}`}
                />
                <span className="text-xs text-gray-500">
                  {isLoading
                    ? "Génération en cours…"
                    : `${sections.filter((s) => s.title).length} sections — ${STEPS[stepIdx]}`}
                </span>
              </div>
              <button
                onClick={copyAllOutput}
                className="text-xs text-gray-600 hover:text-gray-300 transition-colors px-3 py-1 rounded border border-white/[0.07] hover:border-white/15 hover:bg-white/[0.05]"
              >
                {copyAll ? "✓ Tout copié" : "Copier tout"}
              </button>
            </div>
          )}

          <div className="px-5 py-4">
            {/* Welcome state */}
            {!output && !isLoading && (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-8">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-500/20 to-indigo-600/20 border border-white/10 rounded-2xl flex items-center justify-center text-2xl mb-6">
                  ⚡
                </div>
                <h1 className="text-2xl font-black gradient-text mb-2">
                  CLOSING BRAIN
                </h1>
                <p className="text-gray-500 text-sm mb-8 max-w-md leading-relaxed">
                  Votre cerveau de closing en temps réel. Remplissez le profil
                  prospect, prenez vos notes et cliquez{" "}
                  <strong className="text-orange-400">⚡ BOOM</strong> pour
                  obtenir le script complet.
                </p>

                <div className="grid grid-cols-3 gap-3 w-full max-w-lg mb-8">
                  {[
                    {
                      emoji: "🔥",
                      title: "Reformulation Parfaite",
                      desc: "Ses mots, ses chiffres, son gap",
                    },
                    {
                      emoji: "🎯",
                      title: "Script Prêt à Dire",
                      desc: "Phrase par phrase, actionnable",
                    },
                    {
                      emoji: "🛡️",
                      title: "Réponse Objections",
                      desc: "Scripts anti-objections calibrés",
                    },
                    {
                      emoji: "❓",
                      title: "Prochaine Question",
                      desc: "La meilleure question au bon moment",
                    },
                    {
                      emoji: "💸",
                      title: "Projection Business",
                      desc: "ROI personnalisé avec ses chiffres",
                    },
                    {
                      emoji: "📊",
                      title: "Analyse Post-Call",
                      desc: "Score, insights, prochaine étape",
                    },
                  ].map((f) => (
                    <div
                      key={f.title}
                      className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-3 text-left"
                    >
                      <div className="text-lg mb-1">{f.emoji}</div>
                      <div className="text-xs font-semibold text-gray-300 mb-0.5">
                        {f.title}
                      </div>
                      <div className="text-[11px] text-gray-600">{f.desc}</div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-[11px] text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    <span>10 étapes de closing</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>Score en temps réel</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Claude Opus 4.6</span>
                  </div>
                </div>
              </div>
            )}

            {/* Loading state (before first chunk) */}
            {isLoading && !output && (
              <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
                <div className="flex gap-2">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="w-1.5 h-6 bg-gradient-to-t from-orange-600 to-indigo-500 rounded-full animate-pulse"
                      style={{ animationDelay: `${i * 120}ms` }}
                    />
                  ))}
                </div>
                <p className="text-sm text-gray-500">
                  Analyse en cours…{" "}
                  <span className="text-orange-400">
                    {activeAction === "boom"
                      ? "MODE BOOM"
                      : activeAction?.toUpperCase()}
                  </span>
                </p>
              </div>
            )}

            {/* Output sections */}
            {sections.length > 0 &&
              sections.map((section, i) => (
                <OutputSection
                  key={section.key}
                  section={section}
                  idx={i}
                  isLast={i === sections.length - 1}
                  isStreaming={isLoading}
                />
              ))}

            {/* Streaming raw text (before first ##) */}
            {output && sections.length === 0 && (
              <div
                className={`text-sm text-gray-300 leading-relaxed whitespace-pre-wrap ${isLoading ? "typing-cursor" : ""}`}
              >
                {output}
              </div>
            )}

            <div ref={bottomRef} className="h-4" />
          </div>
        </main>
      </div>
    </div>
  );
}
