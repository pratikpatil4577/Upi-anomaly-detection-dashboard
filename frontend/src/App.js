import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import Dashboard from './pages/Dashboard';
import RealTimeMonitor from './pages/RealTimeMonitor';
import HistoricalAnalysis from './pages/HistoricalAnalysis';
import RootCauseAnalysis from './pages/RootCauseAnalysis';
import DataExport from './pages/DataExport';
import Sidebar from './components/Sidebar';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = "http://127.0.0.1:8000/api";

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="dark">
      <BrowserRouter>
        <div className="flex min-h-screen bg-background overflow-x-hidden">
          <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />
          <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-0'}`}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/monitor" element={<RealTimeMonitor />} />
              <Route path="/historical" element={<HistoricalAnalysis />} />
              <Route path="/root-cause" element={<RootCauseAnalysis />} />
              <Route path="/export" element={<DataExport />} />
            </Routes>
          </main>
        </div>
        <Toaster position="top-right" theme="dark" />
      </BrowserRouter>
    </div>
  );
}

export default App;