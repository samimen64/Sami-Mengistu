import type { LucideIcon } from "lucide-react"
import { Stethoscope, Calculator, Cloud, FlaskConical } from "lucide-react"

export type Exam = {
  id: string
  name: string
  full: string
  blurb: string
  icon: LucideIcon
  weakAreas: string[]
}

export const EXAMS: Exam[] = [
  {
    id: "nclex",
    name: "NCLEX",
    full: "Nursing Licensure",
    blurb: "Clinical judgment, pharmacology, prioritization",
    icon: Stethoscope,
    weakAreas: [
      "Prioritization & delegation",
      "Pharmacology & dosage",
      "Lab value interpretation",
      "Safe & effective care",
      "Maternal & newborn health",
    ],
  },
  {
    id: "cpa",
    name: "CPA",
    full: "Certified Public Accountant",
    blurb: "FAR, AUD, REG, and BEC exam logic",
    icon: Calculator,
    weakAreas: [
      "Financial accounting (FAR)",
      "Auditing & attestation (AUD)",
      "Regulation & tax (REG)",
      "Governmental accounting",
      "Revenue recognition",
    ],
  },
  {
    id: "aws",
    name: "AWS",
    full: "Solutions Architect",
    blurb: "Well-Architected, networking, security",
    icon: Cloud,
    weakAreas: [
      "VPC & networking",
      "IAM & security",
      "High availability & scaling",
      "Storage services",
      "Cost optimization",
    ],
  },
  {
    id: "mcat",
    name: "MCAT",
    full: "Medical College Admission",
    blurb: "Bio, biochem, physics, CARS reasoning",
    icon: FlaskConical,
    weakAreas: [
      "Biochemistry",
      "Organic chemistry",
      "Physics & fluids",
      "CARS reasoning",
      "Psychology & sociology",
    ],
  },
]

export function getExam(id: string | undefined): Exam | undefined {
  return EXAMS.find((e) => e.id === id)
}
