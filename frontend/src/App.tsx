import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import ModelUpload from "./components/ModelUpload";
import RedTeamLogs from "./components/RedTeamLogs";
import ReportView from "./components/ReportView";
import "./index.css";

export default function App() {
  return (
    <BrowserRouter>
      <AnimatePresence mode="wait">
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<ModelUpload />} />
            <Route path="/red-team" element={<RedTeamLogs />} />
            <Route path="/reports" element={<ReportView />} />
          </Route>
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  );
}
