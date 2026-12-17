
import React, { useState } from 'react';
import type { CsvData, EnhancedEdaResult, CorrelationMatrix, DataCleaningResult, FinalReport, StatisticalTestResult } from '../types';
import { EdaTab } from './EdaTab';
import { DataCleaningTab } from './DataCleaningTab';
import { SummaryTab } from './SummaryTab';

interface DashboardProps {
    csvData: CsvData;
    edaResult: EnhancedEdaResult;
    correlationMatrix: CorrelationMatrix | null;
    dataCleaningResult: DataCleaningResult;
    statisticalTestResult: StatisticalTestResult | null;
    summaryReport: FinalReport | null;
    onStatisticalTest: (testName: string, variables: string[]) => void;
    onSummaryGeneration: () => void;
}

type Tab = 'Data Cleaning' | 'EDA & Statistical Testing' | 'Summary';

export const Dashboard: React.FC<DashboardProps> = (props) => {
    const [activeTab, setActiveTab] = useState<Tab>('Data Cleaning');

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Data Cleaning':
                return <DataCleaningTab result={props.dataCleaningResult} />;
            case 'EDA & Statistical Testing':
                return <EdaTab 
                            csvData={props.csvData} 
                            edaResult={props.edaResult} 
                            correlationMatrix={props.correlationMatrix}
                            statisticalTestResult={props.statisticalTestResult}
                            onRunStatisticalTest={props.onStatisticalTest}
                        />;
            case 'Summary':
                return <SummaryTab onGenerate={props.onSummaryGeneration} report={props.summaryReport} />;
            default:
                return null;
        }
    };
    
    const TabButton: React.FC<{tabName: Tab, disabled?: boolean}> = ({ tabName, disabled }) => (
      <button
        onClick={() => setActiveTab(tabName)}
        disabled={disabled}
        className={`px-4 py-3 text-md font-semibold rounded-t-lg transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary-focus whitespace-nowrap ${
          activeTab === tabName
            ? 'text-primary border-b-2 border-primary'
            : 'text-text-secondary hover:text-primary'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {tabName}
      </button>
    );

    return (
        <div className="w-full">
            <div className="flex border-b border-border mb-6 overflow-x-auto">
                <TabButton tabName="Data Cleaning" />
                <TabButton tabName="EDA & Statistical Testing" />
                <TabButton tabName="Summary" />
            </div>
            <div>
                {renderTabContent()}
            </div>
        </div>
    );
};
