import { BrowserRouter as Router, Routes, Route } from "react-router";
import HomePage from "@/react-app/pages/Home";
import CareerCounselorPage from "@/react-app/pages/CareerCounselor";
import ResumeIntelPage from "@/react-app/pages/ResumeIntel";
import InterviewCoachPage from "@/react-app/pages/InterviewCoach";
import StudyAssistantPage from "@/react-app/pages/StudyAssistant";
import ProgressPage from "@/react-app/pages/Progress";
import ResumeGeneratorPage from "@/react-app/pages/ResumeGenerator";
import ProfilePage from "@/react-app/pages/Profile";
import CopilotPage from "@/react-app/pages/Copilot";
import AuthPage from "@/react-app/pages/Auth";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/career" element={<CareerCounselorPage />} />
        <Route path="/resume" element={<ResumeIntelPage />} />
        <Route path="/interview" element={<InterviewCoachPage />} />
        <Route path="/study" element={<StudyAssistantPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/resume-builder" element={<ResumeGeneratorPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/copilot" element={<CopilotPage />} />
      </Routes>
    </Router>
  );
}
