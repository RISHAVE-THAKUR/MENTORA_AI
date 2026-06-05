// ─── Question Bank (10 per role) ─────────────────────────────────────────────

export const QUESTION_BANK: Record<string, string[]> = {
  "software engineer": [
    "Tell me about your engineering background and what drives your passion for software development.",
    "Explain the difference between a stack and a queue with a real-world use case.",
    "How would you design a URL shortener like bit.ly? Walk through the architecture.",
    "Walk me through how you'd debug a critical production issue at 2 AM with no logs.",
    "Explain time and space complexity. When would you sacrifice one for the other?",
    "How do you approach writing maintainable, scalable code in large teams?",
    "Describe the CAP theorem and when you'd sacrifice consistency for availability.",
    "How would you design a rate-limiter for a high-traffic API?",
    "What's your approach to code reviews — both giving and receiving feedback?",
    "Where do you see the biggest opportunity for AI to transform software engineering?",
  ],
  "frontend developer": [
    "Walk me through your journey as a frontend developer and your current tech stack.",
    "Explain JavaScript closures with a practical example from a real project.",
    "How do you approach performance optimization in a React or Next.js application?",
    "Describe your process for building an accessible, WCAG-compliant UI component.",
    "Explain the virtual DOM and when React's reconciliation can hurt performance.",
    "How do you manage state in large frontend applications? Compare your options.",
    "What's your strategy for responsive design — mobile-first vs desktop-first?",
    "Explain how you handle authentication and protected routes in SPAs.",
    "Walk me through your approach to cross-browser compatibility and testing.",
    "How do you stay updated with the fast-moving frontend ecosystem?",
  ],
  "backend developer": [
    "Describe your backend experience and the largest system you've helped build.",
    "How would you design a RESTful API for a social media platform from scratch?",
    "Explain database indexing — when should and shouldn't you add an index?",
    "How do you handle auth, authorization, and token management in production?",
    "Describe how you'd implement a job queue for background processing.",
    "What's your strategy for database migrations in zero-downtime deployments?",
    "Explain the N+1 query problem and how you'd detect and fix it.",
    "How do you secure an API against injection, CSRF, and other OWASP threats?",
    "Walk me through your approach to logging, monitoring, and alerting.",
    "How do you handle service-to-service communication in a microservices architecture?",
  ],
  "data scientist": [
    "Walk me through your data science background and a project you're most proud of.",
    "Explain the bias-variance tradeoff and how it guides your model selection.",
    "How would you approach a multi-class classification problem from scratch?",
    "Walk me through how you handle missing data and class imbalance in real datasets.",
    "Explain the difference between bagging, boosting, and stacking ensemble methods.",
    "How do you evaluate model performance beyond just accuracy?",
    "Describe how you'd detect and correct data leakage in a pipeline.",
    "Explain how you communicate model results and uncertainties to non-technical stakeholders.",
    "What's your approach to feature engineering for time-series data?",
    "How do you ensure reproducibility and version control for ML experiments?",
  ],
  "product manager": [
    "Tell me about your PM background and the product you've had the most impact on.",
    "How do you prioritize a backlog when engineering resources are limited?",
    "Describe a product decision you made using data. What metrics drove it?",
    "How do you define, measure, and achieve product-market fit?",
    "Walk me through how you write a high-quality product requirements document.",
    "How do you manage stakeholder conflict when priorities don't align?",
    "Describe your product discovery process from problem identification to spec.",
    "How do you decide what NOT to build? Give a specific example.",
    "How do you build a roadmap that balances user needs, tech debt, and business goals?",
    "How do you handle a situation where engineering says a feature will take 3x longer than planned?",
  ],
  "full stack developer": [
    "Describe a full-stack project you built end-to-end. What were the hardest parts?",
    "How do you decide when to put logic in the frontend vs the backend?",
    "Explain how you'd architect a real-time notification system.",
    "Walk me through your deployment pipeline from commit to production.",
    "How do you manage environment configurations across dev, staging, and prod?",
    "Explain your approach to API design and versioning.",
    "How do you handle CORS, cookies, and session management in full-stack apps?",
    "Describe how you'd implement file upload with progress tracking end-to-end.",
    "How do you handle database schema changes without breaking production?",
    "What's your approach to testing — unit, integration, and E2E?",
  ],
  "devops engineer": [
    "Tell me about your DevOps background and the infrastructure you're most proud of.",
    "Explain the difference between blue-green and canary deployments.",
    "How would you design a CI/CD pipeline for a microservices application?",
    "Describe how you'd implement auto-scaling for a traffic-variable workload.",
    "How do you approach secrets management in a cloud-native environment?",
    "Explain your infrastructure-as-code strategy and tooling choices.",
    "How do you handle a production incident? Walk me through your runbook.",
    "What's your approach to container orchestration and Kubernetes security?",
    "How do you design a multi-region, highly-available architecture?",
    "What observability stack would you build for a new production service?",
  ],
  "machine learning engineer": [
    "Describe your ML engineering background and production models you've deployed.",
    "How do you architect an ML pipeline from training to serving?",
    "Explain the difference between model accuracy and production model quality.",
    "How do you handle model drift and schedule retraining in production?",
    "Walk me through how you'd select and optimize a model for low-latency inference.",
    "How do you implement A/B testing for ML model changes safely?",
    "Describe your feature store strategy and why it matters at scale.",
    "How do you ensure fairness and reduce bias in your models?",
    "Explain how you'd set up MLOps for reproducibility and auditability.",
    "How do you manage the trade-off between model complexity and interpretability?",
  ],
};

export const ROLES = [
  "Software Engineer", "Frontend Developer", "Backend Developer",
  "Data Scientist", "Product Manager", "Full Stack Developer",
  "DevOps Engineer", "Machine Learning Engineer",
];

export function getQuestions(role: string): string[] {
  const lower = role.toLowerCase();
  for (const [key, questions] of Object.entries(QUESTION_BANK)) {
    if (lower.includes(key)) return questions;
  }
  // Generic fallback — 10 adaptive questions
  return [
    `Tell me about your professional background and journey into ${role}.`,
    `What's the most technically challenging problem you've solved as a ${role}?`,
    `How do you stay current with the latest trends and tools in your field?`,
    `Describe a time you had to learn something completely new under pressure.`,
    `How do you handle disagreement with senior leadership on a key decision?`,
    `Describe your approach to code quality, documentation, or deliverable standards.`,
    `Walk me through how you collaborate with cross-functional teams.`,
    `Tell me about a failure in your career and what you learned from it.`,
    `How do you prioritize competing deadlines and manage your own capacity?`,
    `Where do you want to be in your career 3 years from now?`,
  ];
}

export function buildEvalPrompt(question: string, answer: string, role: string, personality: string = "Friendly Mentor", roundType: string = "Behavioral"): string {
  // Trimmed prompt: cap answer at 800 chars to stay within token budget
  const trimmedAnswer = answer.slice(0, 800);
  return `Evaluate this ${role} interview answer. Return ONLY valid JSON, no markdown.
Context: You are acting as an AI Interviewer with a "${personality}" personality conducting a "${roundType}" round.

Q: "${question}"
A: "${trimmedAnswer}"

Generate a valid JSON object matching this schema exactly:
{
  "score": <1-10>,
  "clarity": <1-10>,
  "confidence": <1-10>,
  "technicalAccuracy": <1-10>,
  "relevance": <1-10>,
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1", "improvement2"],
  "improvedAnswer": "<80-100 word expert answer>",
  "voiceFeedback": "<15-20 word verbal feedback responding to their answer in the tone of a ${personality}>",
  "nextQuestion": "<A dynamic follow-up question based on their answer, or moving to the next topic suitable for a ${roundType} round>"
}`;
}

export interface Evaluation {
  score: number;
  clarity: number;
  technicalAccuracy: number;
  confidence: number;
  relevance: number;
  strengths: string[];
  improvements: string[];
  improvedAnswer: string;
  voiceFeedback?: string;
  nextQuestion?: string;
}

export interface QuestionEntry {
  question: string;
  answer: string;
  evaluation: Evaluation;
}

export type Phase = "setup" | "asking" | "recording" | "transcribing" | "evaluating" | "feedback" | "complete";
