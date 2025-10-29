import { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import HomePage from "@/pages/HomePage";
import DiseaseScannerPage from "@/pages/DiseaseScannerPage";
import HistoryPage from "@/pages/HistoryPage";
import ChatbotPage from "@/pages/ChatbotPage";
import CropGuidePage from "@/pages/CropGuidePage";
import { Cloud, Scan, History, MessageCircle, Sprout } from "lucide-react";

const Navigation = () => {
  const location = useLocation();
  
  const navItems = [
    { path: "/", label: "Weather", icon: Cloud },
    { path: "/disease-scanner", label: "Disease Scanner", icon: Scan },
    { path: "/crop-guide", label: "Crop Guide", icon: Sprout },
    { path: "/chatbot", label: "AI Assistant", icon: MessageCircle },
    { path: "/history", label: "History", icon: History }
  ];
  
  return (
    <nav className="nav-bar" data-testid="main-navigation">
      <div className="nav-content">
        <div className="nav-brand" data-testid="app-logo">
          <div className="logo-icon">🌾</div>
          <span className="logo-text">Farm Assists</span>
        </div>
        <div className="nav-links">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Navigation />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/disease-scanner" element={<DiseaseScannerPage />} />
            <Route path="/crop-guide" element={<CropGuidePage />} />
            <Route path="/chatbot" element={<ChatbotPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </div>
      </BrowserRouter>
    </div>
  );
}

export default App;
