import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { TrendingUp, AlertTriangle, Activity, Database, RefreshCw } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [timeSeriesData, setTimeSeriesData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [detecting, setDetecting] = useState(false);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/dashboard-stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTimeSeriesData = async () => {
    try {
      const response = await axios.get(`${API}/time-series-data`);
      setTimeSeriesData(response.data.time_series);
    } catch (error) {
      console.error('Error fetching time series:', error);
    }
  };

  const handleGenerateData = async () => {
    setGenerating(true);
    try {
      await axios.post(`${API}/generate-data`, {
        num_transactions: 1000,
        days: 30,
        inject_anomalies: true,
      });
      toast.success('Generated 1000 synthetic transactions');
      await fetchStats();
      await fetchTimeSeriesData();
    } catch (error) {
      toast.error('Error generating data');
    } finally {
      setGenerating(false);
    }
  };

  const handleDetectAnomalies = async () => {
    setDetecting(true);
    try {
      const response = await axios.post(`${API}/detect-anomalies`, {});
      toast.success(`Detected ${response.data.anomalies_detected} anomalies`);
      await fetchStats();
      await fetchTimeSeriesData();
    } catch (error) {
      toast.error('Error detecting anomalies');
    } finally {
      setDetecting(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchTimeSeriesData();
  }, []);

  const severityData = stats ? [
    { name: 'High', value: stats.high_severity, color: '#ef4444' },
    { name: 'Medium', value: stats.medium_severity, color: '#f97316' },
    { name: 'Low', value: stats.low_severity, color: '#eab308' },
  ] : [];

  const regionData = stats ? Object.entries(stats.regions).map(([name, value]) => ({ name, value })) : [];

  return (
    <div data-testid="dashboard" className="min-h-screen p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
              Anomaly Detection Dashboard
            </h1>
            <p className="text-muted-foreground mt-2">Real-time UPI transaction monitoring and analysis</p>
          </div>
          <div className="flex gap-3">
            <button
              data-testid="generate-data-btn"
              onClick={handleGenerateData}
              disabled={generating}
              className="px-4 py-2 bg-secondary hover:bg-secondary/80 text-secondary-foreground rounded-lg transition-colors duration-200 flex items-center gap-2 disabled:opacity-50"
            >
              <Database size={18} />
              {generating ? 'Generating...' : 'Generate Data'}
            </button>
            <button
              data-testid="detect-anomalies-btn"
              onClick={handleDetectAnomalies}
              disabled={detecting}
              className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-all duration-200 hover:scale-[1.02] shadow-[0_0_15px_rgba(59,130,246,0.5)] flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw size={18} className={detecting ? 'animate-spin' : ''} />
              {detecting ? 'Detecting...' : 'Run Detection'}
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div data-testid="total-transactions-card" className="bg-card border border-border/50 rounded-lg p-6 hover:border-primary/50 transition-colors duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-widest">Total Transactions</p>
                  <p className="text-3xl font-mono font-bold mt-2">{stats.total_transactions.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Activity className="text-primary" size={24} />
                </div>
              </div>
            </div>

            <div data-testid="total-anomalies-card" className="bg-card border border-border/50 rounded-lg p-6 hover:border-anomaly-high/50 transition-colors duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-widest">Total Anomalies</p>
                  <p className="text-3xl font-mono font-bold mt-2 text-anomaly-high">{stats.total_anomalies.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-anomaly-high/10 rounded-lg">
                  <AlertTriangle className="text-anomaly-high" size={24} />
                </div>
              </div>
            </div>

            <div data-testid="anomaly-rate-card" className="bg-card border border-border/50 rounded-lg p-6 hover:border-primary/50 transition-colors duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-widest">Anomaly Rate</p>
                  <p className="text-3xl font-mono font-bold mt-2">{stats.anomaly_rate}%</p>
                </div>
                <div className="p-3 bg-success/10 rounded-lg">
                  <TrendingUp className="text-success" size={24} />
                </div>
              </div>
            </div>

            <div data-testid="high-severity-card" className="bg-card border border-border/50 rounded-lg p-6 hover:border-anomaly-high/50 transition-colors duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-widest">High Severity</p>
                  <p className="text-3xl font-mono font-bold mt-2 text-anomaly-high">{stats.high_severity.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-anomaly-high/10 rounded-lg">
                  <AlertTriangle className="text-anomaly-high" size={24} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Time Series Chart */}
          <div data-testid="time-series-chart" className="bg-card border border-border/50 rounded-lg p-6 hover:border-primary/50 transition-colors duration-300">
            <h2 className="text-xl font-heading font-bold mb-6">Transaction Trend</h2>
            {timeSeriesData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      color: '#fafafa',
                    }}
                  />
                  <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="anomalies" stroke="#ef4444" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </div>

          {/* Severity Distribution */}
          <div data-testid="severity-chart" className="bg-card border border-border/50 rounded-lg p-6 hover:border-primary/50 transition-colors duration-300">
            <h2 className="text-xl font-heading font-bold mb-6">Severity Distribution</h2>
            {severityData.length > 0 && severityData.some(d => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      color: '#fafafa',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No anomalies detected yet
              </div>
            )}
          </div>

          {/* Region Distribution */}
          <div data-testid="region-chart" className="bg-card border border-border/50 rounded-lg p-6 hover:border-primary/50 transition-colors duration-300">
            <h2 className="text-xl font-heading font-bold mb-6">Anomalies by Region</h2>
            {regionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={regionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      color: '#fafafa',
                    }}
                  />
                  <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;