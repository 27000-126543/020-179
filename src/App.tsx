import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import SelectPage from "@/pages/SelectPage";
import EditPage from "@/pages/EditPage";
import PreviewPage from "@/pages/PreviewPage";
import ScorePage from "@/pages/ScorePage";
import SharePage from "@/pages/SharePage";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<SelectPage />} />
        <Route path="/edit" element={<EditPage />} />
        <Route path="/preview" element={<PreviewPage />} />
        <Route path="/score" element={<ScorePage />} />
        <Route path="/share" element={<SharePage />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <Router>
      <div className="min-h-screen">
        <AnimatedRoutes />
      </div>
    </Router>
  );
}
