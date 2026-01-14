import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { Calendar, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const HistoricalAnalysis = () => {
  const [timeSeriesData, setTimeSeriesData] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tsRes, anomRes] = await Promise.all([
        axios.get(`${API}/time-series-data`),
        axios.get(`${API}/anomalies?limit=50`),
      ]);
      setTimeSeriesData(tsRes.data.time_series);
      setAnomalies(anomRes.data.anomalies);
    } catch (error) {
      toast.error('Error fetching historical data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div data-testid="historical-analysis" className="min-h-screen p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
            Historical Analysis
          </h1>
          <p className="text-muted-foreground mt-2">Batch analysis of transaction patterns over time</p>
        </div>

        {/* Time Series Chart */}
        <div data-testid="historical-chart" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-6 flex items-center gap-2">
            <TrendingUp size={24} />
            Transaction Volume Over Time
          </h2>
          {timeSeriesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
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
                <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} name="Total Transactions" />
                <Line type="monotone" dataKey="anomalies" stroke="#ef4444" strokeWidth={2} name="Anomalies" />
                <Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} name="Total Amount" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[400px] flex items-center justify-center text-muted-foreground">
              No historical data available
            </div>
          )}
        </div>

        {/* Anomaly Table */}
        <div data-testid="anomaly-table" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-6 flex items-center gap-2">
            <Calendar size={24} />
            Historical Anomalies
          </h2>
          {anomalies.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 font-heading text-sm text-muted-foreground uppercase tracking-widest">Transaction ID</th>
                    <th className="text-left py-3 px-4 font-heading text-sm text-muted-foreground uppercase tracking-widest">Amount</th>
                    <th className="text-left py-3 px-4 font-heading text-sm text-muted-foreground uppercase tracking-widest">Region</th>
                    <th className="text-left py-3 px-4 font-heading text-sm text-muted-foreground uppercase tracking-widest">Service</th>
                    <th className="text-left py-3 px-4 font-heading text-sm text-muted-foreground uppercase tracking-widest">Severity</th>
                    <th className="text-left py-3 px-4 font-heading text-sm text-muted-foreground uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.map((anomaly) => (
                    <tr
                      key={anomaly.id}
                      data-testid={`anomaly-row-${anomaly.transaction_id}`}
                      className="border-b border-border/30 hover:bg-secondary/30 transition-colors duration-200"
                    >
                      <td className="py-3 px-4 font-mono text-sm">{anomaly.transaction_id}</td>
                      <td className="py-3 px-4 font-mono font-bold">₹{anomaly.amount.toLocaleString()}</td>
                      <td className="py-3 px-4">{anomaly.region}</td>
                      <td className="py-3 px-4">{anomaly.service}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          anomaly.severity === 'high' ? 'bg-anomaly-high/20 text-anomaly-high' :
                          anomaly.severity === 'medium' ? 'bg-anomaly-medium/20 text-anomaly-medium' :
                          'bg-anomaly-low/20 text-anomaly-low'
                        }`}>
                          {anomaly.severity.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        {new Date(anomaly.timestamp).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No anomalies found
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HistoricalAnalysis;