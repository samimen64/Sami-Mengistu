import { Tool } from "./types";

export const MVP_TOOLS: Tool[] = [
  {
    id: "tone-rewriter",
    name: "Tone Rewriter",
    tagline: "Instantly rephrase any message to match your exact intent.",
    description: "Paste your message and choose a professional, friendly, blunt, or Gen-Z tone. Get perfect copy instantly.",
    seoTitle: "Free AI Tone Rewriter & Message Professionalizer",
    seoDescription: "Instantly change the tone of emails, slack messages, or social posts. Pick professional, friendly, blunt, or Gen-Z with our fast, free AI rewriter.",
    category: "Writing",
    iconName: "Sparkles",
    tuningExplanation: "Prompt uses strict stylistic constraints defining vocabulary filters, syntactic complexity, and emoji rates per selected tone, completely eliminating conversational preambles.",
    inputs: [
      {
        key: "text",
        label: "Text to Rewrite",
        type: "textarea",
        placeholder: "Type or paste your message here (e.g. 'i cannot make the meeting, please reschedule')...",
        defaultValue: ""
      },
      {
        key: "tone",
        label: "Select Target Tone",
        type: "select",
        options: [
          { value: "professional", label: "💼 Professional & Polished" },
          { value: "friendly", label: "😊 Warm & Friendly" },
          { value: "blunt", label: "🎯 Direct & Blunt" },
          { value: "gen-z", label: "🧢 Gen-Z Slang (low-caps)" }
        ],
        defaultValue: "professional"
      }
    ]
  },
  {
    id: "notes-to-action-items",
    name: "Notes → Action Items",
    tagline: "Turn messy brain dumps and transcripts into execution lists.",
    description: "Paste raw meeting notes, raw outlines, or transcript segments to receive an organized checklist with owners and dates.",
    seoTitle: "Free Meeting Notes to Action Items Checklist Converter",
    seoDescription: "Convert cluttered transcription and meeting notes into clear, structured, and assigned action checklists instantly with AI.",
    category: "Career",
    iconName: "CheckSquare",
    tuningExplanation: "System prompt guides the extraction engine to enforce specific Markdown checklist formatting, fallback assignments for vague references, and high-level summaries.",
    inputs: [
      {
        key: "notes",
        label: "Meeting Notes or Transcript",
        type: "textarea",
        placeholder: "Sarah: Let's launch on Tuesday. Dave needs to fix the checkout bug before then. Mary will handle the announcement post...",
        defaultValue: ""
      }
    ]
  },
  {
    id: "difficult-email-writer",
    name: "Difficult Email Writer",
    tagline: "Draft tricky or uncomfortable emails with total diplomatic grace.",
    description: "Describe the awkward situation (asking for a raise, late deliverable, turning down a candidate) and get 3 polished draft versions.",
    seoTitle: "AI Difficult Email Writer & Professional Situations Builder",
    seoDescription: "Stuck on an uncomfortable email? Describe the situation to instantly get 3 draft styles: concise, empathetic, and formal.",
    category: "Business",
    iconName: "MailOpen",
    tuningExplanation: "Produces three highly differentiated templates by adjusting directness, empathetic pacing, and formal vocabulary levels to ensure the user has the ideal context-dependent option.",
    inputs: [
      {
        key: "situation",
        label: "Describe the Situation",
        type: "textarea",
        placeholder: "Need to explain to a client that we'll be 2 days late on the project deliverable because of server issues...",
        defaultValue: ""
      }
    ]
  },
  {
    id: "regex-explainer",
    name: "Regex Explainer & Builder",
    tagline: "Explain regular expressions or generate patterns from plain speech.",
    description: "Paste an existing regex pattern to understand it in plain English, or describe what you want to match to get a tested pattern.",
    seoTitle: "Free AI Regex Generator & Explainer Tool",
    seoDescription: "Explain regular expressions step-by-step or build a custom tested regex pattern using simple plain English prompts.",
    category: "Dev",
    iconName: "Code2",
    tuningExplanation: "Instructs Gemini to output optimized patterns, explain exactly how each character behaves, and provide direct matching and non-matching test examples.",
    inputs: [
      {
        key: "input",
        label: "Regular Expression or Description",
        type: "textarea",
        placeholder: "Describe matching criteria (e.g. 'extract valid phone numbers') OR paste a pattern (e.g. '^\\+?[1-9]\\d{1,14}$')...",
        defaultValue: ""
      }
    ]
  },
  {
    id: "jd-bias-checker",
    name: "Job Description Bias Checker",
    tagline: "Audit your recruitment copy for gendered, aged, or neurodiverse bias.",
    description: "Paste a job description to instantly score its inclusivity, flag exclusionary language, and get supportive alternatives.",
    seoTitle: "Job Description Unconscious Bias Checker & Inclusivity Tool",
    seoDescription: "Scan job postings for exclusionary gender, age, or diversity bias. Get immediate inclusion scoring and replacement suggestions.",
    category: "Career",
    iconName: "ShieldAlert",
    tuningExplanation: "Engineered around modern HR compliance and inclusion research, scanning for polarizing superlatives, exclusionary age triggers, and hyper-competitive jargon.",
    inputs: [
      {
        key: "jobDescription",
        label: "Paste Job Description",
        type: "textarea",
        placeholder: "We are seeking a young, digital native rockstar coder who can thrive in a hyper-competitive, fast-paced ninja environment...",
        defaultValue: ""
      }
    ]
  }
];

export interface BacklogItem {
  name: string;
  category: ToolCategory;
  tagline: string;
}

export const BACKLOG_TOOLS: BacklogItem[] = [
  { name: "Resignation Letter Generator", category: "Career", tagline: "Write a respectful, burning-no-bridges letter of resignation." },
  { name: "Cold Outreach Opener Generator", category: "Writing", tagline: "Write high-conversion personalized opening statements for Sales." },
  { name: "Error Message Explainer", category: "Dev", tagline: "Paste stack traces or console errors to get direct human-readable fixes." },
  { name: "Recipe Scaler & Substitutor", category: "Lifestyle", tagline: "Instantly adjust recipe yields and find smart dietary alternatives." },
  { name: "Subject Line A/B Generator", category: "Writing", tagline: "Get highly clickable subject lines suited for newsletter campaigns." },
  { name: "Out of Office Auto-Reply", category: "Business", tagline: "Draft professional out-of-office automated templates with ease." },
  { name: "ELI5 (Explain Like I'm 5)", category: "Lifestyle", tagline: "Translate complex scientific or business jargon to a child's level." },
  { name: "PR Description Generator", category: "Dev", tagline: "Generate clean Pull Request descriptions straight from standard git diffs." },
  { name: "Constrained Name Generator", category: "Business", tagline: "Create memorable startup names, code variables, or creative domains." }
];
