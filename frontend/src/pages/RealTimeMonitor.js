import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const RealTimeMonitor = () => {
  const [transactions, setTransactions] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [txnRes, anomRes] = await Promise.all([
        axios.get(`${API}/transactions?limit=20`),
        axios.get(`${API}/anomalies?limit=10`),
      ]);
      setTransactions(txnRes.data.transactions);
      setAnomalies(anomRes.data.anomalies);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const anomalyIds = new Set(anomalies.map(a => a.transaction_id));

  return (
    <div data-testid="real-time-monitor" className="min-h-screen p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
              Real-Time Monitor
            </h1>
            <p className="text-muted-foreground mt-2">Live transaction feed with anomaly detection</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-success/10 border border-success/30 rounded-lg">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
            <span className="text-success text-sm font-medium">LIVE</span>
          </div>
        </div>

        {/* Recent Anomalies */}
        <div data-testid="recent-anomalies" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-4 flex items-center gap-2">
            <AlertTriangle className="text-anomaly-high" size={24} />
            Recent Anomalies
          </h2>
          {anomalies.length > 0 ? (
            <div className="space-y-3">
              {anomalies.map((anomaly) => (
                <div
                  key={anomaly.id}
                  data-testid={`anomaly-${anomaly.transaction_id}`}
                  className="p-4 bg-anomaly-high/5 border border-anomaly-high/30 rounded-lg hover:bg-anomaly-high/10 transition-colors duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-foreground">{anomaly.transaction_id}</span>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          anomaly.severity === 'high' ? 'bg-anomaly-high/20 text-anomaly-high' :
                          anomaly.severity === 'medium' ? 'bg-anomaly-medium/20 text-anomaly-medium' :
                          'bg-anomaly-low/20 text-anomaly-low'
                        }`}>
                          {anomaly.severity.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span className="font-mono">₹{anomaly.amount.toLocaleString()}</span>
                        <span>{anomaly.region}</span>
                        <span>{anomaly.service}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {anomaly.detection_methods.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No anomalies detected
            </div>
          )}
        </div>

        {/* Transaction Feed */}
        <div data-testid="transaction-feed" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-4 flex items-center gap-2">
            <Clock size={24} />
            Transaction Feed
          </h2>
          {transactions.length > 0 ? (
            <div className="space-y-2">
              {transactions.map((txn) => {
                const isAnomaly = anomalyIds.has(txn.transaction_id);
                return (
                  <div
                    key={txn.id}
                    data-testid={`transaction-${txn.transaction_id}`}
                    className={`p-3 rounded-lg border transition-all duration-200 ${
                      isAnomaly
                        ? 'bg-anomaly-high/5 border-anomaly-high/30 hover:bg-anomaly-high/10'
                        : 'bg-secondary/30 border-border/30 hover:bg-secondary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {isAnomaly ? (
                          <AlertTriangle className="text-anomaly-high" size={18} />
                        ) : (
                          <CheckCircle className="text-success" size={18} />
                        )}
                        <span className="font-mono text-sm">{txn.transaction_id}</span>
                        <span className="font-mono font-bold">₹{txn.amount.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{txn.region}</span>
                        <span>{txn.service}</span>
                        <span className="text-xs">
                          {new Date(txn.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No transactions available
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RealTimeMonitor;