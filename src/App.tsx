import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Monitor from "@/pages/Monitor";
import Cages from "@/pages/Cages";
import Schedule from "@/pages/Schedule";
import Approval from "@/pages/Approval";
import Animals from "@/pages/Animals";
import Maintenance from "@/pages/Maintenance";
import Inventory from "@/pages/Inventory";
import Statistics from "@/pages/Statistics";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/monitor" element={<Monitor />} />
          <Route path="/cages" element={<Cages />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/approval" element={<Approval />} />
          <Route path="/animals" element={<Animals />} />
          <Route path="/maintenance" element={<Maintenance />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/statistics" element={<Statistics />} />
        </Route>
      </Routes>
    </Router>
  );
}
