import React, { useState } from 'react';
import { API } from '../App';
import { toast } from 'sonner';
import { Download, FileText, Table } from 'lucide-react';

const DataExport = () => {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await fetch(`${API}/export-data`);
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `anomaly_data_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('Data exported successfully');
    } catch (error) {
      toast.error('Error exporting data');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div data-testid="data-export" className="min-h-screen p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
            Data Export
          </h1>
          <p className="text-muted-foreground mt-2">Export anomaly data for Power BI / Tableau integration</p>
        </div>

        {/* Export Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div data-testid="csv-export-card" className="bg-card border border-border/50 rounded-lg p-8 hover:border-primary/50 transition-colors duration-300">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 bg-primary/10 rounded-full">
                <Table className="text-primary" size={48} />
              </div>
              <h2 className="text-2xl font-heading font-bold">CSV Export</h2>
              <p className="text-muted-foreground">
                Export all anomaly data in CSV format for Power BI or Tableau integration. Includes transaction details, severity levels, and detection methods.
              </p>
              <button
                data-testid="export-csv-btn"
                onClick={handleExport}
                disabled={exporting}
                className="mt-4 px-6 py-3 bg-primary hover:bg-primary/90 text-white rounded-lg transition-all duration-200 hover:scale-[1.02] shadow-[0_0_15px_rgba(59,130,246,0.5)] flex items-center gap-2 disabled:opacity-50"
              >
                <Download size={20} />
                {exporting ? 'Exporting...' : 'Export to CSV'}
              </button>
            </div>
          </div>

          <div data-testid="powerbi-info-card" className="bg-card border border-border/50 rounded-lg p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 bg-success/10 rounded-full">
                <FileText className="text-success" size={48} />
              </div>
              <h2 className="text-2xl font-heading font-bold">Power BI / Tableau</h2>
              <p className="text-muted-foreground">
                The exported CSV file can be directly imported into Power BI or Tableau for advanced visualization and reporting.
              </p>
              <div className="mt-4 p-4 bg-secondary/30 rounded-lg text-left w-full">
                <h3 className="font-heading font-bold mb-2">CSV Format Includes:</h3>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>Transaction ID</li>
                  <li>Amount</li>
                  <li>Timestamp</li>
                  <li>Region</li>
                  <li>Service</li>
                  <li>Severity Level</li>
                  <li>Anomaly Score</li>
                  <li>Detection Methods</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Integration Guide */}
        <div data-testid="integration-guide" className="bg-card border border-border/50 rounded-lg p-6">
          <h2 className="text-xl font-heading font-bold mb-4">Integration Guide</h2>
          <div className="space-y-4 text-muted-foreground">
            <div>
              <h3 className="font-heading font-bold text-foreground mb-2">Power BI Integration:</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Click "Export to CSV" to download the anomaly data</li>
                <li>Open Power BI Desktop</li>
                <li>Click "Get Data" → "Text/CSV"</li>
                <li>Select the downloaded CSV file</li>
                <li>Configure data types and create visualizations</li>
              </ol>
            </div>
            <div>
              <h3 className="font-heading font-bold text-foreground mb-2">Tableau Integration:</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Export the data using the button above</li>
                <li>Open Tableau Desktop</li>
                <li>Click "Connect" → "Text file"</li>
                <li>Select the downloaded CSV file</li>
                <li>Drag and drop fields to create your dashboard</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataExport;