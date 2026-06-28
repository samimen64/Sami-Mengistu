export type ToolCategory = "Writing" | "Career" | "Dev" | "Business" | "Lifestyle";

export interface ToolInputSchema {
  key: string;
  label: string;
  type: "text" | "textarea" | "select";
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
}

export interface Tool {
  id: string;
  name: string;
  tagline: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  category: ToolCategory;
  iconName: string; // we'll dynamic render using Lucide
  inputs: ToolInputSchema[];
  tuningExplanation: string;
}
