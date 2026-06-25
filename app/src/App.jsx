import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { EngineProvider } from "./contexts/EngineContext";
import { Shell } from "./components/layout/Shell";

import Upload from "./modules/run/Upload";
import Summary from "./modules/run/Summary";
import Worklist from "./modules/run/Worklist";
import Receipt from "./modules/run/Receipt";
import Deductions from "./modules/run/Deductions";
import Unidentified from "./modules/run/Unidentified";
import Posting from "./modules/run/Posting";
import Builder from "./modules/setup/Builder";
import MasterData from "./modules/setup/MasterData";

export default function App() {
  return (
    <EngineProvider>
      <BrowserRouter>
        <Shell>
          <Routes>
            <Route path="/" element={<Navigate to="/run/upload" replace />} />
            <Route path="/run/upload" element={<Upload />} />
            <Route path="/run/summary" element={<Summary />} />
            <Route path="/run/worklist" element={<Worklist />} />
            <Route path="/run/receipt/:id" element={<Receipt />} />
            <Route path="/run/deductions" element={<Deductions />} />
            <Route path="/run/unidentified" element={<Unidentified />} />
            <Route path="/run/posting" element={<Posting />} />
            <Route path="/setup/builder" element={<Builder />} />
            <Route path="/setup/master" element={<MasterData />} />
            <Route path="*" element={<Navigate to="/run/upload" replace />} />
          </Routes>
        </Shell>
      </BrowserRouter>
    </EngineProvider>
  );
}
