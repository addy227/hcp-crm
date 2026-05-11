import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { fetchHCPs, seedHCPs } from './store/hcpsSlice';
import { fetchInteractions } from './store/interactionsSlice';
import Layout from './components/Layout';
import LogInteractionPage from './components/LogInteractionPage';
import InteractionsListPage from './components/InteractionsListPage';
import DashboardPage from './components/DashboardPage';
import './styles/global.css';

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    // On first load, seed sample HCPs then fetch data
    dispatch(seedHCPs()).then(() => {
      dispatch(fetchHCPs());
      dispatch(fetchInteractions());
    });
  }, [dispatch]);

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/log" element={<LogInteractionPage />} />
          <Route path="/interactions" element={<InteractionsListPage />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
