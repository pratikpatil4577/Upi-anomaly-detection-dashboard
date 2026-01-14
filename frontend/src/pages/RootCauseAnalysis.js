import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { Search, MapPin, Briefcase, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const RootCauseAnalysis = () => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalysis = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/root-cause-analysis`);
      setAnalysis(response.data);
    } catch (error) {
      toast.error('Error fetching root cause analysis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, []);

  const dateData = analysis ? Object.entries(analysis.by_date).map(([date, count]) => ({ date, count })).slice(-30) : [];
  const regionData = analysis ? Object.entries(analysis.by_region).map(([name, data]) => ({ name, count: data.count, amount: data.total_amount })) : [];
  const serviceData = analysis ? Object.entries(analysis.by_service).map(([name, data]) => ({ name, count: data.count, amount: data.total_amount })) : [];

  return (
    <div data-testid="root-cause-analysis" className="min-h-screen p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
            Root Cause Analysis
          </h1>
          <p className="text-muted-foreground mt-2">Detailed breakdown of anomalies by date, region, and service</p>
        </div>

        {/* By Date */}
        <div data-testid="date-analysis" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-6 flex items-center gap-2">
            <Calendar size={24} />
            Anomalies by Date
          </h2>
          {dateData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dateData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#a1a1aa" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    color: '#fafafa',
                  }}
                />
                <Bar dataKey="count" fill="#ef4444" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No data available
            </div>
          )}
        </div>

        {/* By Region */}
        <div data-testid="region-analysis" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-6 flex items-center gap-2">
            <MapPin size={24} />
            Anomalies by Region
          </h2>
          {regionData.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {regionData.map((region) => (
                  <div key={region.name} data-testid={`region-${region.name}`} className="p-4 bg-secondary/30 border border-border/30 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-bold">{region.name}</span>
                      <span className="text-sm text-muted-foreground">{region.count} anomalies</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Total Amount: <span className="font-mono font-bold text-foreground">₹{region.amount.toLocaleString()}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No data available
            </div>
          )}
        </div>

        {/* By Service */}
        <div data-testid="service-analysis" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-6 flex items-center gap-2">
            <Briefcase size={24} />
            Anomalies by Service
          </h2>
          {serviceData.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={serviceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#a1a1aa" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={80} />
                  <YAxis stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      color: '#fafafa',
                    }}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[8, 8, 0, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {serviceData.map((service) => (
                  <div key={service.name} data-testid={`service-${service.name}`} className="p-4 bg-secondary/30 border border-border/30 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-bold">{service.name}</span>
                      <span className="text-sm text-muted-foreground">{service.count} anomalies</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Total Amount: <span className="font-mono font-bold text-foreground">₹{service.amount.toLocaleString()}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No data available
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RootCauseAnalysis;